const assert = require('node:assert/strict');
const lens = require('../engine.js'),
  x = require('../explain.js');
// Every flag the rules can raise has an explanation, and there are none for flags that do not exist.
const source = require('node:fs').readFileSync(
  require('node:path').join(__dirname, '..', 'engine.js'),
  'utf8',
);
const raised = [...new Set([...source.matchAll(/\bflag\(\s*'([A-Z_]+)'/g)].map((m) => m[1]))].sort();
assert.ok(raised.length >= 11);
assert.deepEqual([...x.codes].sort(), raised);
const asOf = '2026-12-30';
const make = (edit) => {
  const r = {
    protocolSection: {
      identificationModule: { nctId: 'NCT00000000', briefTitle: 'Synthetic' },
      statusModule: {
        overallStatus: 'RECRUITING',
        statusVerifiedDate: '2026-12',
        lastUpdatePostDateStruct: { date: '2026-12-01' },
      },
      contactsLocationsModule: {
        locations: [
          { country: 'Canada', status: 'RECRUITING' },
          { country: 'France', status: 'COMPLETED' },
        ],
      },
    },
    hasResults: false,
  };
  edit?.(r.protocolSection, r);
  return r;
};
const seen = new Set();
const check = (code, line, edit, more) => {
  const report = lens.inspect(make(edit), { asOf, mode: 'synthetic' }),
    flag = report.flags.find((f) => f.code === code);
  assert.ok(flag, code + ' was not raised');
  seen.add(code);
  const e = x.explain(flag, report);
  assert.equal(x.plain(e.line), line);
  for (const k of ['is', 'why', 'not']) assert.ok(e[k].length > 20 && /[.]$/.test(e[k]), code + ' ' + k);
  for (const l of e.links) assert.match(l.url, /^https:\/\/(clinicaltrials\.gov|www\.ecfr\.gov)\//);
  assert.ok(e.links.length);
  more?.(e);
};
const status = (v) => (p) => {
    p.statusModule.overallStatus = v;
  },
  verified = (v) => (p) => {
    p.statusModule.statusVerifiedDate = v;
  },
  sites = (v) => (p) => {
    p.contactsLocationsModule.locations = v;
  };
check('OVERALL_STATUS', 'No overall status is recorded.', status(undefined));
check(
  'OVERALL_STATUS',
  'The overall status, NEW_VALUE, is not one the Lens recognizes.',
  status('NEW_VALUE'),
);
check(
  'OVERALL_STATUS_UNKNOWN',
  'The overall status is Unknown. Last known status: active not recruiting.',
  (p) => {
    p.statusModule.overallStatus = 'UNKNOWN';
    p.statusModule.lastKnownStatus = 'ACTIVE_NOT_RECRUITING';
  },
);
check(
  'OVERALL_STATUS_UNKNOWN',
  'The overall status is Unknown. No last known status is recorded.',
  status('UNKNOWN'),
);
// The 12-month rule always names the reference date it used.
check(
  'VERIFICATION_AGE',
  'Last verified 2023-02, more than 12 months before the reference date, 2026-12-30.',
  verified('2023-02'),
  (e) => assert.match(e.not, /once all the required information has been submitted/),
);
check(
  'VERIFICATION_AGE',
  'Last verified 2025-12. Without an exact day, the Lens cannot tell whether that is more than 12 months before the reference date, 2026-12-30.',
  verified('2025-12'),
);
check(
  'VERIFICATION_AGE',
  'Last verified 2027-01, which is after the reference date, 2026-12-30.',
  verified('2027-01'),
);
check('VERIFICATION_AGE', 'No verification date is recorded.', verified(undefined));
check('VERIFICATION_AGE', 'The verification date, soon, cannot be read as a date.', verified('soon'));
check('LAST_UPDATE', 'No last update posted date is recorded.', (p) => {
  delete p.statusModule.lastUpdatePostDateStruct;
});
check('SITE_LIST', 'No study sites are listed.', sites([]));
check(
  'SITE_STATUS',
  '1 of 2 sites has no usable status of its own.',
  sites([{ country: 'Canada', status: 'RECRUITING' }, { country: 'Canada' }]),
  (e) => assert.doesNotMatch(e.not, /once a study has closed/),
);
check(
  'SITE_STATUS',
  '2 of 2 sites have no usable status of their own.',
  (p) => {
    status('COMPLETED')(p);
    sites([{ country: 'Canada' }, { country: 'Canada', status: 'UNKNOWN' }])(p);
  },
  (e) => assert.match(e.not, /once a study has closed/),
);
check('LOCATION_COUNTRY', '1 site has no country recorded.', sites([{ status: 'RECRUITING' }]));
check(
  'STATUS_CONFLICT',
  '1 site is marked Recruiting, but the overall status is Active not recruiting.',
  status('ACTIVE_NOT_RECRUITING'),
);
check(
  'NO_RECRUITING_SITE_REPORTED',
  'The study is marked Recruiting, but its 1 listed site is not.',
  sites([{ country: 'Canada', status: 'COMPLETED' }]),
);
check(
  'NO_RECRUITING_SITE_REPORTED',
  'The study is marked Recruiting, but none of its 2 listed sites is.',
  sites([
    { country: 'Canada', status: 'COMPLETED' },
    { country: 'Canada', status: 'COMPLETED' },
  ]),
);
check('RESULTS_AVAILABILITY', 'The record does not say whether results are posted.', (p, r) => {
  delete r.hasResults;
});
check('TITLE', 'No brief title is recorded.', (p) => {
  delete p.identificationModule.briefTitle;
});
assert.deepEqual([...seen].sort(), raised);
console.log('All explanation assertions passed.');
