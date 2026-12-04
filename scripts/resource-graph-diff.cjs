const { readFileSync } = require('node:fs');

// These two Discord inputs represent sets. Preserve all other array order.
function canonical(value, field) {
  if (Array.isArray(value)) {
    const items = value.map((item) => canonical(item));
    return [
      'expectedRoleIds',
      'managedRoleIds',
      'dependenciesList',
      'urnsList',
      'ignorechangesList',
      'replaceonchangesList',
      'additionalsecretoutputsList',
      'aliasurnsList',
      'replaceWithList',
    ].includes(field)
      ? items.sort()
      : items;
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

function identity(item) {
  return item.urn ?? item.type + '::' + item.name;
}

function compare(before, after) {
  function index(graph) {
    const map = new Map();
    for (const item of graph) {
      const key = identity(item);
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
  console.log('## Desired Pulumi resource graph (mocked; includes stack metadata)');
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
    // No raw values are published: even a mock input can contain a secret.
    const escape = (value) =>
      String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/[\r\n]/g, ' ');
    const baseIndex = new Map(base.map((item) => [identity(item), canonicalResource(item)]));
    const proposedIndex = new Map(
      proposed.map((item) => [identity(item), canonicalResource(item)])
    );
    for (const key of diff[kind].slice(0, 500)) {
      console.log('- <code>' + escape(key).slice(0, 512) + '</code>');
      if (kind !== 'changed') continue;
      const a = baseIndex.get(key);
      const b = proposedIndex.get(key);
      for (const section of ['inputs', 'options', 'outputs', 'calls']) {
        if (JSON.stringify(a[section]) === JSON.stringify(b[section])) continue;
        const left = a[section] ?? {};
        const right = b[section] ?? {};
        const fields = [...new Set([...Object.keys(left), ...Object.keys(right)])].filter(
          (field) => JSON.stringify(left[field]) !== JSON.stringify(right[field])
        );
        console.log(
          '  - ' +
            section +
            ': ' +
            fields
              .slice(0, 30)
              .map((field) => escape(field).slice(0, 128))
              .join(', ')
        );
      }
    }
    if (diff[kind].length > 500) console.log('- Remaining entries omitted.');
  }
  if (flag === '--expect-no-changes' && Object.values(diff).some((items) => items.length)) {
    process.exitCode = 1;
  }
}

module.exports = { canonicalResource, compare };
