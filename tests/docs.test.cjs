// The data dictionary lists every column and field in every download, and nothing that no longer exists.
const assert = require('node:assert/strict'),
  crypto = require('node:crypto'),
  fs = require('node:fs'),
  path = require('node:path');
const lens = require('../engine.js'),
  c = require('../compare.js'),
  b = require('../batch.js'),
  x = require('../explain.js'),
  flagsPage = require('../tools/flags-page.cjs');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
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
for (const f of ['README.md', 'CITATION.cff', 'mcp/manifest.json', 'docs/cite.md'])
  assert.ok(read(f).includes(lens.VERSION), f);
for (const f of ['README.md', 'docs/cite.md'])
  for (const [, v] of read(f).matchAll(/\bv(?:ersion )?(\d+\.\d+\.\d+)/g)) assert.equal(v, lens.VERSION, f);
// Our own scripts and styles carry the version, so a browser never mixes an old saved copy with a new page.
for (const f of ['index.html', 'docs/index.html']) {
  const own = [...read(f).matchAll(/<(?:script|link rel="stylesheet")[^>]* (?:src|href)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((u) => !u.startsWith('vendor/'));
  assert.ok(own.length > 2, f);
  for (const u of own) assert.ok(u.endsWith('?v=' + lens.VERSION), `${f}: ${u}`);
}
// Every test file runs on GitHub and is named in the contributing guide.
for (const f of fs.readdirSync(__dirname))
  for (const doc of ['.github/workflows/test.yml', 'CONTRIBUTING.md'])
    assert.ok(read(doc).includes('node tests/' + f), f + ' is missing from ' + doc);
// The flags page covers every flag, in the same words as the Lens.
assert.equal(read('docs/flags.md'), flagsPage.page, 'Run: node tools/flags-page.cjs');
assert.deepEqual([...new Set(flagsPage.codes)].sort(), [...x.codes].sort());
// Every page is in the menu, every menu entry has a page, and every link between files works.
const config = read('docs/docs.js'),
  aliases = Object.fromEntries(
    [...config.matchAll(/'\/([a-z-]+)': '\/\.\.\/([^']+)'/g)].map((m) => [m[1], m[2]]),
  );
assert.equal(Object.keys(aliases).length, 2);
// Docsify skips add-ons that load after it, so search has to come first.
assert.ok(config.indexOf('vendor/search.min.js') < config.indexOf('vendor/docsify.min.js'));
const menu = [...read('docs/_sidebar.md').matchAll(/\]\(([a-z-]+)\.md\)/g)].map((m) => m[1]);
for (const page of menu) assert.ok(fs.existsSync(path.join(root, aliases[page] || `docs/${page}.md`)), page);
for (const f of fs.readdirSync(path.join(root, 'docs')))
  if (f.endsWith('.md') && !['README.md', '_sidebar.md'].includes(f))
    assert.ok(menu.includes(f.slice(0, -3)), f + ' is not in the menu');
const slug = (h) =>
  h
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
const slugs = (f) => [...read(f).matchAll(/^#+ (.+)$/gm)].map((m) => slug(m[1]));
const pages = ['README.md', 'CONTRIBUTING.md', 'mcp/README.md', 'docs/vendor/README.md'];
for (const f of fs.readdirSync(path.join(root, 'docs'))) if (/^[^_].*\.md$/.test(f)) pages.push('docs/' + f);
for (const f of pages)
  for (const [, link] of read(f).matchAll(/\]\(([^)\s]+)\)/g)) {
    const site = /^https:\/\/cabclinical\.github\.io\/clinical-registry-lens\/docs\/#\/(.+)$/.exec(link);
    if (site) {
      assert.ok(menu.includes(site[1]), `${f} links to a missing page: ${link}`);
      continue;
    }
    if (/^https?:/.test(link)) continue;
    const [file, anchor] = link.split('#'),
      target = file ? path.join(path.dirname(f), file) : f;
    assert.ok(fs.existsSync(path.join(root, target)), `${f} links to a missing file: ${link}`);
    if (anchor) assert.ok(slugs(target).includes(anchor), `${f} links to a missing section: ${link}`);
  }
// Both sites load the theme before their styles, so a page never flashes the wrong colours.
for (const f of ['docs/index.html', 'index.html']) {
  const html = read(f);
  assert.ok(
    /theme\.js\?v=[\d.]+"><\/script>/.test(html) && html.indexOf('theme.js') < html.indexOf('stylesheet'),
    f,
  );
}
// The documentation loads only its own files, and Docsify's files are exactly as published.
for (const f of ['docs/index.html', 'index.html'])
  assert.doesNotMatch(read(f), /<(script|link|img)[^>]+(src|href)="(https?:)?\/\//, f);
const sums = [
  ...read('docs/vendor/README.md').matchAll(/^\| `([^`]+)` \| `[^`]+` \| `([0-9a-f]{64})` \|$/gm),
];
assert.equal(sums.length, 3);
for (const [, f, sum] of sums)
  assert.equal(
    crypto
      .createHash('sha256')
      .update(fs.readFileSync(path.join(root, 'docs/vendor', f)))
      .digest('hex'),
    sum,
    f,
  );
console.log('All documentation assertions passed.');
