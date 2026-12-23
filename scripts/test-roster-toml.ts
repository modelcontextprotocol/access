import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { directoryEntries, parseRosterToml, readRosterToml } from '../src/config/readToml';
import { membersSchema, roleSchema, userIdSchema, userSchema } from '../src/schemas/roster';

test('valid TOML user, role and membership data', () => {
  assert.deepEqual(
    userSchema.parse(
      parseRosterToml('github = "example"\ngithubUserId = 42\ndiscord = "123456789"')
    ),
    { github: 'example', githubUserId: 42, discord: '123456789' }
  );
  assert.deepEqual(
    roleSchema.parse(
      parseRosterToml('description = "Example"\n[github]\nteam = "example"\nchildren = ["go-sdk"]')
    ),
    { description: 'Example', github: { team: 'example', children: ['go-sdk'] } }
  );
  assert.deepEqual(membersSchema.parse(parseRosterToml('members = ["example"]')), {
    members: ['example'],
  });
  assert.deepEqual(membersSchema.parse(parseRosterToml('members = []')), { members: [] });
});

test('rejects duplicate keys, invalid syntax, unsafe keys and non-JSON data types', () => {
  for (const source of [
    'a = 1\na = 2',
    'a = 1\n[a]\nb = 2',
    '[a]\nb = 1\n[a]\nc = 2',
    'a = [',
    '__proto__ = {}',
    'constructor = {}',
    'a = 2026-12-09',
    'a = 12:00:00',
    'a = 2026-12-09T12:00:00Z',
    'a = nan',
    'a = inf',
    'a = 9007199254740992',
  ]) {
    assert.throws(() => parseRosterToml(source), source);
  }
});

test('bounds TOML size, node count and nesting', () => {
  assert.throws(() => parseRosterToml('x'.repeat(65537)));
  assert.throws(() => parseRosterToml('a = [' + '1,'.repeat(5000) + ']'));
  assert.throws(() => parseRosterToml('a = ' + '['.repeat(40) + '1' + ']'.repeat(40)));
});

test('strict schemas reject unknown keys, unsafe IDs and wrong types', () => {
  for (const user of [
    { github: 'a', memberOf: [] },
    { discord: 123 },
    { githubUserId: -1 },
    { githubUserId: Number.MAX_SAFE_INTEGER + 1 },
    { additionalSsoGithubUserId: 0 },
    { additionalSsoGithubUserId: 'octo' },
    { existingGWSUser: 'true' },
  ]) {
    assert.equal(userSchema.safeParse(user).success, false);
  }
  for (const role of [
    { description: 'a', github: { team: 'a', parent: 'members' } },
    { description: 'a', github: { team: 'a', children: ['unknown-role'] } },
    { description: 'a', discord: { role: 'a', permissions: ['ADMINISTRATOR'] } },
    { description: 'a', google: { group: 'a', extra: true } },
    { description: 'a', owners: [] },
  ]) {
    assert.equal(roleSchema.safeParse(role).success, false);
  }
  for (const id of ['../a', '/a', 'a/b', 'a\\b', '.', '..', 'UpperCase', '']) {
    assert.equal(userIdSchema.safeParse(id).success, false);
    assert.equal(membersSchema.safeParse({ members: [id] }).success, false);
  }
});

test('file reads reject unsafe paths, symlinks, oversized and invalid UTF-8 files', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-roster-'));
  try {
    const dir = join(root, 'users');
    mkdirSync(dir);
    writeFileSync(join(dir, 'a.toml'), 'github = "example"');
    writeFileSync(join(root, 'outside.toml'), 'github = "outside"');
    assert.deepEqual(directoryEntries(dir, 'file'), ['a.toml']);
    assert.deepEqual(userSchema.parse(readRosterToml(dir, 'a.toml')), { github: 'example' });
    assert.throws(() => readRosterToml(dir, '../outside.toml'));
    symlinkSync(join(root, 'outside.toml'), join(dir, 'link.toml'));
    assert.throws(() => directoryEntries(dir, 'file'));
    assert.throws(() => readRosterToml(dir, 'link.toml'));
    symlinkSync(dir, join(root, 'linked-users'));
    assert.throws(() => directoryEntries(join(root, 'linked-users'), 'file'));
    assert.throws(() => readRosterToml(join(root, 'linked-users'), 'a.toml'));
    mkdirSync(join(dir, 'directory.toml'));
    assert.throws(() => readRosterToml(dir, 'directory.toml'));
    writeFileSync(join(dir, 'large.toml'), 'x'.repeat(65537));
    assert.throws(() => readRosterToml(dir, 'large.toml'));
    writeFileSync(join(dir, 'invalid.toml'), Buffer.from([0xff]));
    assert.throws(() => readRosterToml(dir, 'invalid.toml'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
