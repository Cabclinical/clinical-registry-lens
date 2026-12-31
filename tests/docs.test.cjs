// The data dictionary lists every column and field in every download, and nothing that no longer exists.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const lens = require('../engine.js'),
  c = require('../compare.js'),
  b = require('../batch.js'),
  x = require('../explain.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const sections = Object.fromEntries(
  read('docs/data-dictionary.md')
    .split(/^## /m)
    .slice(1)
    .map((s) => [s.slice(0, s.indexOf('\n')).trim(), s]),
);
const listed = (name) => {
  assert.ok(sections[name], 'No section called ' + name);
  return [...sections[name].matchAll(/^\| `([^`]+)`/gm)].map((m) => m[1]);
};
const record = {
  protocolSection: {
    identificationModule: { nctId: 'NCT00000000', briefTitle: 'Synthetic' },
    statusModule: { overallStatus: 'RECRUITING' },
    contactsLocationsModule: { locations: [{ facility: 'A' }] },
  },
  hasResults: false,
};
const options = { asOf: '2026-12-30', mode: 'synthetic' },
  report = lens.inspect(record, options),
  header = (text) =>
    text
      .split('\r\n')[0]
      .split(',')
      .map((h) => h.replace(/"/g, ''));
assert.deepEqual(listed('Site rows CSV'), header(lens.csv(report)));
assert.deepEqual(listed('Set summary CSV'), header(b.csv(b.inspectAll(['NCT00000000'], [record], options))));
assert.deepEqual(listed('Changes CSV'), header(c.csv(c.compare(record, record))));
assert.deepEqual(listed('Inspection JSON'), [
  ...Object.keys(report).flatMap((k) =>
    k === 'locations' || k === 'flags' ? [k, ...Object.keys(report[k][0]).map((f) => k + '[].' + f)] : [k],
  ),
]);
assert.deepEqual(
  listed('Set file'),
  Object.keys(b.makeSet([record], { retrievedAt: '2026-12-30T12:00:00Z' })),
);
assert.deepEqual(listed('Flag codes').sort(), [...x.codes].sort());
// Versions agree everywhere they are shown.
for (const f of ['README.md', 'CITATION.cff', 'mcp/manifest.json'])
  assert.ok(read(f).includes(lens.VERSION), f);
// Every test file runs on GitHub and is named in the README.
for (const f of fs.readdirSync(__dirname))
  for (const doc of ['.github/workflows/test.yml', 'README.md'])
    assert.ok(read(doc).includes('node tests/' + f), f + ' is missing from ' + doc);
console.log('All documentation assertions passed.');
