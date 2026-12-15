import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCESS_POLICIES } from '../src/config/accessPolicies';
import { DISCORD_CHANNELS } from '../src/config/channels';
import { ORG_ROLE_ASSIGNMENTS } from '../src/config/orgRoles';
import { NPM_PACKAGES, PYPI_PROJECTS } from '../src/config/packageAccess';
import { REPOSITORY_ACCESS } from '../src/config/repoAccess';
import { accessPolicySchema } from '../src/schemas/cloudflare';
import { ownersSchema } from '../src/schemas/common';
import { discordChannelSchema } from '../src/schemas/discord';
import {
  orgRoleAssignmentSchema,
  repositoryAccessSchema,
  repositorySettingsSchema,
} from '../src/schemas/github';
import { npmPackageSchema, packageAccessSchema, pypiProjectSchema } from '../src/schemas/registry';

test('schemas accept the existing provider configuration', () => {
  for (const repo of REPOSITORY_ACCESS) {
    if (repo.settings) repositorySettingsSchema.parse(repo.settings);
  }
  for (const role of ORG_ROLE_ASSIGNMENTS) orgRoleAssignmentSchema.parse(role);
  for (const channel of DISCORD_CHANNELS) discordChannelSchema.parse(channel);
  for (const policy of ACCESS_POLICIES) accessPolicySchema.parse(policy);
  for (const pkg of NPM_PACKAGES) npmPackageSchema.parse(pkg);
  for (const project of PYPI_PROJECTS) pypiProjectSchema.parse(project);
});

test('owners and grants use stable identifiers and explicit permissions', () => {
  ownersSchema.parse({ roles: ['infrastructure-wg'], users: ['example'] });
  repositoryAccessSchema.parse({ roles: { 'go-sdk': 'maintain' } });
  packageAccessSchema.parse({ roles: { 'go-sdk': 'publish' } });
  assert.equal(ownersSchema.safeParse({ users: ['../example'] }).success, false);
  assert.equal(ownersSchema.safeParse({ roles: ['unknown'] }).success, false);
  assert.equal(repositoryAccessSchema.safeParse({ roles: { 'go-sdk': 'owner' } }).success, false);
  assert.equal(packageAccessSchema.safeParse({ roles: { 'go-sdk': 'admin' } }).success, false);
});

test('repository grants require explicit roles and reject individual users', () => {
  repositoryAccessSchema.parse({ roles: {} });
  assert.equal(repositoryAccessSchema.safeParse({}).success, false);
  const users = { example: 'triage' };
  assert.equal(repositoryAccessSchema.safeParse({ users }).success, false);
  assert.equal(repositoryAccessSchema.safeParse({ roles: {}, users }).success, false);
});

test('schemas reject arbitrary provider arguments and unimplemented features', () => {
  assert.equal(
    repositorySettingsSchema.safeParse({ description: 'Example', archiveOnDestroy: false }).success,
    false
  );
  assert.equal(
    repositorySettingsSchema.safeParse({ description: 'Example', pages: {} }).success,
    false
  );
  assert.equal(discordChannelSchema.safeParse({ type: 'voice', name: 'example' }).success, false);
  assert.equal(
    discordChannelSchema.safeParse({
      type: 'text',
      name: 'example',
      permissionOverwrites: [{ role: '@everyone', allow: ['ADMINISTRATOR'] }],
    }).success,
    false
  );
  assert.equal(
    packageAccessSchema.safeParse({
      trustedPublisher: { repository: 'modelcontextprotocol/example', workflow: '../bad.yml' },
    }).success,
    false
  );
});
