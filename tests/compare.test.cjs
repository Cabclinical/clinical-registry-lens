const assert = require('node:assert/strict');
const c = require('../compare.js');
const make = () => ({
  protocolSection: {
    identificationModule: { nctId: 'NCT00000000', briefTitle: 'Synthetic' },
    statusModule: {
      overallStatus: 'RECRUITING',
      statusVerifiedDate: '2025-03',
      lastUpdatePostDateStruct: { date: '2025-03-14' },
      primaryCompletionDateStruct: { date: '2026-06', type: 'ESTIMATED' },
    },
    designModule: { phases: ['PHASE2'], enrollmentInfo: { count: 240, type: 'ESTIMATED' } },
    outcomesModule: {
      primaryOutcomes: [{ measure: 'Walking distance', timeFrame: '12 weeks' }],
      secondaryOutcomes: [{ measure: 'Falls', timeFrame: '24 weeks' }],
    },
    eligibilityModule: {
      eligibilityCriteria: 'Inclusion Criteria:\n\n* A\n* B',
      minimumAge: '18 Years',
      healthyVolunteers: false,
    },
    contactsLocationsModule: {
      locations: [
        { facility: 'Site', city: 'Toronto', country: 'Canada', status: 'RECRUITING' },
        { facility: 'Site', city: 'Toronto', country: 'Canada', status: 'COMPLETED' },
        { facility: 'Other', city: 'Ottawa', country: 'Canada' },
      ],
    },
  },
  hasResults: false,
});
const later = (edit) => {
  const r = make();
  r.protocolSection.statusModule.lastUpdatePostDateStruct.date = '2026-11-02';
  edit?.(r.protocolSection, r);
  return r;
};
const codes = (r) => r.changes.map((x) => x.code);
const get = (r, k) => r.changes.find((x) => x.code === k);
// Identical content: no changes, and an honest note when the dates cannot order the versions.
let r = c.compare(make(), make());
assert.deepEqual(codes(r), []);
assert.equal(r.order, 'unknown');
assert.match(r.notes[0], /same "last update posted" date/);
assert.equal(r.unchanged.length, 17);
assert.equal(r.unchanged.find((x) => x.code === 'MAX_AGE').recorded, false);
assert.equal(r.unchanged.find((x) => x.code === 'STATUS').recorded, true);
// Simple fields.
r = c.compare(
  make(),
  later((p) => {
    p.statusModule.overallStatus = 'ACTIVE_NOT_RECRUITING';
    p.designModule.enrollmentInfo = { count: 180, type: 'ACTUAL' };
    delete p.eligibilityModule.minimumAge;
  }),
);
assert.deepEqual(codes(r), ['STATUS', 'ENROLMENT', 'MIN_AGE']);
assert.equal(get(r, 'STATUS').after, 'Active not recruiting');
assert.equal(get(r, 'ENROLMENT').before, '240 (estimated)');
assert.equal(get(r, 'MIN_AGE').after, null);
// An estimated date becoming actual is a change, and zero enrolment is a value.
r = c.compare(
  make(),
  later((p) => {
    p.statusModule.primaryCompletionDateStruct.type = 'ACTUAL';
    p.designModule.enrollmentInfo.count = 0;
  }),
);
assert.deepEqual(codes(r), ['ENROLMENT', 'PRIMARY_COMPLETION']);
assert.equal(get(r, 'ENROLMENT').after, '0 (estimated)');
// Versions are put in date order whichever way they are chosen.
const x = c.compare(
    make(),
    later((p) => {
      p.identificationModule.briefTitle = 'New';
    }),
  ),
  y = c.compare(
    later((p) => {
      p.identificationModule.briefTitle = 'New';
    }),
    make(),
  );
assert.deepEqual(x, y);
assert.equal(x.order, 'dated');
assert.equal(get(x, 'TITLE').before, 'Synthetic');
// A live record is always the later one, with a warning when a saved file claims a later date.
r = c.compare(later(), make(), { source: 'file' }, { source: 'live', retrievedAt: '2026-12-30T00:00:00Z' });
assert.equal(r.order, 'live');
assert.equal(r.later.source, 'live');
assert.equal(r.later.lastUpdatePosted, '2025-03-14');
assert.match(r.notes[0], /genuine record/);
const nodate = make();
delete nodate.protocolSection.statusModule.lastUpdatePostDateStruct;
assert.equal(c.compare(nodate, make()).order, 'unknown');
// Endpoints: a changed time frame, a reworded name, and a repeated name.
r = c.compare(
  make(),
  later((p) => {
    p.outcomesModule.primaryOutcomes[0].timeFrame = '24 weeks';
    p.outcomesModule.secondaryOutcomes[0].measure = 'Number of falls';
  }),
);
assert.deepEqual(get(r, 'PRIMARY_ENDPOINTS').details, [
  { kind: 'changed', item: 'Walking distance', part: 'Time frame', before: '12 weeks', after: '24 weeks' },
]);
assert.deepEqual(
  get(r, 'SECONDARY_ENDPOINTS').details.map((d) => d.kind),
  ['removed', 'added'],
);
assert.equal(c.tally(get(r, 'SECONDARY_ENDPOINTS').details), '1 no longer listed, 1 added');
r = c.compare(
  make(),
  later((p) => {
    p.outcomesModule.primaryOutcomes.unshift({ measure: 'Walking distance', timeFrame: '52 weeks' });
  }),
);
assert.deepEqual(
  get(r, 'PRIMARY_ENDPOINTS').details.map((d) => [d.kind, d.after]),
  [['added', 'Walking distance (time frame: 52 weeks)']],
);
// Moving an endpoint from primary to secondary shows in both lists.
r = c.compare(
  make(),
  later((p) => {
    p.outcomesModule.secondaryOutcomes.push(p.outcomesModule.primaryOutcomes.pop());
  }),
);
assert.deepEqual(codes(r), ['PRIMARY_ENDPOINTS', 'SECONDARY_ENDPOINTS']);
assert.equal(get(r, 'PRIMARY_ENDPOINTS').after, null);
// The overall line counts every entry reported, once each, and matches the rows of the changes CSV.
r = c.compare(
  make(),
  later((p) => {
    p.statusModule.overallStatus = 'COMPLETED';
    const o = p.outcomesModule;
    o.primaryOutcomes[0].timeFrame = '24 weeks';
    o.primaryOutcomes[0].description = 'New';
    o.secondaryOutcomes[0].measure = 'Number of falls';
    p.contactsLocationsModule.locations.pop();
  }),
);
assert.deepEqual(c.totals(r), { added: 1, removed: 2, changed: 3 });
assert.equal(c.summary(r), '1 added, 2 no longer listed, 3 changed');
assert.equal(
  c
    .csv(r)
    .split('\r\n')
    .filter((l) => /^"[^"]*","[^"]*","[^"]*","(added|removed|changed)"/.test(l)).length,
  6,
);
assert.equal(c.summary(c.compare(make(), make())), '');
// Eligibility: line changes are found; order and spacing are ignored.
r = c.compare(
  make(),
  later((p) => {
    p.eligibilityModule.eligibilityCriteria = 'Inclusion Criteria:\r\n* A\r\n*  C';
  }),
);
assert.deepEqual(
  get(r, 'CRITERIA').details.map((d) => [d.kind, d.item]),
  [
    ['removed', '* B'],
    ['added', '* C'],
  ],
);
assert.deepEqual(
  codes(
    c.compare(
      make(),
      later((p) => {
        p.eligibilityModule.eligibilityCriteria = 'Inclusion Criteria:\n* B\n\n\n* A ';
      }),
    ),
  ),
  [],
);
// Sites with the same name are paired by status first.
r = c.compare(
  make(),
  later((p) => {
    p.contactsLocationsModule.locations.reverse();
  }),
);
assert.deepEqual(codes(r), []);
r = c.compare(
  make(),
  later((p) => {
    const l = p.contactsLocationsModule.locations;
    l[0].status = 'COMPLETED';
    l.pop();
  }),
);
assert.deepEqual(
  get(r, 'SITES').details.map((d) => [d.kind, d.before, d.after]),
  [
    ['changed', 'Recruiting', 'Completed'],
    ['removed', 'Other, Ottawa, Canada', null],
  ],
);
// Refusals.
assert.throws(
  () =>
    c.compare(
      make(),
      later((p) => {
        p.identificationModule.nctId = 'NCT11111111';
      }),
    ),
  /two different studies/,
);
assert.throws(() => c.compare({}, make()), /first version is not/);
assert.throws(() => c.compare({ schemaVersion: '0.1.2', flags: [] }, make()), /inspection JSON/);
// File names, CSV and repeatability.
assert.equal(c.retrievedFromName('NCT12345678-record-20261230T150405Z (1).json'), '2026-12-30T15:04:05Z');
assert.equal(c.retrievedFromName('NCT12345678-record-20261330T150405Z.json'), null);
assert.equal(c.retrievedFromName('trial.json'), null);
const attack = c.compare(
  make(),
  later((p) => {
    p.identificationModule.briefTitle = '=HYPERLINK("http://example.test")';
  }),
);
assert.ok(c.csv(attack).includes("'=HYPERLINK"));
assert.equal(c.csv(attack).split('\r\n').length, 18);
assert.equal(JSON.stringify(c.compare(make(), later())), JSON.stringify(c.compare(make(), later())));
console.log('All comparison assertions passed.');
