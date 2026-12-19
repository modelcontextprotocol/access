import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { DISCORD_CHANNEL_PATH, loadDiscordChannels } from '../src/config/channels';

const adopted = 'id = "1234567890123456789"\ntype = "text"\n';

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'discord-channels-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, DISCORD_CHANNEL_PATH);
  mkdirSync(path, { recursive: true });
  function write(name: string, settings = adopted, access = '[roles]') {
    const dir = join(path, name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'resource.toml'), settings);
    writeFileSync(join(dir, 'access.toml'), access);
    return dir;
  }
  return { root, path, write, load: () => loadDiscordChannels(root) };
}

test('preserves channel identity, role order and settings-only channels', (t) => {
  const { write, load } = fixture(t);
  write('new-forum', 'type = "forum"\nname = "help"\navailableTags = [{ name = "go" }]');
  write(
    'existing',
    adopted,
    `
[roles."@everyone"]
deny = ["SEND_MESSAGES"]
allow = ["SEND_MESSAGES_IN_THREADS"]
[roles.registry-maintainers]
allow = ["SEND_MESSAGES"]
[roles.community-managers]
allow = ["SEND_MESSAGES"]
`
  );
  assert.deepEqual(load(), [
    {
      id: '1234567890123456789',
      type: 'text',
      permissionOverwrites: [
        { role: '@everyone', deny: ['SEND_MESSAGES'], allow: ['SEND_MESSAGES_IN_THREADS'] },
        { role: 'registry-maintainers', allow: ['SEND_MESSAGES'] },
        { role: 'community-managers', allow: ['SEND_MESSAGES'] },
      ],
    },
    { name: 'help', type: 'forum', availableTags: [{ name: 'go' }] },
  ]);
});

test('rejects individuals, team slugs, unknown roles and invalid overwrites', (t) => {
  const { write, load } = fixture(t);
  for (const access of [
    '',
    '[roles]\n[users.alice]\nallow = ["VIEW_CHANNEL"]',
    '[roles.registry-wg]\nallow = ["VIEW_CHANNEL"]',
    '[roles.unknown]\nallow = ["VIEW_CHANNEL"]',
    '[roles.moderators]\nallow = ["ADMINISTRATOR"]',
    '[roles.moderators]\nrole = "@everyone"\nallow = ["VIEW_CHANNEL"]',
    '[roles.moderators]\nallow = ["VIEW_CHANNEL"]\ndeny = ["VIEW_CHANNEL"]',
    '[roles.moderators]',
  ]) {
    write('existing', adopted, access);
    assert.throws(load, /Invalid Discord channel|permission overwrite/);
  }
  write('existing', adopted, '[roles.access-maintainers]\nallow = ["VIEW_CHANNEL"]');
  assert.throws(load, /has no Discord role/);
});

test('rejects inline grants, invalid settings and conflicting Pulumi identities', (t) => {
  const { write, load } = fixture(t);
  write('one', adopted + 'permissionOverwrites = []');
  assert.throws(load, /Invalid Discord channel/);
  write('one', adopted + 'requireTag = true');
  assert.throws(load, /text channel/);
  write('one');
  write('two');
  assert.throws(load, /duplicate id/);
  write('two', 'type = "text"\nname = "1234567890123456789"');
  assert.throws(load, /conflicting resource name/);
});

test('rejects missing or extra files and symlinks before reading grants', (t) => {
  const { path, root, write, load } = fixture(t);
  assert.throws(load, /Empty Discord/);
  const dir = write('existing');
  rmSync(join(dir, 'access.toml'));
  assert.throws(load, /Expected access.toml/);
  symlinkSync(join(dir, 'resource.toml'), join(dir, 'access.toml'));
  assert.throws(load, /Unexpected/);
  rmSync(dir, { recursive: true });
  writeFileSync(join(write('existing'), 'extra.toml'), '');
  assert.throws(load, /Expected access.toml/);
  symlinkSync(dir, join(path, 'alias'), 'dir');
  assert.throws(load, /Unexpected/);
  const resources = join(root, 'config', 'resources');
  rmSync(resources, { recursive: true });
  symlinkSync(root, resources, 'dir');
  assert.throws(load, /Invalid directory/);
});
