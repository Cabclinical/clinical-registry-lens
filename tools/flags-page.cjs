// Writes docs/flags.md from the explanations the Lens shows, so the two always say the same thing.
// Run it after changing explain.js: node tools/flags-page.cjs
const fs = require('node:fs'),
  path = require('node:path');
const lens = require('../engine.js'),
  { explain, plain } = require('../explain.js');
const asOf = '2026-12-30';

// A complete synthetic record that raises no flags. Each entry below changes one thing.
const record = () => ({
  protocolSection: {
    identificationModule: { nctId: 'NCT00000000', briefTitle: 'Synthetic study' },
    statusModule: {
      overallStatus: 'RECRUITING',
      statusVerifiedDate: '2026-12-01',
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
});
const status = (r) => r.protocolSection.statusModule,
  sites = (r) => r.protocolSection.contactsLocationsModule;
const FLAGS = [
  [
    'Unknown overall status',
    'OVERALL_STATUS_UNKNOWN',
    (r) => Object.assign(status(r), { overallStatus: 'UNKNOWN', lastKnownStatus: 'RECRUITING' }),
  ],
  ['Old verification date', 'VERIFICATION_AGE', (r) => (status(r).statusVerifiedDate = '2023-02')],
  [
    'Verification date too close to call',
    'VERIFICATION_AGE',
    (r) => (status(r).statusVerifiedDate = '2025-12'),
  ],
  [
    'Verification date after the reference date',
    'VERIFICATION_AGE',
    (r) => (status(r).statusVerifiedDate = '2027-01'),
  ],
  ['No usable verification date', 'VERIFICATION_AGE', (r) => delete status(r).statusVerifiedDate],
  [
    'Site and study status disagree',
    'STATUS_CONFLICT',
    (r) => (status(r).overallStatus = 'ACTIVE_NOT_RECRUITING'),
  ],
  [
    'Recruiting study with no recruiting site',
    'NO_RECRUITING_SITE_REPORTED',
    (r) => (sites(r).locations[0].status = 'COMPLETED'),
  ],
  ['Sites without a status', 'SITE_STATUS', (r) => delete sites(r).locations[1].status],
  ['Sites without a country', 'LOCATION_COUNTRY', (r) => delete sites(r).locations[1].country],
  ['No sites listed', 'SITE_LIST', (r) => (sites(r).locations = [])],
  ['No usable overall status', 'OVERALL_STATUS', (r) => delete status(r).overallStatus],
  ['No last update date', 'LAST_UPDATE', (r) => delete status(r).lastUpdatePostDateStruct],
  ['Results availability not stated', 'RESULTS_AVAILABILITY', (r) => delete r.hasResults],
  ['No brief title', 'TITLE', (r) => delete r.protocolSection.identificationModule.briefTitle],
];

const section = ([title, code, change]) => {
  const raw = record();
  change(raw);
  const report = lens.inspect(raw, { asOf, mode: 'synthetic' }),
    flag = report.flags.find((f) => f.code === code),
    x = explain(flag, report);
  return `## ${title}

> ${plain(x.line)}

- **What it is:** ${x.is}
- **Why it is flagged:** ${x.why}
- **What it does not tell you:** ${x.not}

Shown as "${flag.state}". Code in downloads: \`${code}\`. ${x.links.map((l) => `[${l.label}](${l.url})`).join(' · ')}
`;
};
const page = `# What each flag means

A flag marks something to look at. It does not grade a study.

- **Review needed** means the record holds something old, unclear or conflicting.
- **Not recorded** means an entry is missing, or the Lens cannot use it.

These are the same explanations the Lens shows beside each flag. The example lines come from made-up records, checked against a reference date of ${asOf}.

${FLAGS.map(section).join('\n')}`;

module.exports = { page, codes: FLAGS.map((f) => f[1]) };
if (require.main === module) fs.writeFileSync(path.join(__dirname, '..', 'docs', 'flags.md'), page);
