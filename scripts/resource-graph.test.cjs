const assert = require('node:assert/strict');
const { test } = require('node:test');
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
