/* ClinicalRegistry Lens — plain explanations for each flag: a short line, what the entry is, why it is flagged,
   and what it does not tell you. They describe the registry and the Lens rule. They never judge a study.
   Definitions were checked against ClinicalTrials.gov and 42 CFR 11.64 on 2026-12-30. */
(function (root) {
  'use strict';
  const GLOSSARY = 'https://clinicaltrials.gov/study-basics/glossary#',
    DEFINITION = 'https://clinicaltrials.gov/policy/protocol-definitions#';
  const glossary = (term, anchor) => ({ label: 'Registry glossary: ' + term, url: GLOSSARY + anchor });
  const definition = (term, anchor) => ({ label: 'Registry definition: ' + term, url: DEFINITION + anchor });
  const RULE = {
    label: 'US rule: 42 CFR 11.64',
    url: 'https://www.ecfr.gov/current/title-42/chapter-I/subchapter-A/part-11/subpart-D/section-11.64',
  };
  const words = (s) => String(s).toLowerCase().replace(/_/g, ' '),
    title = (s) => words(s).replace(/^./, (x) => x.toUpperCase());
  const sites = (n) => n + (n === 1 ? ' site' : ' sites');
  const CLOSED = new Set(['TERMINATED', 'COMPLETED', 'WITHDRAWN', 'SUSPENDED']);
  const TWO_STATUSES =
    'A record has one overall status, and each site can have its own. They are separate entries.';
  const VERIFIED = 'The date the sponsor or investigator last confirmed that the record was accurate.';

  // The three cases of the 12-month rule, and a missing date.
  const VERIFICATION = {
    older: (r) => ({
      line: [
        'Last verified ',
        { b: r.verificationDate },
        ', more than 12 months before the reference date, ',
        { b: r.asOf },
        '.',
      ],
      why: 'US rules call for this at least every 12 months for the trials they cover. The Lens uses 12 months for every record.',
      not: 'That the record is wrong or that a rule was broken. An old date can be normal once all the required information has been submitted.',
      links: [glossary('Last verified', 'last-verified'), RULE],
    }),
    uncertain: (r) => ({
      line: [
        'Last verified ',
        { b: r.verificationDate },
        '. Without an exact day, the Lens cannot tell whether that is more than 12 months before the reference date, ',
        { b: r.asOf },
        '.',
      ],
      why: 'The Lens does not guess a missing day, so it asks you to look.',
      not: 'That the date is old or wrong. As written, it could fall on either side of the 12-month line.',
      links: [glossary('Last verified', 'last-verified')],
    }),
    future: (r) => ({
      line: [
        'Last verified ',
        { b: r.verificationDate },
        ', which is after the reference date, ',
        { b: r.asOf },
        '.',
      ],
      why: 'A record is normally verified on or before the day you check it.',
      not: 'Why the dates do not fit. The reference date may be set in the past, or the record may hold a mistake.',
      links: [glossary('Last verified', 'last-verified')],
    }),
    unknown: (r) => ({
      line: r.verificationDate
        ? ['The verification date, ', { b: r.verificationDate }, ', cannot be read as a date.']
        : ['No verification date is recorded.'],
      why: 'Without it, the record does not show when anyone last confirmed it.',
      not: 'That the record is out of date. The last update posted date is shown separately and is not a substitute.',
      links: [glossary('Last verified', 'last-verified')],
    }),
  };
  // One entry for every flag engine.js can raise. tests/explain.test.cjs fails if one is missing.
  const EXPLAIN = {
    OVERALL_STATUS: (r) => ({
      line: r.overallStatus
        ? ['The overall status, ', { b: r.overallStatus }, ', is not one the Lens recognizes.']
        : ['No overall status is recorded.'],
      is: 'One status for the whole study, such as Recruiting or Completed.',
      why: 'Without it, the record does not show what stage the study has reached.',
      not: 'Whether the study is open, finished or stopped.',
      links: [definition('Overall Recruitment Status', 'OverallStatus')],
    }),
    OVERALL_STATUS_UNKNOWN: (r, f) => {
      const last = /Last known status: ([^.]+)\./.exec(f.detail);
      return {
        line: [
          'The overall status is ',
          { b: 'Unknown' },
          last ? '. Last known status: ' + last[1] + '.' : '. No last known status is recorded.',
        ],
        is: 'The registry shows Unknown when a study last listed as open or active has passed its completion date and has not been verified within the past 2 years.',
        why: 'The status no longer tells you what is happening in the study.',
        not: 'Whether the study is open, finished or stopped. The registry treats Unknown studies as closed, but the study team has not confirmed that. Ask them.',
        links: [glossary('Unknown', 'unknown')],
      };
    },
    VERIFICATION_AGE: (r) => ({ is: VERIFIED, ...VERIFICATION[r.verificationAge](r) }),
    LAST_UPDATE: (r) => ({
      line: r.lastUpdatePosted
        ? ['The last update posted date, ', { b: r.lastUpdatePosted }, ', cannot be read as a date.']
        : ['No last update posted date is recorded.'],
      is: 'The most recent date on which changes to the record appeared on ClinicalTrials.gov.',
      why: 'Without it, you cannot tell when the record last changed.',
      not: 'That the record has never been updated.',
      links: [glossary('Last update posted', 'last-update-posted')],
    }),
    SITE_LIST: () => ({
      line: ['No study sites are listed.'],
      is: 'The list of places where the study takes place.',
      why: 'Without it, the record does not show where the study runs.',
      not: 'That there are no sites. The list may only be missing from the record.',
      links: [definition('Facility Information', 'Facility')],
    }),
    SITE_STATUS: (r) => {
      const n = r.locations.filter((x) => !x.known).length;
      return {
        line: [
          n +
            ' of ' +
            sites(r.locations.length) +
            (n === 1 ? ' has' : ' have') +
            ' no usable status of ' +
            (n === 1 ? 'its' : 'their') +
            ' own.',
        ],
        is: 'Each site can have its own recruitment status, separate from the study as a whole.',
        why:
          r.overallStatus === 'RECRUITING'
            ? 'The study is marked Recruiting, so each site’s status helps show where it is open.'
            : 'The record does not show what stage ' +
              (n === 1 ? 'this site has' : 'these sites have') +
              ' reached.',
        not:
          'That ' +
          (n === 1 ? 'the site is' : 'the sites are') +
          ' closed or not taking part.' +
          (CLOSED.has(r.overallStatus)
            ? ' Site status is commonly missing once a study has closed.'
            : ' If you need to know, ask the study team.'),
        links: [definition('Individual Site Status', 'FacilityStatus')],
      };
    },
    LOCATION_COUNTRY: (r) => {
      const n = r.locations.filter((x) => !x.country).length;
      return {
        line: [sites(n) + (n === 1 ? ' has' : ' have') + ' no country recorded.'],
        is: 'Each site row can list a facility, city, region and country.',
        why: 'A site without a country is left out when you filter by country.',
        not: 'That the site does not exist. The entry is only missing from the record.',
        links: [definition('Facility Information', 'Facility')],
      };
    },
    STATUS_CONFLICT: (r) => {
      const n = r.locations.filter((x) => x.recruiting).length;
      return {
        line: [
          sites(n) + (n === 1 ? ' is' : ' are') + ' marked ',
          { b: 'Recruiting' },
          ', but the overall status is ',
          { b: title(r.overallStatus) },
          '.',
        ],
        is: TWO_STATUSES,
        why: 'The registry’s definitions say that when a site is recruiting, the overall status should be Recruiting too.',
        not: 'Which of the two is right. The Lens changes neither.',
        links: [definition('Overall Recruitment Status', 'OverallStatus')],
      };
    },
    NO_RECRUITING_SITE_REPORTED: (r) => ({
      line: [
        'The study is marked ',
        { b: 'Recruiting' },
        r.locations.length === 1
          ? ', but its 1 listed site is not.'
          : ', but none of its ' + r.locations.length + ' listed sites is.',
      ],
      is: TWO_STATUSES,
      why: 'The registry bases the overall status on the status of the sites, so the two should agree.',
      not: 'That the study has stopped taking participants. Ask the study team.',
      links: [definition('Overall Recruitment Status', 'OverallStatus')],
    }),
    RESULTS_AVAILABILITY: () => ({
      line: ['The record does not say whether results are posted.'],
      is: 'A yes or no entry showing whether the registry holds summary results for the study.',
      why: 'Without it, the Lens cannot tell you whether results are posted.',
      not: 'That there are no results. Check the official record.',
      links: [glossary('Study results', 'study-results')],
    }),
    TITLE: () => ({
      line: ['No brief title is recorded.'],
      is: 'A short title for the study, written for the public.',
      why: 'The registry requires one, so the record or file may be incomplete.',
      not: 'That the study has no title. The official title is a separate entry, which the Lens does not check.',
      links: [definition('Brief Title', 'BriefTitle')],
    }),
  };
  // line is a list of text and {b: text} parts. Record values are only ever returned as text.
  const explain = (flag, report) => EXPLAIN[flag.code](report, flag);
  const plain = (line) => line.map((x) => (typeof x === 'string' ? x : x.b)).join('');
  const api = { explain, plain, codes: Object.keys(EXPLAIN) };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LensExplain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
