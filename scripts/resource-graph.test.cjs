const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { compare } = require('./resource-graph-diff.cjs');

const item = (name, inputs = {}, options = {}) => ({
  type: 'test:resource',
  name,
  inputs,
  options,
});

test('detects additions, removals, input changes and lifecycle changes', () => {
  const before = [item('remove'), item('change', { permission: 'pull' }), item('lifecycle')];
  const after = [
    item('add'),
    item('change', { permission: 'admin' }),
    item('lifecycle', {}, { protect: true }),
  ];
  assert.deepEqual(compare(before, after), {
    added: ['test:resource::add'],
    removed: ['test:resource::remove'],
    changed: ['test:resource::change', 'test:resource::lifecycle'],
  });
});

test('ignores property order and Discord role set ordering, not ordered arrays', () => {
  assert.deepEqual(
    compare(
      [item('a', { expectedRoleIds: ['2', '1'], other: [1, 2] })],
      [item('a', { other: [1, 2], expectedRoleIds: ['1', '2'] })]
    ),
    { added: [], removed: [], changed: [] }
  );
  assert.deepEqual(
    compare([item('a', { other: [1, 2] })], [item('a', { other: [2, 1] })]).changed,
    ['test:resource::a']
  );
});

test('rejects duplicate resource identities', () => {
  assert.throws(() => compare([item('a'), item('a')], []), /Duplicate resource/);
});

test('detects effective provider, parent, alias, dependencies and secret changes', () => {
  const before = item(
    'a',
    { value: 'x' },
    { provider: 'old', parent: 'root', aliasesList: [], dependenciesList: ['a'] }
  );
  for (const patch of [
    { provider: 'new' },
    { parent: 'other' },
    { aliasesList: [{ urn: 'old' }] },
    { dependenciesList: [] },
  ]) {
    const after = { ...before, options: { ...before.options, ...patch } };
    assert.equal(compare([before], [after]).changed.length, 1);
  }
  const secret = {
    '4dabf18193072939515e22adb298388d': '1b47061264138c4ac30d75fd1eb44270',
    value: 'x',
  };
  assert.equal(
    compare([before], [{ ...before, inputs: { value: secret } }]).changed.length,
    1
  );
});

test('distinguishes same-named resources by URN', () => {
  const a = { ...item('child'), urn: 'parent-a::child' };
  const b = { ...item('child'), urn: 'parent-b::child' };
  assert.deepEqual(compare([a, b], [b, a]), { added: [], removed: [], changed: [] });
});

test('captures output and invocation differences', () => {
  const a = { ...item('stack'), outputs: { secret: true }, calls: [{ token: 'x' }] };
  assert.equal(compare([a], [{ ...a, outputs: { secret: false } }]).changed.length, 1);
  assert.equal(compare([a], [{ ...a, calls: [{ token: 'y' }] }]).changed.length, 1);
});

test(
  'real recorder captures resolved Cloudflare provider and stack outputs',
  { skip: !process.env.GRAPH_PATH },
  () => {
    const graph = JSON.parse(readFileSync(process.env.GRAPH_PATH, 'utf8'));
    const policy = graph.find((resource) => resource.name === 'access-policy-workspace-sso');
    assert.ok(policy, 'Missing Workspace SSO policy');
    assert.match(policy.options.provider, /pulumi:providers:cloudflare/);
    assert.ok(policy.urn, 'Missing URN');
    const stack = graph.find((resource) => resource.type === 'pulumi:pulumi:Stack');
    assert.ok(stack?.outputs, 'Missing registered stack outputs');
    assert.ok(
      stack.calls.some(
        (call) => call.token === 'github:index/getOrganizationRoles:getOrganizationRoles'
      )
    );
    assert.ok(
      graph.some((resource) => Object.keys(resource.options.propertydependenciesMap ?? {}).length),
      'No property dependencies recorded'
    );
  }
);
