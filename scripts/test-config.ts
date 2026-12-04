#!/usr/bin/env npx ts-node

/**
 * Tests the configuration structure without needing Pulumi credentials.
 * Run with: npx ts-node scripts/test-config.ts
 */

import { ROLES, buildRoleLookup, getRolesForPlatform, type Role } from '../src/config/roles';
import { ROLE_IDS, isValidRoleId, type RoleId } from '../src/config/roleIds';
import { assertSafeToRemove, declaredTeamMembers, planRemovals } from '../src/config/teamSync';
import { buildMembers, MEMBERS, type UserEntry } from '../src/config/users';
import { getTeamGrantErrors, hasProvisionUserRole } from '../src/config/utils';
import {
  NPM_ORG,
  NPM_PACKAGES,
  PYPI_PROJECTS,
  getExpectedNpmOrgMembers,
  getNpmPackageAccess,
  NPM_DEFAULT_POLICY,
} from '../src/config/packageAccess';
import { ACCESS_POLICIES, getAccessPolicyTeams } from '../src/config/accessPolicies';
import {
  REPOSITORY_ACCESS,
  REPOSITORY_DEFAULTS,
  type RepositoryAccess,
} from '../src/config/repoAccess';
import {
  DISCORD_CHANNELS,
  DISCORD_CHANNEL_FLAG_REQUIRE_TAG,
  discordChannelCreatePayloadFromConfig,
  discordChannelPayloadFromConfig,
  discordChannelRequireTagError,
  discordChannelResourceName,
  discordChannelStateFromApi,
  discordChannelTypeName,
  getDiscordChannelConfigErrors,
  getDiscordChannelConfigWarnings,
  getDiscordChannelDrift,
  getDiscordPermissionOverwriteDrift,
  planDiscordPermissionOverwrites,
  resolveDiscordPermissionOverwrite,
  DISCORD_EVERYONE_ROLE,
  type DiscordChannelApiResponse,
  type DiscordChannelConfig,
  type DiscordNewChannelConfig,
} from '../src/config/channels';
import {
  DISCORD_ROLE_PERMISSION_BITS,
  discordChannelPermissionBitfield,
  discordPermissionBitfield,
  getDiscordRolePermissionErrors,
  mergeDiscordPermissionOverwrite,
  mergeDiscordRolePermissions,
} from '../src/config/discordPermissions';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => boolean) {
  try {
    if (fn()) {
      console.log(`✓ ${name}`);
      passed++;
    } else {
      console.log(`✗ ${name}`);
      failed++;
    }
  } catch (e) {
    console.log(`✗ ${name}: ${e}`);
    failed++;
  }
}

console.log('Testing role configuration...\n');

// Test ROLE_IDS
test('ROLE_IDS has entries', () => Object.keys(ROLE_IDS).length > 0);
test('All ROLE_IDS values are valid', () =>
  Object.values(ROLE_IDS).every((id) => isValidRoleId(id)));

// Test ROLES
test('ROLES array is not empty', () => ROLES.length > 0);
test('All roles have id and description', () => ROLES.every((r) => r.id && r.description));
test('All role IDs are unique', () => {
  const ids = ROLES.map((r) => r.id);
  return ids.length === new Set(ids).size;
});

// Test platform configs
const githubRoles = getRolesForPlatform('github');
const discordRoles = getRolesForPlatform('discord');
const googleRoles = getRolesForPlatform('google');

test('Has GitHub roles', () => githubRoles.length > 0);
test('Has Discord roles', () => discordRoles.length > 0);
test('Has Google roles', () => googleRoles.length > 0);

test('GitHub roles have team names', () => githubRoles.every((r) => r.github?.team));
test('Discord roles have role names', () => discordRoles.every((r) => r.discord?.role));
test('Google roles have group names', () => googleRoles.every((r) => r.google?.group));

// Test parent relationships
const roleLookup = buildRoleLookup();
test('All GitHub parent references are valid', () =>
  githubRoles.every((r) => {
    if (!r.github?.parent) return true;
    const parent = roleLookup.get(r.github.parent);
    return parent && parent.github;
  }));

// Test inherited team permissions
const grantRoles: Role[] = [
  { id: ROLE_IDS.STEERING_COMMITTEE, description: '', github: { team: 'top' } },
  {
    id: ROLE_IDS.SDK_MAINTAINERS,
    description: '',
    github: { team: 'middle', parent: ROLE_IDS.STEERING_COMMITTEE },
  },
  {
    id: ROLE_IDS.TYPESCRIPT_SDK,
    description: '',
    github: { team: 'bottom', parent: ROLE_IDS.SDK_MAINTAINERS },
  },
];
const grantErrors = (teams: RepositoryAccess['teams']) =>
  getTeamGrantErrors([{ repository: 'repo', teams }], grantRoles, []);
test('A grant below the parent team is rejected', () => {
  const errors = grantErrors([
    { team: 'middle', permission: 'admin' },
    { team: 'bottom', permission: 'push' },
  ]);
  return errors.length === 1 && /"push" to team "bottom".*"middle" has "admin"/.test(errors[0]);
});
test('A grant below a higher ancestor is rejected when the parent has none', () =>
  grantErrors([
    { team: 'bottom', permission: 'pull' },
    { team: 'top', permission: 'triage' },
  ]).length === 1);
test('A grant equal to or above the parent team is accepted', () =>
  grantErrors([
    { team: 'middle', permission: 'push' },
    { team: 'bottom', permission: 'push' },
  ]).length === 0 &&
  grantErrors([
    { team: 'middle', permission: 'triage' },
    { team: 'bottom', permission: 'maintain' },
  ]).length === 0);
test('A grant below an ancestor organization role is rejected', () =>
  getTeamGrantErrors(
    [{ repository: 'repo', teams: [{ team: 'bottom', permission: 'push' }] }],
    grantRoles,
    [{ team: 'top', role: 'all_repo_admin' }]
  ).length === 1);
test('A triage grant that repeats an inherited one is rejected', () => {
  const errors = grantErrors([
    { team: 'top', permission: 'triage' },
    { team: 'bottom', permission: 'triage' },
  ]);
  return errors.length === 1 && /already inherits from its ancestor team "top"/.test(errors[0]);
});
test('A pull grant that repeats an inherited one is rejected', () =>
  grantErrors([
    { team: 'top', permission: 'pull' },
    { team: 'middle', permission: 'pull' },
  ]).length === 1);
test('The highest ancestor permission counts', () => {
  const errors = grantErrors([
    { team: 'top', permission: 'triage' },
    { team: 'middle', permission: 'push' },
    { team: 'bottom', permission: 'triage' },
  ]);
  return errors.length === 1 && /ancestor team "middle" has "push"/.test(errors[0]);
});
test('The highest organization role counts', () =>
  getTeamGrantErrors(
    [{ repository: 'repo', teams: [{ team: 'bottom', permission: 'push' }] }],
    grantRoles,
    [
      { team: 'top', role: 'all_repo_admin' },
      { team: 'top', role: 'all_repo_read' },
    ]
  ).length === 1);
test('A triage grant that repeats the team organization role is rejected', () =>
  getTeamGrantErrors(
    [{ repository: 'repo', teams: [{ team: 'top', permission: 'triage' }] }],
    grantRoles,
    [{ team: 'top', role: 'all_repo_triage' }]
  ).length === 1);
test('A grant without a granted ancestor is accepted', () =>
  grantErrors([{ team: 'middle', permission: 'triage' }]).length === 0);
test('A grant below the team organization role is rejected', () =>
  getTeamGrantErrors(
    [{ repository: 'repo', teams: [{ team: 'top', permission: 'maintain' }] }],
    grantRoles,
    [
      { team: 'top', role: 'all_repo_admin' },
      { team: 'top', role: 'security_manager' },
    ]
  ).length === 1);
test('A team may not be listed twice on a repository', () =>
  grantErrors([
    { team: 'top', permission: 'push' },
    { team: 'top', permission: 'pull' },
  ]).length === 1);
test('Group teams do not inherit from teams outside the groups', () =>
  [ROLE_IDS.WORKING_GROUPS, ROLE_IDS.INTEREST_GROUPS].every(
    (id) => roleLookup.get(id)?.github?.parent === undefined
  ));
test('Collaborator teams have no parent team', () =>
  [
    ROLE_IDS.REGISTRY_COLLABORATORS,
    ROLE_IDS.TYPESCRIPT_SDK_COLLABORATORS,
    ROLE_IDS.VARIANTS_COLLABORATORS,
  ].every((id) => roleLookup.get(id)?.github?.parent === undefined));
test('registry-admins has no parent or child teams', () =>
  roleLookup.get(ROLE_IDS.REGISTRY_ADMINS)?.github?.parent === undefined &&
  ROLES.every((role) => role.github?.parent !== ROLE_IDS.REGISTRY_ADMINS));
test('A parent may be granted less than its child', () =>
  grantErrors([
    { team: 'top', permission: 'pull' },
    { team: 'bottom', permission: 'admin' },
  ]).length === 0);

// Team member sync
const syncDeclared = new Map([
  ['parent', new Set<string>()],
  ['child', new Set(['alice'])],
]);
const plan = (team: string, members: string[], invited: string[] = []) => {
  const { removals, skipped } = planRemovals([{ team, members, invited }], syncDeclared);
  return `${removals.map((r) => r.login).join()}|${skipped.length}`;
};
test('Sync keeps declared members, whatever the case', () => plan('child', ['Alice']) === '|0');
test('Sync removes undeclared members', () => plan('child', ['alice', 'bob']) === 'bob|0');
test('Sync removes everyone from a team with none declared', () =>
  plan('parent', ['alice']) === 'alice|0');
test('Sync removes undeclared invitations', () => plan('child', ['alice'], ['bob']) === 'bob|0');
test('Sync counts an invitation as present', () => plan('child', ['bob'], ['alice']) === 'bob|0');
test('Sync skips a team that lacks a declared member', () => plan('child', ['bob']) === '|1');
test('Sync ignores teams that are not managed', () => plan('other', ['bob']) === '|0');
test('Sync refuses to remove too many people', () => {
  const removals = ['a', 'b'].map((login) => ({ team: 'child', login }));
  assertSafeToRemove(removals, 2);
  try {
    assertSafeToRemove(removals, 1);
    return false;
  } catch {
    return true;
  }
});
test('Sync declares the members of two roles that share a team', () => {
  const role = (id: RoleId) => ({ id, description: '', github: { team: 'shared' } });
  const declared = declaredTeamMembers(
    [
      { github: 'alice', memberOf: [ROLE_IDS.GO_SDK] },
      { github: 'bob', memberOf: [ROLE_IDS.RUST_SDK] },
    ],
    [role(ROLE_IDS.GO_SDK), role(ROLE_IDS.RUST_SDK)]
  );
  return [...declared.get('shared')!].join() === 'alice,bob';
});
test('Sync declares every member of every managed team', () => {
  const declared = declaredTeamMembers();
  return ROLES.every(
    (r) =>
      !r.github ||
      MEMBERS.every(
        (m) =>
          !m.github ||
          !m.memberOf.includes(r.id) ||
          declared.get(r.github!.team)?.has(m.github.toLowerCase())
      )
  );
});

// Test members
test('MEMBERS array is not empty', () => MEMBERS.length > 0);
test('All members have at least one identifier', () =>
  MEMBERS.every((m) => m.github || m.email || m.discord));
test('All member role references are valid', () =>
  MEMBERS.every((m) => m.memberOf.every((id) => roleLookup.has(id))));

// Directory validation must fail closed on collisions or broken references.
const testRole = { id: ROLE_IDS.GO_SDK, description: 'Test', members: [] };
const sampleUsers: UserEntry[] = [
  { id: 'alice', user: { github: 'Alice', githubUserId: 1, discord: '100', email: 'a@example.com' } },
  { id: 'bob', user: { github: 'bob', githubUserId: 2 } },
];

function rejectsDirectory(entries: UserEntry[], members: string[], pattern: RegExp): boolean {
  try {
    buildMembers(entries, [{ ...testRole, members }]);
    return false;
  } catch (error) {
    return pattern.test(String(error));
  }
}

test('Role files are the source of direct membership', () => {
  const members = buildMembers(sampleUsers, [{ ...testRole, members: ['alice'] }]);
  return members[0].memberOf.includes(ROLE_IDS.GO_SDK) && members[1].memberOf.length === 0;
});
test('Duplicate internal IDs are rejected', () =>
  rejectsDirectory([...sampleUsers, sampleUsers[0]], [], /Duplicate user ID/));
test('Case-insensitive GitHub collisions are rejected', () =>
  rejectsDirectory(
    [...sampleUsers, { id: 'other', user: { github: 'alice' } }],
    [],
    /Duplicate github /
  ));
test('Duplicate numeric GitHub IDs are rejected', () =>
  rejectsDirectory(
    [...sampleUsers, { id: 'other', user: { github: 'other', githubUserId: 1 } }],
    [],
    /Duplicate githubUserId/
  ));
test('Duplicate Discord identities are rejected', () =>
  rejectsDirectory(
    [...sampleUsers, { id: 'other', user: { discord: '100' } }],
    [],
    /Duplicate discord/
  ));
test('Case-insensitive email collisions are rejected', () =>
  rejectsDirectory(
    [...sampleUsers, { id: 'other', user: { email: 'A@EXAMPLE.COM' } }],
    [],
    /Duplicate email/
  ));
test('Workspace and explicit email collisions are rejected', () =>
  rejectsDirectory(
    [
      { id: 'alice', user: { github: 'alice', googleEmailPrefix: 'alice' } },
      { id: 'other', user: { email: 'ALICE@modelcontextprotocol.io' } },
    ],
    [],
    /Duplicate email identity/
  ));
test('Unknown and duplicate role members are rejected', () =>
  rejectsDirectory(sampleUsers, ['missing'], /Unknown user/) &&
  rejectsDirectory(sampleUsers, ['alice', 'alice'], /Duplicate member/));
test('Identity-less user records are rejected', () =>
  rejectsDirectory([{ id: 'empty', user: {} }], [], /must have a GitHub/));
test('Duplicate role IDs are rejected', () => {
  try {
    buildMembers(sampleUsers, [testRole, testRole]);
    return false;
  } catch (error) {
    return /Duplicate role ID/.test(String(error));
  }
});

// Test specific roles exist
test('CORE_MAINTAINERS role exists', () => !!roleLookup.get(ROLE_IDS.CORE_MAINTAINERS));
test('ADMINISTRATORS role exists (Discord-only)', () => {
  const role = roleLookup.get(ROLE_IDS.ADMINISTRATORS);
  return role !== undefined && role.discord !== undefined && role.github === undefined;
});
test('TYPESCRIPT_SDK_AUTH role exists (GitHub-only)', () => {
  const role = roleLookup.get(ROLE_IDS.TYPESCRIPT_SDK_AUTH);
  return role !== undefined && role.github !== undefined && role.discord === undefined;
});

// Test Google Workspace user provisioning
test('Roles with provisionUser exist', () => {
  const provisionRoles = ROLES.filter((r) => r.provisionUser);
  return provisionRoles.length > 0;
});

test('Members with googleEmailPrefix have firstName and lastName', () =>
  MEMBERS.every((m) => {
    if (!m.googleEmailPrefix) return true;
    return !!m.firstName && !!m.lastName;
  }));

test('googleEmailPrefix values are unique', () => {
  const prefixes = MEMBERS.filter((m) => m.googleEmailPrefix).map((m) => m.googleEmailPrefix);
  return prefixes.length === new Set(prefixes).size;
});

test('skipGoogleUserProvisioning is only used in provisionUser roles and without fields', () => {
  return MEMBERS.every((member) => {
    const inProvisionRole = hasProvisionUserRole(member.memberOf, roleLookup);
    if (!inProvisionRole) return !member.skipGoogleUserProvisioning;

    const hasProvisioningFields = !!(
      member.firstName &&
      member.lastName &&
      member.googleEmailPrefix
    );
    return !(hasProvisioningFields && member.skipGoogleUserProvisioning);
  });
});

test('Some members in provisionUser roles have Google user fields', () => {
  const membersInProvisionRoles = MEMBERS.filter((m) =>
    hasProvisionUserRole(m.memberOf, roleLookup)
  );
  const provisioned = membersInProvisionRoles.filter(
    (m) => m.firstName && m.lastName && m.googleEmailPrefix
  );
  return membersInProvisionRoles.length > 0 && provisioned.length > 0;
});

// Test repository config
test('REPOSITORY_ACCESS has no duplicate repositories', () => {
  const names = REPOSITORY_ACCESS.map((r) => r.repository);
  return names.length > 0 && names.length === new Set(names).size;
});
test('All managed repositories (with settings) have an admin grant', () =>
  REPOSITORY_ACCESS.filter((r) => r.settings).every(
    (r) =>
      r.teams?.some((t) => t.permission === 'admin') ||
      r.users?.some((u) => u.permission === 'admin')
  ));
test('All managed repositories have a non-empty description', () =>
  REPOSITORY_ACCESS.filter((r) => r.settings).every((r) => !!r.settings!.description.trim()));
test('REPOSITORY_DEFAULTS archives instead of deleting on destroy', () =>
  REPOSITORY_DEFAULTS.archiveOnDestroy === true);

// Test package registry access config
test('NPM_ORG is modelcontextprotocol', () => NPM_ORG === 'modelcontextprotocol');
test('NPM_PACKAGES is not empty and all packages are org-scoped', () =>
  NPM_PACKAGES.length > 0 && NPM_PACKAGES.every((p) => p.package.startsWith(`@${NPM_ORG}/`)));
test('All NPM_PACKAGES have at least one maintainer', () =>
  NPM_PACKAGES.every((p) => p.maintainers.length > 0));
test('npm usernames on members are unique', () => {
  const usernames = MEMBERS.filter((m) => m.npm).map((m) => m.npm);
  return usernames.length === new Set(usernames).size;
});
test('pypi usernames on members are unique', () => {
  const usernames = MEMBERS.filter((m) => m.pypi).map((m) => m.pypi);
  return usernames.length === new Set(usernames).size;
});
test('Expected npm org membership is non-empty, sorted, and unique', () => {
  const orgMembers = getExpectedNpmOrgMembers();
  const sorted = [...orgMembers].sort((a, b) => a.localeCompare(b));
  return (
    orgMembers.length > 0 &&
    orgMembers.length === new Set(orgMembers).size &&
    orgMembers.every((username, i) => username === sorted[i])
  );
});
test('getNpmPackageAccess falls back to the default policy', () => {
  const access = getNpmPackageAccess(`@${NPM_ORG}/some-undeclared-package`);
  return access.maintainers === NPM_DEFAULT_POLICY.maintainers && !access.trustedPublisher;
});
test('getNpmPackageAccess returns explicit entries', () => {
  const access = getNpmPackageAccess(`@${NPM_ORG}/sdk`);
  return !!access.trustedPublisher;
});
test('PYPI_PROJECTS includes the mcp project with accounts', () => {
  const mcp = PYPI_PROJECTS.find((p) => p.project === 'mcp');
  return !!mcp && mcp.accounts.length > 0;
});
test('PyPI project names are unique', () => {
  const names = PYPI_PROJECTS.map((p) => p.project);
  return names.length === new Set(names).size;
});

// Test Cloudflare Access policy config
test('SECURITY_TEAM role exists (GitHub-only, no parent team)', () => {
  const role = roleLookup.get(ROLE_IDS.SECURITY_TEAM);
  return (
    role !== undefined &&
    role.github?.team === 'security-team' &&
    role.github.parent === undefined &&
    role.discord === undefined &&
    role.google === undefined &&
    !role.provisionUser
  );
});
test('ACCESS_POLICIES is not empty with unique ids', () => {
  const ids = ACCESS_POLICIES.map((p) => p.id);
  return ids.length > 0 && ids.length === new Set(ids).size;
});
test('All access policy roles exist and have GitHub teams', () =>
  ACCESS_POLICIES.every((p) => p.roles.every((id) => !!roleLookup.get(id)?.github?.team)));
test('Access policy roles are unique within each policy', () =>
  ACCESS_POLICIES.every((p) => p.roles.length === new Set(p.roles).size));
test('security-room policy renders the expected include-rule teams in order', () => {
  const policy = ACCESS_POLICIES.find((p) => p.id === 'security-room-maintainers');
  if (!policy) return false;
  const teams = getAccessPolicyTeams(policy);
  const expected = ['core-maintainers', 'lead-maintainers', 'security-managers', 'security-team'];
  return teams.length === expected.length && teams.every((t, i) => t === expected[i]);
});
test('security-team team has members', () =>
  MEMBERS.some((m) => m.github && m.memberOf.includes(ROLE_IDS.SECURITY_TEAM)));
test('getAccessPolicyTeams throws for a role without a GitHub team', () => {
  try {
    getAccessPolicyTeams({
      id: 'bogus',
      description: '',
      cloudflarePolicyName: 'x',
      roles: [ROLE_IDS.ADMINISTRATORS],
    });
    return false;
  } catch {
    return true;
  }
});

// Test Discord channel config (channels.ts) and its pure Discord API mapping
const SNOWFLAKE = '123456789012345678';
const OTHER_SNOWFLAKE = '987654321098765432';
const FORUM_CONFIG: DiscordNewChannelConfig = {
  name: 'sdk-help',
  type: 'forum',
  parentId: OTHER_SNOWFLAKE,
  topic: 'One thread per question',
  rateLimitPerUser: 5,
  defaultAutoArchiveDuration: 10080,
  defaultThreadRateLimitPerUser: 10,
  requireTag: true,
  availableTags: [
    { name: 'typescript', emojiName: '🟦' },
    { name: 'answered', moderated: true },
  ],
  defaultReactionEmoji: { emojiName: '👍' },
  defaultSortOrder: 'creation_date',
  defaultForumLayout: 'gallery',
};
// What Discord returns for FORUM_CONFIG once applied (tags carry Discord-assigned IDs,
// and an unrelated flag bit is set to check that it survives updates)
const FORUM_API: DiscordChannelApiResponse = {
  id: SNOWFLAKE,
  type: 15,
  guild_id: OTHER_SNOWFLAKE,
  name: 'sdk-help',
  parent_id: OTHER_SNOWFLAKE,
  topic: 'One thread per question',
  nsfw: false,
  position: 3,
  rate_limit_per_user: 5,
  default_auto_archive_duration: 10080,
  default_thread_rate_limit_per_user: 10,
  flags: DISCORD_CHANNEL_FLAG_REQUIRE_TAG | (1 << 15),
  available_tags: [
    {
      id: '111111111111111111',
      name: 'answered',
      moderated: true,
      emoji_id: null,
      emoji_name: null,
    },
    {
      id: '222222222222222222',
      name: 'typescript',
      moderated: false,
      emoji_id: null,
      emoji_name: '🟦',
    },
  ],
  default_reaction_emoji: { emoji_id: null, emoji_name: '👍' },
  default_sort_order: 1,
  default_forum_layout: 2,
};
const TEXT_API: DiscordChannelApiResponse = {
  id: SNOWFLAKE,
  type: 0,
  guild_id: OTHER_SNOWFLAKE,
  name: 'general',
  parent_id: null,
  topic: null,
  rate_limit_per_user: 0,
};
const hasErrorMatching = (channels: DiscordChannelConfig[], pattern: RegExp) =>
  getDiscordChannelConfigErrors(channels).some((e) => pattern.test(e));
const hasWarningMatching = (channels: DiscordChannelConfig[], pattern: RegExp) =>
  getDiscordChannelConfigWarnings(channels).some((w) => pattern.test(w));
const isClean = (channels: DiscordChannelConfig[]) =>
  getDiscordChannelConfigErrors(channels).length === 0 &&
  getDiscordChannelConfigWarnings(channels).length === 0;

test('DISCORD_CHANNELS passes validation', () =>
  getDiscordChannelConfigErrors(DISCORD_CHANNELS).length === 0);
test('DISCORD_CHANNELS resource names are unique', () => {
  const names = DISCORD_CHANNELS.map(discordChannelResourceName);
  return names.length === new Set(names).size;
});
test('Channel validation accepts adopted text, new forum and adopted media entries', () =>
  isClean([
    { id: SNOWFLAKE, name: 'general', type: 'text', rateLimitPerUser: 5 },
    FORUM_CONFIG,
    { id: OTHER_SNOWFLAKE, name: 'showcase', type: 'media', requireTag: false },
  ]));
test('Channel name is optional when adopting by id and required when creating', () =>
  isClean([{ id: SNOWFLAKE, type: 'text', rateLimitPerUser: 5 }]) &&
  discordChannelResourceName({ id: SNOWFLAKE, type: 'text' }) === `discord-channel-${SNOWFLAKE}` &&
  hasErrorMatching(
    [{ type: 'text' } as unknown as DiscordChannelConfig],
    /"<unnamed>" has no name; a channel created without an id needs one/
  ));
test('Channel validation rejects malformed snowflakes', () =>
  hasErrorMatching(
    [{ id: '12345', name: 'a', type: 'text' }],
    /has id "12345" which is not a Discord snowflake/
  ) &&
  hasErrorMatching([{ name: 'a', type: 'text', parentId: 'abc' }], /parentId "abc"/) &&
  hasErrorMatching(
    [{ name: 'a', type: 'forum', defaultReactionEmoji: { emojiId: '1' } }],
    /defaultReactionEmoji has emojiId "1"/
  ) &&
  hasErrorMatching(
    [{ name: 'a', type: 'forum', availableTags: [{ name: 't', emojiId: 'x' }] }],
    /tag "t" has emojiId "x"/
  ));
test('Channel validation rejects duplicate ids and duplicate names without id', () =>
  hasErrorMatching(
    [
      { id: SNOWFLAKE, name: 'a', type: 'text' },
      { id: SNOWFLAKE, name: 'b', type: 'text' },
    ],
    /duplicate id/
  ) &&
  hasErrorMatching(
    [
      { name: 'a', type: 'text' },
      { name: 'a', type: 'forum' },
    ],
    /duplicate name without an id/
  ) &&
  // Same name is fine when one entry is adopted by id (different resource names)
  getDiscordChannelConfigErrors([
    { id: SNOWFLAKE, name: 'a', type: 'text' },
    { name: 'a', type: 'forum' },
  ]).length === 0);
test('Channel validation accepts any 1-100 character name, unicode and emoji included', () =>
  isClean([
    { name: 'sdk│help', type: 'text' },
    { name: '🐛-bugs', type: 'forum', availableTags: [{ name: 'open' }] },
    { name: 'ヘルプ', type: 'text' },
    // 100 emoji are 100 characters to Discord even though they are 200 UTF-16 code units
    { name: '🟦'.repeat(100), type: 'text' },
  ]));
test('Channel validation rejects empty and over-long names', () =>
  hasErrorMatching([{ name: '', type: 'text' }], /invalid name ""; Discord allows 1-100/) &&
  hasErrorMatching([{ name: '   ', type: 'text' }], /invalid name "   "/) &&
  hasErrorMatching([{ name: 'a'.repeat(101), type: 'text' }], /invalid name "a{101}"/) &&
  !hasErrorMatching([{ name: 'a'.repeat(100), type: 'text' }], /invalid name/));
test('Channel validation warns, without an error, on names Discord would normalize', () =>
  hasWarningMatching(
    [{ name: 'SDK Help', type: 'text' }],
    /"SDK Help" with uppercase letters or spaces/
  ) &&
  !hasErrorMatching([{ name: 'SDK Help', type: 'text' }], /name/) &&
  hasWarningMatching([{ id: SNOWFLAKE, name: 'General', type: 'text' }], /"General"/) &&
  hasWarningMatching([{ name: 'sdk help', type: 'text' }], /"sdk help"/) &&
  getDiscordChannelConfigWarnings([{ name: 'sdk-help_2', type: 'text' }]).length === 0);
test('Channel validation enforces topic length per channel type', () =>
  hasErrorMatching(
    [{ name: 'a', type: 'text', topic: 'x'.repeat(1025) }],
    /topic of 1025 characters; Discord allows at most 1024 on a text channel/
  ) &&
  isClean([{ name: 'a', type: 'text', topic: 'x'.repeat(1024) }]) &&
  isClean([{ name: 'a', type: 'forum', topic: 'x'.repeat(4096) }]) &&
  hasErrorMatching(
    [{ name: 'a', type: 'media', topic: 'x'.repeat(4097) }],
    /topic of 4097 characters; Discord allows at most 4096 on a media channel/
  ));
test('requireTag needs tags: error on a new channel or empty tags, warning on an adopted one', () =>
  hasErrorMatching(
    [{ name: 'a', type: 'forum', requireTag: true }],
    /sets requireTag but declares no availableTags; a new channel has no tags/
  ) &&
  hasErrorMatching(
    [{ name: 'a', type: 'forum', requireTag: true, availableTags: [] }],
    /sets requireTag but availableTags is empty/
  ) &&
  hasErrorMatching(
    [{ id: SNOWFLAKE, type: 'media', requireTag: true, availableTags: [] }],
    /sets requireTag but availableTags is empty/
  ) &&
  !hasErrorMatching([{ id: SNOWFLAKE, type: 'forum', requireTag: true }], /requireTag/) &&
  hasWarningMatching(
    [{ id: SNOWFLAKE, type: 'forum', requireTag: true }],
    /sets requireTag without availableTags, so it relies on the tags already on the channel/
  ) &&
  isClean([{ id: SNOWFLAKE, type: 'forum', requireTag: false }]) &&
  isClean([{ name: 'a', type: 'forum', requireTag: true, availableTags: [{ name: 't' }] }]));
test('Channel validation rejects more than 20 tags and duplicate tag names', () =>
  hasErrorMatching(
    [
      {
        name: 'a',
        type: 'forum',
        availableTags: Array.from({ length: 21 }, (_, i) => ({ name: `tag-${i}` })),
      },
    ],
    /declares 21 tags/
  ) &&
  hasErrorMatching(
    [{ name: 'a', type: 'forum', availableTags: [{ name: 'x' }, { name: 'x' }] }],
    /tag "x" is declared twice/
  ));
test('Channel validation rejects forum/media settings on text channels', () =>
  (['requireTag', 'availableTags', 'defaultReactionEmoji', 'defaultSortOrder'] as const).every(
    (field) =>
      hasErrorMatching(
        [{ name: 'a', type: 'text', [field]: FORUM_CONFIG[field] } as DiscordChannelConfig],
        new RegExp(`sets ${field} but is a text channel`)
      )
  ));
test('Channel validation rejects defaultForumLayout on non-forum channels', () =>
  hasErrorMatching([{ name: 'a', type: 'media', defaultForumLayout: 'list' }], /media channel/) &&
  hasErrorMatching([{ name: 'a', type: 'text', defaultForumLayout: 'list' }], /text channel/) &&
  getDiscordChannelConfigErrors([{ name: 'a', type: 'forum', defaultForumLayout: 'list' }])
    .length === 0);
test('Channel validation rejects disallowed durations and slowmode values', () =>
  hasErrorMatching(
    [{ name: 'a', type: 'text', defaultAutoArchiveDuration: 120 as 60 }],
    /defaultAutoArchiveDuration 120/
  ) &&
  hasErrorMatching(
    [{ name: 'a', type: 'text', rateLimitPerUser: 21601 }],
    /rateLimitPerUser 21601/
  ) &&
  hasErrorMatching(
    [{ name: 'a', type: 'text', defaultThreadRateLimitPerUser: -1 }],
    /defaultThreadRateLimitPerUser -1/
  ));
test('Channel validation requires exactly one of emojiId/emojiName on defaultReactionEmoji', () =>
  hasErrorMatching(
    [{ name: 'a', type: 'forum', defaultReactionEmoji: {} }],
    /neither emojiId nor emojiName/
  ) &&
  hasErrorMatching(
    [{ name: 'a', type: 'forum', defaultReactionEmoji: { emojiId: SNOWFLAKE, emojiName: 'x' } }],
    /both emojiId and emojiName/
  ));

test('discordChannelTypeName maps text/forum/media and nothing else', () =>
  discordChannelTypeName(0) === 'text' &&
  discordChannelTypeName(15) === 'forum' &&
  discordChannelTypeName(16) === 'media' &&
  discordChannelTypeName(2) === undefined);
test('Text channel payload never contains forum/media fields', () => {
  const payload = discordChannelPayloadFromConfig({
    id: SNOWFLAKE,
    name: 'general',
    type: 'text',
    topic: 'Hello',
    rateLimitPerUser: 5,
    defaultAutoArchiveDuration: 4320,
  });
  const forumKeys = [
    'flags',
    'available_tags',
    'default_reaction_emoji',
    'default_sort_order',
    'default_forum_layout',
  ];
  return (
    payload.name === 'general' &&
    payload.topic === 'Hello' &&
    payload.rate_limit_per_user === 5 &&
    payload.default_auto_archive_duration === 4320 &&
    forumKeys.every((key) => !(key in payload))
  );
});
test('Payload omits settings the config does not declare', () => {
  const payload = discordChannelPayloadFromConfig({ name: 'general', type: 'text' });
  return Object.keys(payload).length === 1 && payload.name === 'general';
});
test('Payload leaves out name when an adopted channel does not declare one', () => {
  const payload = discordChannelPayloadFromConfig({ id: SNOWFLAKE, type: 'text', topic: 'Hi' });
  return Object.keys(payload).join(',') === 'topic';
});
test('position is sent on create only, never in the modify payload', () => {
  const config: DiscordNewChannelConfig = { name: 'a', type: 'text', position: 4, nsfw: true };
  const modify = discordChannelPayloadFromConfig(config);
  const create = discordChannelCreatePayloadFromConfig(config);
  return !('position' in modify) && modify.nsfw === true && create.position === 4;
});
test('Forum payload maps tags, emoji, sort order, layout and REQUIRE_TAG', () => {
  const payload = discordChannelPayloadFromConfig(FORUM_CONFIG);
  const tags = payload.available_tags as { id?: string; name: string; moderated: boolean }[];
  return (
    payload.flags === DISCORD_CHANNEL_FLAG_REQUIRE_TAG &&
    payload.default_sort_order === 1 &&
    payload.default_forum_layout === 2 &&
    JSON.stringify(payload.default_reaction_emoji) ===
      JSON.stringify({ emoji_id: null, emoji_name: '👍' }) &&
    tags.length === 2 &&
    tags.every((t) => t.id === undefined) &&
    tags[1].name === 'answered' &&
    tags[1].moderated === true
  );
});
test('Forum payload preserves tag IDs and other flag bits from the live state', () => {
  const state = discordChannelStateFromApi(FORUM_API);
  const payload = discordChannelPayloadFromConfig(
    {
      ...FORUM_CONFIG,
      requireTag: false,
      availableTags: [{ name: 'typescript' }, { name: 'new' }],
    },
    state
  );
  const tags = payload.available_tags as { id?: string; name: string }[];
  return (
    payload.flags === 1 << 15 && tags[0].id === '222222222222222222' && tags[1].id === undefined
  );
});
test('Media payload never contains default_forum_layout', () => {
  const payload = discordChannelPayloadFromConfig({
    name: 'showcase',
    type: 'media',
    requireTag: true,
    defaultSortOrder: 'latest_activity',
    // Invalid for media (validation rejects it); the mapping must still not send it
    defaultForumLayout: 'list',
  });
  return (
    payload.flags === DISCORD_CHANNEL_FLAG_REQUIRE_TAG &&
    payload.default_sort_order === 0 &&
    !('default_forum_layout' in payload)
  );
});
test('Create payload adds the Discord type and leaves out flags', () => {
  const payload = discordChannelCreatePayloadFromConfig(FORUM_CONFIG);
  return (
    payload.type === 15 &&
    !('flags' in payload) &&
    discordChannelCreatePayloadFromConfig({ name: 'a', type: 'text' }).type === 0 &&
    discordChannelCreatePayloadFromConfig({ name: 'a', type: 'media' }).type === 16
  );
});
test('discordChannelStateFromApi maps a forum channel back into config vocabulary', () => {
  const state = discordChannelStateFromApi(FORUM_API);
  return (
    state.type === 'forum' &&
    state.requireTag === true &&
    state.flags === (DISCORD_CHANNEL_FLAG_REQUIRE_TAG | (1 << 15)) &&
    state.availableTags.length === 2 &&
    state.availableTags[0].id === '111111111111111111' &&
    state.availableTags[0].moderated === true &&
    state.defaultReactionEmoji?.emojiName === '👍' &&
    state.defaultSortOrder === 'creation_date' &&
    state.defaultForumLayout === 'gallery' &&
    state.position === 3
  );
});
test('discordChannelStateFromApi normalizes a bare text channel', () => {
  const state = discordChannelStateFromApi(TEXT_API);
  return (
    state.type === 'text' &&
    state.topic === '' &&
    state.parentId === null &&
    state.nsfw === false &&
    state.requireTag === false &&
    state.availableTags.length === 0 &&
    state.defaultReactionEmoji === null &&
    state.defaultSortOrder === null &&
    state.defaultForumLayout === null
  );
});
test('No drift when the live channel matches the declared forum config', () =>
  getDiscordChannelDrift(FORUM_CONFIG, discordChannelStateFromApi(FORUM_API)).length === 0);
test('Drift names only the declared settings that differ', () => {
  const state = discordChannelStateFromApi(FORUM_API);
  const drift = getDiscordChannelDrift(
    { ...FORUM_CONFIG, topic: 'Changed', requireTag: false, defaultForumLayout: 'list' },
    state
  );
  return drift.join(',') === 'topic,requireTag,defaultForumLayout';
});
test('Omitted settings never count as drift', () =>
  getDiscordChannelDrift(
    { id: SNOWFLAKE, name: 'sdk-help', type: 'forum' },
    discordChannelStateFromApi(FORUM_API)
  ).length === 0 &&
  getDiscordChannelDrift(
    { id: SNOWFLAKE, name: 'general', type: 'text' },
    discordChannelStateFromApi(TEXT_API)
  ).length === 0);
test('Name counts as drift only when declared', () => {
  const state = discordChannelStateFromApi(TEXT_API);
  return (
    getDiscordChannelDrift({ id: SNOWFLAKE, type: 'text', rateLimitPerUser: 0 }, state).length ===
      0 &&
    getDiscordChannelDrift({ id: SNOWFLAKE, name: 'genral', type: 'text' }, state).join(',') ===
      'name'
  );
});
test('position never counts as drift', () =>
  getDiscordChannelDrift({ ...FORUM_CONFIG, position: 99 }, discordChannelStateFromApi(FORUM_API))
    .length === 0);
test('discordChannelRequireTagError fires only when REQUIRE_TAG would have no tags', () => {
  const withTags = discordChannelStateFromApi(FORUM_API);
  const noTags = discordChannelStateFromApi({ ...FORUM_API, available_tags: [] });
  return (
    discordChannelRequireTagError({ id: SNOWFLAKE, type: 'forum', requireTag: true }, withTags) ===
      undefined &&
    /no tags on Discord and channels.ts declares none/.test(
      discordChannelRequireTagError({ id: SNOWFLAKE, type: 'forum', requireTag: true }, noTags) ??
        ''
    ) &&
    /availableTags is empty/.test(
      discordChannelRequireTagError(
        { id: SNOWFLAKE, type: 'forum', requireTag: true, availableTags: [] },
        withTags
      ) ?? ''
    ) &&
    discordChannelRequireTagError({ ...FORUM_CONFIG }, noTags) === undefined &&
    discordChannelRequireTagError({ id: SNOWFLAKE, type: 'forum', requireTag: false }, noTags) ===
      undefined &&
    discordChannelRequireTagError({ id: SNOWFLAKE, type: 'text' }, noTags) === undefined
  );
});
test('Drift reports a type mismatch between config and live channel', () =>
  getDiscordChannelDrift(
    { id: SNOWFLAKE, name: 'general', type: 'forum' },
    discordChannelStateFromApi(TEXT_API)
  ).join(',') === 'type');
test('Tag drift ignores Discord tag IDs and ordering but catches changed tags', () => {
  const state = discordChannelStateFromApi(FORUM_API);
  const reordered = { ...FORUM_CONFIG, availableTags: [...FORUM_CONFIG.availableTags!].reverse() };
  const renamed = { ...FORUM_CONFIG, availableTags: [{ name: 'typescript', emojiName: '🟦' }] };
  return (
    getDiscordChannelDrift(reordered, state).length === 0 &&
    getDiscordChannelDrift(renamed, state).join(',') === 'availableTags'
  );
});

// Discord channel permission overwrites
console.log('\nTesting Discord channel permission overwrites...\n');
const SEND = (1n << 11n).toString(); // SEND_MESSAGES
const THREADS = ((1n << 35n) | (1n << 38n)).toString(); // CREATE_PUBLIC_THREADS | SEND_MESSAGES_IN_THREADS
const VIEW = (1n << 10n).toString(); // VIEW_CHANNEL, not managed
const THREAD_ONLY = resolveDiscordPermissionOverwrite(
  {
    role: DISCORD_EVERYONE_ROLE,
    deny: ['SEND_MESSAGES'],
    allow: ['CREATE_PUBLIC_THREADS', 'SEND_MESSAGES_IN_THREADS'],
  },
  OTHER_SNOWFLAKE
);
test('Channel permission bits match the Discord API', () =>
  discordChannelPermissionBitfield(['SEND_MESSAGES']) === '2048' &&
  discordChannelPermissionBitfield(['CREATE_PUBLIC_THREADS']) === '34359738368' &&
  discordChannelPermissionBitfield(['CREATE_PRIVATE_THREADS']) === '68719476736' &&
  discordChannelPermissionBitfield(['SEND_MESSAGES_IN_THREADS']) === '274877906944' &&
  discordChannelPermissionBitfield([]) === '0');
test('An overwrite resolves to the role ID and allow/deny bitfields', () =>
  THREAD_ONLY.id === OTHER_SNOWFLAKE && THREAD_ONLY.deny === SEND && THREAD_ONLY.allow === THREADS);
test('Overwrite merge keeps unmanaged bits and moves a bit declared on the other side', () => {
  // VIEW_CHANNEL denied by hand stays; SEND_MESSAGES allowed by hand becomes denied
  const live = { allow: SEND, deny: VIEW };
  const merged = mergeDiscordPermissionOverwrite(live, undefined, { allow: THREADS, deny: SEND });
  return merged.allow === THREADS && merged.deny === (BigInt(VIEW) | BigInt(SEND)).toString();
});
test('Overwrite merge clears bits that were declared before and no longer are', () => {
  const live = { allow: THREADS, deny: (BigInt(VIEW) | BigInt(SEND)).toString() };
  const merged = mergeDiscordPermissionOverwrite(live, THREAD_ONLY, undefined);
  return merged.allow === '0' && merged.deny === VIEW;
});
test('Overwrite plan writes a missing overwrite and nothing once it is live', () => {
  const plan = planDiscordPermissionOverwrites([], undefined, [THREAD_ONLY]);
  const live = [{ ...THREAD_ONLY, type: 0 }];
  return (
    plan.length === 1 &&
    plan[0].id === OTHER_SNOWFLAKE &&
    plan[0].allow === THREADS &&
    plan[0].deny === SEND &&
    planDiscordPermissionOverwrites(live, [THREAD_ONLY], [THREAD_ONLY]).length === 0
  );
});
test('Overwrite plan leaves overwrites that were never declared alone', () => {
  const live = [
    { id: SNOWFLAKE, type: 1, allow: SEND, deny: '0' },
    { ...THREAD_ONLY, type: 0 },
  ];
  return planDiscordPermissionOverwrites(live, [THREAD_ONLY], [THREAD_ONLY]).length === 0;
});
test('Overwrite plan clears an overwrite that was removed from config', () => {
  const live = [{ id: OTHER_SNOWFLAKE, type: 0, allow: THREADS, deny: SEND }];
  const plan = planDiscordPermissionOverwrites(live, [THREAD_ONLY], undefined);
  return plan.length === 1 && plan[0].allow === '0' && plan[0].deny === '0';
});
test('Overwrite drift fires only when a declared permission is missing live', () => {
  const drift = (permission_overwrites: DiscordChannelApiResponse['permission_overwrites']) => {
    const state = discordChannelStateFromApi({ ...TEXT_API, permission_overwrites });
    return getDiscordPermissionOverwriteDrift([THREAD_ONLY], state).join(',');
  };
  const live = (allow: string, deny: string) => [{ id: OTHER_SNOWFLAKE, type: 0, allow, deny }];
  const withHandSetBits = (BigInt(VIEW) | BigInt(SEND)).toString();
  const bare = discordChannelStateFromApi(TEXT_API);
  return (
    drift(live(THREADS, SEND)) === '' &&
    // Extra bits set by hand are not drift
    drift(live(THREADS, withHandSetBits)) === '' &&
    drift(live(THREADS, '0')) === OTHER_SNOWFLAKE &&
    drift(undefined) === OTHER_SNOWFLAKE &&
    getDiscordPermissionOverwriteDrift(undefined, bare).length === 0
  );
});
test('Channel payloads never contain permission overwrites', () => {
  const config: DiscordNewChannelConfig = {
    name: 'a',
    type: 'text',
    permissionOverwrites: [{ role: DISCORD_EVERYONE_ROLE, deny: ['SEND_MESSAGES'] }],
  };
  return (
    !('permission_overwrites' in discordChannelPayloadFromConfig(config)) &&
    !('permission_overwrites' in discordChannelCreatePayloadFromConfig(config))
  );
});
test('Channel validation accepts thread-only overwrites on an adopted text channel', () =>
  isClean([
    {
      id: SNOWFLAKE,
      type: 'text',
      permissionOverwrites: [
        {
          role: DISCORD_EVERYONE_ROLE,
          deny: ['SEND_MESSAGES'],
          allow: ['CREATE_PUBLIC_THREADS', 'SEND_MESSAGES_IN_THREADS'],
        },
        { role: ROLE_IDS.MODERATORS, allow: ['SEND_MESSAGES'] },
      ],
    },
  ]));
test('Channel validation rejects bad permission overwrites', () => {
  const withOverwrites = (permissionOverwrites: unknown): DiscordChannelConfig[] => [
    { id: SNOWFLAKE, type: 'text', permissionOverwrites } as unknown as DiscordChannelConfig,
  ];
  return (
    hasErrorMatching(
      withOverwrites([{ role: 'no-such-role', deny: ['SEND_MESSAGES'] }]),
      /"no-such-role" names a role that is not in roles.ts or has no Discord role/
    ) &&
    // GitHub-only role: no Discord role to attach the overwrite to
    hasErrorMatching(
      withOverwrites([{ role: ROLE_IDS.SECURITY_TEAM, deny: ['SEND_MESSAGES'] }]),
      /has no Discord role/
    ) &&
    hasErrorMatching(
      withOverwrites([
        { role: DISCORD_EVERYONE_ROLE, deny: ['SEND_MESSAGES'] },
        { role: DISCORD_EVERYONE_ROLE, allow: ['CREATE_PUBLIC_THREADS'] },
      ]),
      /"@everyone" is declared twice/
    ) &&
    hasErrorMatching(
      withOverwrites([{ role: DISCORD_EVERYONE_ROLE }]),
      /allows and denies nothing/
    ) &&
    hasErrorMatching(
      withOverwrites([{ role: DISCORD_EVERYONE_ROLE, deny: ['ADMINISTRATOR'] }]),
      /deny permission "ADMINISTRATOR" which is not allowed/
    ) &&
    hasErrorMatching(
      withOverwrites([{ role: DISCORD_EVERYONE_ROLE, allow: ['SEND_MESSAGES', 'SEND_MESSAGES'] }]),
      /lists allow permission "SEND_MESSAGES" twice/
    ) &&
    hasErrorMatching(
      withOverwrites([
        { role: DISCORD_EVERYONE_ROLE, allow: ['SEND_MESSAGES'], deny: ['SEND_MESSAGES'] },
      ]),
      /both allows and denies "SEND_MESSAGES"/
    )
  );
});

// Discord role permissions
console.log('\nTesting Discord role permissions...\n');
const EMOJI = (1n << 18n).toString(); // USE_EXTERNAL_EMOJIS
const HAND_SET = ((1n << 10n) | (1n << 11n)).toString(); // VIEW_CHANNEL | SEND_MESSAGES
test('USE_EXTERNAL_EMOJIS is bit 18 (262144)', () =>
  discordPermissionBitfield(['USE_EXTERNAL_EMOJIS']) === '262144' && EMOJI === '262144');
test('No permissions bitfield is 0', () => discordPermissionBitfield([]) === '0');
test('Granting keeps permissions set by hand on the role', () =>
  mergeDiscordRolePermissions(HAND_SET, undefined, EMOJI) ===
  (BigInt(HAND_SET) | BigInt(EMOJI)).toString());
test('Re-applying the same permissions is a no-op', () => {
  const live = (BigInt(HAND_SET) | BigInt(EMOJI)).toString();
  return mergeDiscordRolePermissions(live, EMOJI, EMOJI) === live;
});
test('Removing a permission from config clears only that bit', () => {
  const live = (BigInt(HAND_SET) | BigInt(EMOJI)).toString();
  return mergeDiscordRolePermissions(live, EMOJI, undefined) === HAND_SET;
});
test('Permission allowlist has no administrative permissions', () => {
  const dangerous = [0, 1, 2, 3, 4, 5, 13, 17, 22, 23, 24, 27, 28, 29, 30, 34, 40].map(
    (bit) => 1n << BigInt(bit)
  ); // CREATE_INVITE..ADMINISTRATOR, MANAGE_*, MENTION_EVERYONE, MUTE/DEAFEN/MOVE, timeouts
  return Object.values(DISCORD_ROLE_PERMISSION_BITS).every((bits) => !dangerous.includes(bits));
});
test('Unknown and duplicate role permissions are rejected', () =>
  getDiscordRolePermissionErrors('x', ['ADMINISTRATOR']).length === 1 &&
  getDiscordRolePermissionErrors('x', ['USE_EXTERNAL_EMOJIS', 'USE_EXTERNAL_EMOJIS']).length ===
    1 &&
  getDiscordRolePermissionErrors('x', ['USE_EXTERNAL_EMOJIS']).length === 0);
test('Configured Discord role permissions are all valid', () =>
  ROLES.every(
    (r) =>
      !r.discord?.permissions ||
      getDiscordRolePermissionErrors(r.discord.role, r.discord.permissions).length === 0
  ));

// Summary
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
