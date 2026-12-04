const { readFileSync } = require('node:fs');

// These two Discord inputs represent sets. Preserve all other array order.
function canonical(value, field) {
  if (Array.isArray(value)) {
    const items = value.map((item) => canonical(item));
    return field === 'expectedRoleIds' || field === 'managedRoleIds' ? items.sort() : items;
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical(value[key], key)])
    );
  }
  return value;
}

function canonicalResource(resource) {
  // Serialized dynamic provider closures contain executable implementation, not desired
  // resource inputs. Code changes still require separate review and real preview.
  const { __provider, ...inputs } = resource.inputs;
  return canonical({ ...resource, inputs });
}

function compare(before, after) {
  function index(graph) {
    const map = new Map();
    for (const item of graph) {
      const key = item.type + '::' + item.name;
      if (map.has(key)) throw new Error('Duplicate resource: ' + key);
      map.set(key, JSON.stringify(canonicalResource(item)));
    }
    return map;
  }
  const base = index(before);
  const proposed = index(after);
  const added = [...proposed.keys()].filter((key) => !base.has(key)).sort();
  const removed = [...base.keys()].filter((key) => !proposed.has(key)).sort();
  const changed = [...proposed.keys()]
    .filter((key) => base.has(key) && base.get(key) !== proposed.get(key))
    .sort();
  return { added, removed, changed };
}

if (require.main === module) {
  const [basePath, proposedPath, flag] = process.argv.slice(2);
  const base = JSON.parse(readFileSync(basePath, 'utf8'));
  const proposed = JSON.parse(readFileSync(proposedPath, 'utf8'));
  const diff = compare(base, proposed);
  if (flag === '--json') {
    console.log(
      JSON.stringify({
        baseCount: base.length,
        proposedCount: proposed.length,
        added: diff.added.length,
        removed: diff.removed.length,
        changed: diff.changed.length,
      })
    );
    process.exit(0);
  }
  console.log('## Desired Pulumi resource graph (mocked)');
  console.log('');
  console.log('Not a live-state Pulumi preview. Provider behavior and drift are not evaluated.');
  console.log('');
  console.log('| Added | Removed | Changed |');
  console.log('| ---: | ---: | ---: |');
  console.log(`| ${diff.added.length} | ${diff.removed.length} | ${diff.changed.length} |`);
  for (const kind of ['added', 'removed', 'changed']) {
    if (!diff[kind].length) continue;
    console.log('');
    console.log('### ' + kind);
    for (const key of diff[kind]) console.log('- ' + JSON.stringify(key));
  }
  if (flag === '--expect-no-changes' && Object.values(diff).some((items) => items.length)) {
    process.exitCode = 1;
  }
}

module.exports = { canonicalResource, compare };
