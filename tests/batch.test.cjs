const assert = require('node:assert/strict');
const b = require('../batch.js'),
  lens = require('../engine.js');
const rec = (id, edit) => {
  const r = {
    protocolSection: {
      identificationModule: { nctId: id, briefTitle: 'Synthetic ' + id },
      statusModule: {
        overallStatus: 'RECRUITING',
        statusVerifiedDate: '2026-12',
        lastUpdatePostDateStruct: { date: '2026-12-01' },
      },
      contactsLocationsModule: { locations: [{ facility: 'A', country: 'Canada', status: 'RECRUITING' }] },
    },
    hasResults: false,
  };
  edit?.(r.protocolSection, r);
  return r;
};
const A = 'NCT00000001',
  B = 'NCT00000002',
  C = 'NCT00000003',
  opt = { asOf: '2026-12-30', retrievedAt: '2026-12-30T12:00:00Z', mode: 'live' };
// Pasted text: commas, new lines, links, lower case, repeats and mistakes.
let p = b.parseIds(
  'nct00000001, NCT00000002\nhttps://clinicaltrials.gov/study/NCT00000003;NCT00000001 NCT12',
);
assert.deepEqual(p, { ids: [A, B, C], over: [], invalid: ['NCT12'], repeated: 1 });
assert.deepEqual(b.parseIds('').ids, []);
p = b.parseIds(Array.from({ length: 23 }, (_, i) => 'NCT' + String(i + 10000000)).join(' '));
assert.equal(p.ids.length, 20);
assert.equal(p.over.length, 3);
assert.equal(b.requestPath([A, B]), '/api/v2/studies?filter.ids=NCT00000001,NCT00000002&pageSize=20');
// Reports keep the order asked for, and a missing study is named.
let r = b.inspectAll([C, A, B], [rec(A), rec(C)], opt);
assert.deepEqual(
  r.studies.map((s) => s.nctId),
  [C, A],
);
assert.deepEqual(r.missing, [B]);
// A study gets the same report in a set as on its own.
assert.deepEqual(r.studies[1], lens.inspect(rec(A), { ...opt, expectedId: A }));
const out = b.csv(r).split('\r\n');
assert.equal(out.length, 4);
assert.ok(out[3].startsWith('"NCT00000002","Not returned by the registry"'));
const cols = (x) => x.split('","').length;
assert.equal(cols(out[0]), cols(out[3]));
assert.equal(cols(out[0]), cols(out[1]));
// Sets survive saving and opening, and bad ones are refused.
const set = JSON.parse(
  JSON.stringify(b.makeSet([rec(A), rec(B), rec(C)], { retrievedAt: '2026-10-01T00:00:00Z' })),
);
const open = b.readSet(set);
assert.deepEqual(open.ids, [A, B, C]);
assert.deepEqual(open.records[0], rec(A));
assert.throws(() => b.readSet(rec(A)), /not a Lens set/);
assert.throws(() => b.readSet({ ...set, setVersion: 2 }), /newer version/);
assert.throws(() => b.readSet({ ...set, records: [] }), /no studies/);
assert.throws(() => b.readSet({ ...set, records: [rec(A), rec(A)] }), /more than once/);
assert.throws(() => b.readSet({ ...set, records: [{}] }), /no valid NCT/);
// Changes across a set: changed, unchanged and missing are kept apart.
r = b.compareAll(
  open.records,
  [
    rec(A, (p) => {
      p.statusModule.overallStatus = 'COMPLETED';
    }),
    rec(B),
  ],
  {
    earlierSource: { source: 'set', retrievedAt: open.retrievedAt },
    laterSource: { source: 'live', retrievedAt: opt.retrievedAt },
  },
);
assert.deepEqual(
  [r.changed.map((x) => x.nctId), r.unchanged.map((x) => x.nctId), r.missing],
  [[A], [B], [C]],
);
assert.equal(r.changed[0].changes[0].after, 'Completed');
assert.equal(r.changed[0].order, 'live');
assert.equal(r.changed[0].earlier.source, 'set');
assert.equal(r.changed[0].earlier.retrievedAt, '2026-10-01T00:00:00Z');
// Summary wording covers every review flag, and leaves "not recorded" flags to the full inspection.
const words = (e) => b.review(lens.inspect(rec(A, e), opt));
assert.deepEqual(words(), []);
assert.deepEqual(
  words((p) => {
    p.statusModule.overallStatus = 'UNKNOWN';
    p.statusModule.statusVerifiedDate = '2023-02';
    p.contactsLocationsModule.locations = [];
  }),
  ['Status is Unknown', 'Verification over 12 months old'],
);
assert.deepEqual(
  words((p) => {
    p.statusModule.overallStatus = 'COMPLETED';
  }),
  ['A site is marked Recruiting but the study is not'],
);
assert.deepEqual(
  words((p) => {
    p.contactsLocationsModule.locations = [{ country: 'Canada' }];
    p.statusModule.statusVerifiedDate = '2025-12';
  }),
  [
    'Verification date unclear',
    '1 site row(s) without a usable status',
    'No listed site is marked Recruiting',
  ],
);
assert.equal(b.setFileName('2026-12-30T15:04:05.678Z'), 'lens-set-20261230T150405Z.json');
// One changes file for a whole set, with missing studies named.
const all = require('../compare.js')
  .csvAll([...r.changed, ...r.unchanged], r.missing)
  .split('\r\n');
assert.equal(all.length, 1 + 17 + 17 + 1);
assert.ok(all.at(-1).includes('"NCT00000003","Whole record","","not returned by the registry"'));
console.log('All set assertions passed.');
