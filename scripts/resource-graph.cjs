// Record desired Pulumi resources without a backend or provider credentials.
// Run in an isolated process, with the target checkout as the working directory.
const { createHash } = require('node:crypto');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { writeFileSync } = require('node:fs');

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

const fixture = {
  'mcp-access:githubBillingEmail': 'billing@example.invalid',
  'github:owner': 'modelcontextprotocol',
  'googleworkspace:customerId': 'mock-customer',
  'googleworkspace:credentials': '{}',
  'discord:botToken': 'mock-discord-token',
  'discord:guildId': '100000000000000000',
  'cloudflare:accountId': 'mock-account',
  'cloudflare:githubIdentityProviderId': 'mock-idp',
  'cloudflare:roleManagementToken': 'mock-cloudflare-token',
  'cloudflare:importExistingPolicies': 'false',
  'cloudflare:googleSamlEntityId': 'https://example.invalid/saml',
  'cloudflare:googleSamlAcsUrl': 'https://accounts.google.com/samlrp/mock',
};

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
      state.result = 'mock-password-not-a-secret';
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
  const options = new Map();
  const dependencies = [];
  await pulumi.runtime.setMocks(
    {
      newResource(args) {
        if (args.type === 'pulumi:pulumi:Stack') return { state: {} };
        if (!resourceTypes.has(args.type)) {
          throw new Error('Unknown resource type: ' + args.type);
        }
        const key = args.type + '::' + args.name;
        if (resources.has(key)) {
          throw new Error('Duplicate resource: ' + key);
        }
        resources.set(key, {
          type: args.type,
          name: args.name,
          inputs: args.inputs,
        });
        return { id: mockId(args.type, args.name), state: mockOutputs(args) };
      },
      call(args) {
        if (args.token !== 'github:index/getOrganizationRoles:getOrganizationRoles') {
          throw new Error('Unknown provider call: ' + args.token);
        }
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
    },
    'mcp-access',
    'graph',
    false
  );
  pulumi.runtime.setAllConfig(fixture, [
    'mcp-access:githubBillingEmail',
    'googleworkspace:credentials',
    'discord:botToken',
    'cloudflare:roleManagementToken',
  ]);

  await pulumi.runtime.runInPulumiStack(async () => {
    pulumi.runtime.registerStackTransformation(({ type, name, opts }) => {
      const key = type + '::' + name;
      const recorded = {};
      for (const field of [
        'protect',
        'retainOnDelete',
        'deleteBeforeReplace',
        'ignoreChanges',
        'replaceOnChanges',
        'additionalSecretOutputs',
        'import',
        'customTimeouts',
      ]) {
        if (opts[field] !== undefined) recorded[field] = opts[field];
      }
      // Explicit dependencies are part of the desired resource graph.
      if (opts.dependsOn !== undefined) {
        const urns = pulumi.output(opts.dependsOn).apply((items) => {
          const list = Array.isArray(items) ? items : [items];
          return pulumi.all(list.map((item) => item.urn));
        });
        const recordedDependencies = urns.apply((values) => {
          recorded.dependsOn = [...values].sort();
        });
        dependencies.push(recordedDependencies.promise());
      }
      options.set(key, recorded);
      return undefined;
    });
    targetRequire('ts-node/register');
    targetRequire('./src/index.ts');
    return {};
  });
  await Promise.all(dependencies);
  await pulumi.runtime.disconnect();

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
  const graph = sorted.map(([key, resource]) => {
    const opts = options.get(key) ?? {};
    return canonicalResource({ ...resource, options: opts });
  });
  writeFileSync(output, JSON.stringify(graph, null, 2) + '\n');
  console.log('Recorded ' + graph.length + ' desired resources (mocked; no live state).');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
