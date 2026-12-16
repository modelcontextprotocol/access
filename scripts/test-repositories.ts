import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { loadRepositories, REPOSITORY_PATH } from '../src/config/repositories';
import { checkRepositoryLifecycle } from './check-repository-lifecycle';
import { ROLE_IDS } from '../src/config/roleIds';
import type { Role } from '../src/config/roles';

const roles: Role[] = [
  { id: ROLE_IDS.REGISTRY_MAINTAINERS, description: 'Registry', github: { team: 'registry-wg' } },
  { id: ROLE_IDS.ADMINISTRATORS, description: 'Discord only', discord: { role: 'administrators' } },
];
const admin = '[roles]\nregistry-maintainers = "admin"\n';
const description = 'description = "Example"\n';

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'repositories-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, REPOSITORY_PATH);
  mkdirSync(path, { recursive: true });
  function write(name: string, access: string, resource?: string) {
    const dir = join(path, name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'access.toml'), access);
    if (resource !== undefined) writeFileSync(join(dir, 'resource.toml'), resource);
    return dir;
  }
  return { root, path, write, load: () => loadRepositories(roles, root) };
}

test('discovers access-only and managed repositories and resolves stable role IDs', (t) => {
  const { write, load } = fixture(t);
  write('experimental-ext-example', admin, description);
  write('.github', '[roles]\n');
  assert.deepEqual(load(), [
    { repository: '.github', teams: [] },
    {
      repository: 'experimental-ext-example',
      teams: [{ team: 'registry-wg', permission: 'admin' }],
      settings: { description: 'Example' },
    },
  ]);
});

test('passes only supported settings through to the adapter', (t) => {
  const { write, load } = fixture(t);
  write('starter', admin);
  const settings = {
    description: 'Example',
    visibility: 'private',
    homepage: 'https://example.org',
    topics: ['mcp'],
    template: 'starter',
  };
  const source = Object.entries(settings)
    .map(([k, v]) => `${k} = ${JSON.stringify(v)}`)
    .join('\n');
  write('example', admin, source);
  assert.deepEqual(load()[0].settings, settings);
});

test('rejects direct users, invalid grants and roles without a GitHub team', (t) => {
  const { write, load } = fixture(t);
  for (const access of [
    '',
    admin + '[users]\nalice = "admin"',
    '[roles]\nunknown = "push"',
    '[roles]\nregistry-wg = "admin"',
    '[roles]\nadministrators = "push"',
    '[roles]\nregistry-maintainers = "owner"',
    admin + 'registry-maintainers = "push"',
  ]) {
    write('example', access);
    assert.throws(load, /Invalid GitHub repository "example"/);
  }
});

test('managed repositories require a description, an admin team and a known template', (t) => {
  const { write, load } = fixture(t);
  write('example', '[roles]', description);
  assert.throws(load, /admin/);
  for (const resource of [
    'description = " "',
    description + 'template = "missing"',
    description + 'template = "example"',
    description + 'archiveOnDestroy = false',
  ]) {
    write('example', admin, resource);
    assert.throws(load, /Invalid GitHub repository "example"/);
  }
});

test('rejects missing access files, unexpected entries and unsafe names', (t) => {
  const { path, write, load } = fixture(t);
  assert.throws(load, /Empty/);
  for (const name of ['.hidden', 'MixedCase', 'bad name']) {
    const dir = write(name, admin);
    assert.throws(load, /Invalid GitHub repository name/);
    rmSync(dir, { recursive: true });
  }
  const dir = join(path, 'example');
  mkdirSync(dir);
  writeFileSync(join(dir, 'resource.toml'), description);
  assert.throws(load, /access.toml/);
  write('example', admin);
  writeFileSync(join(dir, 'extra.toml'), '');
  assert.throws(load, /access.toml/);
});

test('rejects symlinks at each level of the configuration path', (t) => {
  const { root, path, write, load } = fixture(t);
  const dir = write('example', admin);
  symlinkSync(join(dir, 'access.toml'), join(dir, 'resource.toml'));
  assert.throws(load, /Unexpected/);
  rmSync(join(dir, 'resource.toml'));
  symlinkSync(dir, join(path, 'alias'), 'dir');
  assert.throws(load, /Unexpected/);
  rmSync(join(root, 'config', 'resources'), { recursive: true });
  symlinkSync(root, join(root, 'config', 'resources'), 'dir');
  assert.throws(load, /Invalid directory/);
});

test('allows creation and edits but blocks implicit repository lifecycle changes', () => {
  const existing = { repository: 'example', teams: [] };
  const managed = { ...existing, settings: { description: 'Original' } };
  const renamed = { ...managed, repository: 'other' };
  checkRepositoryLifecycle([], [managed]);
  checkRepositoryLifecycle([managed], [{ ...managed, settings: { description: 'Changed' } }]);
  assert.throws(() => checkRepositoryLifecycle([existing], []), /Removing/);
  assert.throws(() => checkRepositoryLifecycle([managed], [renamed]), /renaming/);
  assert.throws(() => checkRepositoryLifecycle([existing], [managed]), /import/);
  assert.throws(() => checkRepositoryLifecycle([managed], [existing]), /retirement/);
  const fromTemplate = { ...managed, settings: { ...managed.settings, template: 'starter' } };
  assert.throws(() => checkRepositoryLifecycle([managed], [fromTemplate]), /template/);
  assert.throws(() => checkRepositoryLifecycle([fromTemplate], [managed]), /template/);
});
