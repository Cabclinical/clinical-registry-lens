const assert = require('node:assert/strict');
const lens = require('../engine.js');
const asOf = '2026-12-29';
const base = {
  protocolSection: {
    identificationModule: { nctId: 'NCT00000000', briefTitle: 'Synthetic' },
    statusModule: {
      overallStatus: 'RECRUITING',
      statusVerifiedDate: '2025-12',
      lastUpdatePostDateStruct: { date: '2026-01-01' },
    },
    contactsLocationsModule: {
      locations: [
        { country: 'Canada', status: 'ACTIVE_NOT_RECRUITING' },
        { country: 'Canada' },
        { country: 'United States', status: 'RECRUITING' },
      ],
    },
  },
  hasResults: false,
};
assert.equal(lens.idFrom('nct12345678'), 'NCT12345678');
assert.equal(lens.idFrom('https://clinicaltrials.gov/study/NCT12345678?x=1'), 'NCT12345678');
for (const s of [
  'NCT123',
  'http://clinicaltrials.gov/study/NCT12345678',
  'https://clinicaltrials.gov.example.org/study/NCT12345678',
  'https://evil.test/NCT12345678',
  'https://clinicaltrials.gov@evil.test/study/NCT12345678',
])
  assert.throws(() => lens.idFrom(s));
assert.equal(lens.ageFlag('2025-12', asOf), 'uncertain');
assert.equal(lens.ageFlag('2025-11', asOf), 'older');
assert.equal(lens.ageFlag('2025-12-29', asOf), 'recent');
assert.equal(lens.ageFlag('2025-12-28', asOf), 'older');
assert.equal(lens.ageFlag('2027-01', asOf), 'future');
assert.equal(lens.ageFlag('2024-02-30', asOf), 'unknown');
assert.equal(lens.ageFlag('2023-02-28', '2024-02-29'), 'recent');
const inspect = (b) => lens.inspect(b, { asOf, mode: 'synthetic' });
const r = inspect(base);
assert.equal(r.sourceUrl, null);
assert.equal(r.hasResults, false);
assert.equal(lens.summarizeSites(r, 'Canada').recruiting, 0);
assert.equal(lens.summarizeSites(r, 'Canada').missing, 1);
assert.equal(
  r.flags.some((f) => f.code === 'STATUS_CONFLICT'),
  false,
);
const closed = structuredClone(base);
closed.protocolSection.statusModule.overallStatus = 'COMPLETED';
assert.ok(inspect(closed).flags.some((f) => f.code === 'STATUS_CONFLICT'));
const absent = structuredClone(base);
absent.protocolSection.contactsLocationsModule.locations = [];
delete absent.hasResults;
assert.equal(inspect(absent).hasResults, null);
assert.ok(inspect(absent).flags.some((f) => f.code === 'SITE_LIST'));
const unknown = structuredClone(base);
unknown.protocolSection.contactsLocationsModule.locations[1].status = 'UNKNOWN';
assert.equal(lens.summarizeSites(inspect(unknown), 'Canada').missing, 1);
assert.ok(inspect(unknown).flags.some((f) => f.code === 'SITE_STATUS'));
const attack = structuredClone(base);
attack.protocolSection.contactsLocationsModule.locations[0].facility = '=HYPERLINK("http://example.test")';
assert.ok(lens.csv(inspect(attack)).includes("'=HYPERLINK"));
assert.equal(JSON.stringify(inspect(base)), JSON.stringify(inspect(base)));
assert.throws(() => lens.inspect({}, { asOf }));
assert.throws(() => lens.inspect(base, { asOf, expectedId: 'NCT12345678' })); // A closed study: absent site status is normal, and the flag says so.
const shut = structuredClone(base);
shut.protocolSection.statusModule.overallStatus = 'TERMINATED';
const shutFlag = inspect(shut).flags.find((f) => f.code === 'SITE_STATUS');
assert.equal(shutFlag.state, 'not recorded');
assert.match(shutFlag.detail, /commonly absent once a study has closed/);
assert.match(shutFlag.detail, /overall status is terminated/);
const open = inspect(base).flags.find((f) => f.code === 'SITE_STATUS');
assert.equal(open.state, 'review needed');
assert.doesNotMatch(open.detail, /commonly absent/);
// The reference date is the only time input: same record, same date, same bytes.
assert.equal(
  JSON.stringify(lens.inspect(base, { asOf: '2026-06-01', mode: 'synthetic' })),
  JSON.stringify(lens.inspect(base, { asOf: '2026-06-01', mode: 'synthetic' })),
);
assert.notEqual(
  JSON.stringify(lens.inspect(base, { asOf: '2026-06-01', mode: 'synthetic' })),
  JSON.stringify(lens.inspect(base, { asOf: '2027-06-01', mode: 'synthetic' })),
);
// Overall status Unknown is a recognized value, but it is flagged for review.
const unk = structuredClone(base);
unk.protocolSection.statusModule.overallStatus = 'UNKNOWN';
unk.protocolSection.statusModule.lastKnownStatus = 'NOT_YET_RECRUITING';
const unkFlags = inspect(unk).flags.filter((f) => f.code === 'OVERALL_STATUS_UNKNOWN');
assert.equal(unkFlags.length, 1);
assert.equal(unkFlags[0].state, 'review needed');
assert.match(unkFlags[0].detail, /Last known status: not yet recruiting\./);
assert.equal(
  inspect(unk).flags.some((f) => f.code === 'OVERALL_STATUS'),
  false,
);
assert.equal(inspect(unk).overallStatus, 'UNKNOWN');
delete unk.protocolSection.statusModule.lastKnownStatus;
assert.match(
  inspect(unk).flags.find((f) => f.code === 'OVERALL_STATUS_UNKNOWN').detail,
  /No last known status is recorded/,
);
assert.equal(
  inspect(base).flags.some((f) => f.code === 'OVERALL_STATUS_UNKNOWN'),
  false,
);
assert.equal(
  lens.recordFileName('NCT12345678', '2026-12-30T15:04:05.678Z'),
  'NCT12345678-record-20261230T150405Z.json',
);
// Requests that fail each get their own plain message.
const problems = [429, 404, 503, 400, 'timeout', 'unreadable', 'offline'].map(lens.requestProblem);
assert.equal(new Set(problems).size, 7);
assert.ok(problems.every((m) => m.includes('ClinicalTrials.gov') && !m.includes('undefined')));
assert.match(problems[0], /limiting requests.*429.*Wait a minute/);
// The version shown on the page and in the citation file matches the rule version.
const read = (f) => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', f), 'utf8');
assert.ok(read('index.html').includes('v' + lens.VERSION + ' '));
assert.ok(read('CITATION.cff').includes('version: ' + lens.VERSION));
assert.ok(read('CHANGELOG.md').includes('## ' + lens.VERSION));
console.log('All deterministic engine assertions passed.');
