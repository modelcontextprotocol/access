// Record desired Pulumi resources without a backend or provider credentials.
// Run in an isolated process, with the target checkout as the working directory.
const { createHash } = require('node:crypto');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { readFileSync, writeFileSync } = require('node:fs');

const targetRequire = createRequire(resolve(process.cwd(), 'package.json'));
const pulumi = targetRequire('@pulumi/pulumi');
const { canonicalResource } = require('./resource-graph-diff.cjs');

const resourceTypes = new Set([
  'github:index/organizationSettings:OrganizationSettings',
  'github:index/team:Team',
  'github:index/teamMembership:TeamMembership',
  'github:index/organizationRoleTeam:OrganizationRoleTeam',
  'github:index/repository:Repository',
  'github:index/repositoryCollaborators:RepositoryCollaborators',
  'googleworkspace:index/group:Group',
  'googleworkspace:index/groupSettings:GroupSettings',
  'googleworkspace:index/orgUnit:OrgUnit',
  'googleworkspace:index/user:User',
  'googleworkspace:index/groupMember:GroupMember',
  'random:index/randomPassword:RandomPassword',
  'cloudflare:index/zeroTrustAccessPolicy:ZeroTrustAccessPolicy',
  'cloudflare:index/zeroTrustAccessApplication:ZeroTrustAccessApplication',
  'pulumi-nodejs:dynamic:Resource',
  'pulumi:providers:cloudflare',
  'pulumi:providers:github',
  'pulumi:providers:googleworkspace',
  'pulumi:providers:random',
]);

// Use each revision's production configuration, without decrypting any secrets.
const fakeSecrets = {
  'mcp-access:githubBillingEmail': 'billing@example.invalid',
  'googleworkspace:credentials': '{}',
  'discord:botToken': 'mock-discord-token',
  'cloudflare:roleManagementToken': 'mock-cloudflare-token',
};

function loadConfig() {
  const yaml = targetRequire('js-yaml');
  const { config } = yaml.load(readFileSync('Pulumi.prod.yaml', 'utf8'));
  if (!config || typeof config !== 'object') throw new Error('Missing production stack config');
  const values = Object.create(null);
  for (const [key, value] of Object.entries(config)) {
    if (value && typeof value === 'object' && 'secure' in value) {
      if (!Object.hasOwn(fakeSecrets, key)) throw new Error('Unsupported encrypted config: ' + key);
      continue;
    }
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
      throw new Error('Unsupported stack config: ' + key);
    }
    if (!Object.hasOwn(fakeSecrets, key)) values[key] = String(value);
  }
  return {
    ...values,
    ...fakeSecrets,
    'discord:guildId': '100000000000000000',
  };
}

function mockId(type, name) {
  return createHash('sha256')
    .update(type + ':' + name)
    .digest('hex')
    .slice(0, 24);
}

function mockOutputs(args) {
  const state = { ...args.inputs };
  switch (args.type) {
    case 'github:index/team:Team':
      state.slug = args.inputs.name.toLowerCase();
      break;
    case 'googleworkspace:index/orgUnit:OrgUnit': {
      const parentPath = args.inputs.parentOrgUnitPath.replace(/\/$/, '');
      state.orgUnitPath = parentPath + '/' + args.inputs.name;
      break;
    }
    case 'random:index/randomPassword:RandomPassword':
      state.result = 'mock-password-' + mockId(args.type, args.name);
      break;
    case 'pulumi-nodejs:dynamic:Resource':
      if (args.name.startsWith('discord-role-')) {
        state.roleId = mockId(args.type, args.name);
      } else if (args.name.startsWith('discord-channel-')) {
        state.channelId = args.inputs.channel.id || mockId(args.type, args.name);
      } else if (
        !args.name.startsWith('discord-member-sync-') &&
        !args.name.startsWith('gws-user-ou-')
      ) {
        throw new Error('Unknown dynamic resource: ' + args.name);
      }
      break;
  }
  return state;
}

async function main() {
  const output = process.argv[2];
  if (!output) throw new Error('Usage: node resource-graph.cjs OUTPUT.json');

  const resources = new Map();
  const calls = [];
  const unsupported = [];
  await pulumi.runtime.setMocks(
    {
      newResource(args) {
        if (args.type === 'pulumi:pulumi:Stack') return { state: {} };
        if (!resourceTypes.has(args.type)) {
          throw new Error('Unknown resource type: ' + args.type);
        }
        return { id: mockId(args.type, args.name), state: mockOutputs(args) };
      },
      call(args) {
        if (args.token !== 'github:index/getOrganizationRoles:getOrganizationRoles') {
          throw new Error('Unknown provider call: ' + args.token);
        }
        calls.push({ token: args.token, inputs: args.inputs, provider: args.provider });
        return {
          id: 'mock-org-roles',
          roles: [
            'all_repo_read',
            'all_repo_triage',
            'all_repo_write',
            'all_repo_maintain',
            'all_repo_admin',
            'security_manager',
          ].map((name, i) => ({ name, roleId: i + 1 })),
        };
      },
      registerTransform() {
        unsupported.push('resource transform');
      },
      registerInvokeTransform() {
        unsupported.push('invoke transform');
      },
    },
    'mcp-access',
    'prod',
    false
  );
  pulumi.runtime.setAllConfig(loadConfig(), Object.keys(fakeSecrets));

  // Capture resolved monitor requests (including inherited providers and aliases),
  // rather than observing pre-inheritance options in a legacy transformation.
  const monitor = targetRequire('@pulumi/pulumi/runtime/settings').getMonitor();
  const register = monitor.registerResource.bind(monitor);
  monitor.registerResource = (req, callback) => {
    const raw = req.toObject();
    if (raw.transformsList?.length || raw.stateMigrationsList?.length || raw.hooks) {
      unsupported.push('resource transforms, hooks or state migrations');
    }
    register(req, (error, response) => {
      if (error) return callback(error, response);
      const urn = response.getUrn();
      if (resources.has(urn)) return callback(new Error('Duplicate resource: ' + urn));
      const options = {};
      for (const key of [
        'parent',
        'custom',
        'protect',
        'dependenciesList',
        'provider',
        'propertydependenciesMap',
        'deletebeforereplace',
        'deletebeforereplacedefined',
        'version',
        'ignorechangesList',
        'additionalsecretoutputsList',
        'aliasurnsList',
        'importid',
        'customtimeouts',
        'remote',
        'providersMap',
        'replaceonchangesList',
        'plugindownloadurl',
        'pluginchecksumsMap',
        'retainondelete',
        'aliasesList',
        'deletedwith',
        'replaceWithList',
        'replacementTrigger',
        'hidediffsList',
        'envvarmappingsMap',
      ]) {
        if (raw[key] !== undefined) options[key] = raw[key];
      }
      if (options.propertydependenciesMap) {
        options.propertydependenciesMap = Object.fromEntries(options.propertydependenciesMap);
      }
      if (options.providersMap) options.providersMap = Object.fromEntries(options.providersMap);
      if (options.pluginchecksumsMap) {
        options.pluginchecksumsMap = Object.fromEntries(options.pluginchecksumsMap);
      }
      if (options.envvarmappingsMap) {
        options.envvarmappingsMap = Object.fromEntries(options.envvarmappingsMap);
      }
      resources.set(urn, {
        urn,
        type: req.getType(),
        name: req.getName(),
        inputs: req.getObject()?.toJavaScript() ?? {},
        options,
      });
      callback(null, response);
    });
  };
  const read = monitor.readResource.bind(monitor);
  monitor.readResource = (req, callback) => {
    read(req, (error, response) => {
      if (error) return callback(error, response);
      const urn = response.getUrn();
      if (resources.has(urn)) return callback(new Error('Duplicate resource: ' + urn));
      resources.set(urn, {
        urn,
        type: req.getType(),
        name: req.getName(),
        inputs: req.getProperties()?.toJavaScript() ?? {},
        options: { readId: req.getId(), provider: req.getProvider(), parent: req.getParent() },
      });
      callback(null, response);
    });
  };
  const outputs = monitor.registerResourceOutputs.bind(monitor);
  monitor.registerResourceOutputs = (req, callback) => {
    const resource = resources.get(req.getUrn());
    if (resource) resource.outputs = req.getOutputs()?.toJavaScript() ?? {};
    outputs(req, callback);
  };

  await pulumi.runtime.runInPulumiStack(async () => {
    targetRequire('ts-node/register');
    return targetRequire('./src/index.ts');
  });
  await pulumi.runtime.disconnect();

  if (unsupported.length) throw new Error('Unsupported graph behavior: ' + unsupported.join(', '));
  const stack = [...resources.values()].find((r) => r.type === 'pulumi:pulumi:Stack');
  if (!stack) throw new Error('Missing stack registration');
  stack.calls = calls.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

  // Fail rather than silently reporting an empty or partially disabled stack.
  for (const type of [
    'github:index/team:Team',
    'googleworkspace:index/group:Group',
    'cloudflare:index/zeroTrustAccessPolicy:ZeroTrustAccessPolicy',
    'pulumi-nodejs:dynamic:Resource',
  ]) {
    if (![...resources.values()].some((r) => r.type === type)) {
      throw new Error('Expected resources missing: ' + type);
    }
  }
  for (const prefix of ['discord-role-', 'discord-member-sync-', 'gws-user-ou-']) {
    if (![...resources.values()].some((r) => r.name.startsWith(prefix))) {
      throw new Error('Expected resources missing: ' + prefix);
    }
  }

  const sorted = [...resources.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const graph = sorted.map(([, resource]) => canonicalResource(resource));
  writeFileSync(output, JSON.stringify(graph, null, 2) + '\n');
  console.log('Recorded ' + graph.length + ' graph entries (mocked; no live state).');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
