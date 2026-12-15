import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROLE_IDS } from '../src/config/roleIds';
import {
  buildMembers,
  buildRoleDefinitions,
  loadMembers,
  loadRoleDefinitions,
} from '../src/config/roster';

const rootRole = {
  id: ROLE_IDS.STEERING_COMMITTEE,
  config: { description: 'root', github: { team: 'root', children: [ROLE_IDS.SDK_MAINTAINERS] } },
  members: [],
};
const childRole = {
  id: ROLE_IDS.SDK_MAINTAINERS,
  config: { description: 'child', github: { team: 'child' } },
  members: [],
};

test('derives parent relations without changing direct membership', () => {
  const roles = buildRoleDefinitions([rootRole, { ...childRole, members: ['example'] }]);
  assert.equal(roles[1].github?.parent, rootRole.id);
  assert.deepEqual(buildMembers([{ id: 'example', user: { github: 'example' } }], roles), [
    { github: 'example', memberOf: [childRole.id] },
  ]);
});

test('rejects unknown children, multiple parents, cycles and duplicate roles', () => {
  assert.throws(() => buildRoleDefinitions([rootRole]));
  assert.throws(
    () => buildRoleDefinitions([rootRole, childRole, { ...rootRole, id: ROLE_IDS.MEMBERS }]),
    /Multiple parents/
  );
  assert.throws(() =>
    buildRoleDefinitions([
      rootRole,
      {
        ...childRole,
        config: { ...childRole.config, github: { team: 'child', children: [rootRole.id] } },
      },
    ])
  );
  assert.throws(() => buildRoleDefinitions([childRole, childRole]), /Duplicate role ID/);
});

test('rejects roles that share a GitHub team, Discord role or Google group', () => {
  for (const [a, b] of [
    [{ github: { team: 'A' } }, { github: { team: 'a' } }],
    [{ discord: { role: 'A' } }, { discord: { role: 'a' } }],
    [{ google: { group: 'A' } }, { google: { group: 'a' } }],
  ]) {
    assert.throws(
      () =>
        buildRoleDefinitions([
          { id: ROLE_IDS.GO_SDK, config: { description: 'a', ...a }, members: [] },
          { id: ROLE_IDS.RUST_SDK, config: { description: 'b', ...b }, members: [] },
        ]),
      /Duplicate/
    );
  }
});

test('rejects duplicate identities and unknown or repeated membership', () => {
  assert.throws(() =>
    buildMembers(
      [
        { id: 'a', user: { github: 'Alice' } },
        { id: 'b', user: { github: 'alice' } },
      ],
      []
    )
  );
  assert.throws(() =>
    buildMembers([], [{ id: ROLE_IDS.MEMBERS, description: 'members', members: ['a'] }])
  );
  assert.throws(() =>
    buildMembers(
      [{ id: 'a', user: { github: 'alice' } }],
      [{ id: ROLE_IDS.MEMBERS, description: 'members', members: ['a', 'a'] }]
    )
  );
});

test('loads a complete TOML roster and rejects missing or unexpected configuration', () => {
  const root = mkdtempSync(join(tmpdir(), 'access-roster-loader-'));
  try {
    const users = join(root, 'users');
    mkdirSync(users);
    writeFileSync(join(users, 'example.toml'), 'github = "example"');
    for (const id of Object.values(ROLE_IDS)) {
      const dir = join(root, 'roles', id);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'role.toml'), 'description = "Example"');
      writeFileSync(
        join(dir, 'members.toml'),
        id === ROLE_IDS.MEMBERS ? 'members = ["example"]' : 'members = []'
      );
    }

    const roles = loadRoleDefinitions(root);
    assert.equal(roles.length, Object.keys(ROLE_IDS).length);
    assert.deepEqual(loadMembers(roles, root), [
      { github: 'example', memberOf: [ROLE_IDS.MEMBERS] },
    ]);
    writeFileSync(join(users, 'unexpected.txt'), '');
    assert.throws(() => loadMembers(roles, root));
    rmSync(join(users, 'unexpected.txt'));
    rmSync(join(root, 'roles', ROLE_IDS.MEMBERS, 'members.toml'));
    assert.throws(() => loadRoleDefinitions(root));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
