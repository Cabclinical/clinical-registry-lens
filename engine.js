/* ClinicalRegistry Lens v0.6.0 — deterministic public-record inspection. */
(function (root) {
  'use strict';
  const VERSION = '0.6.0',
    BASE = 'https://clinicaltrials.gov',
    idRx = /^NCT\d{8}$/;
  const VALID_STATUS = new Set([
    'RECRUITING',
    'NOT_YET_RECRUITING',
    'ACTIVE_NOT_RECRUITING',
    'ENROLLING_BY_INVITATION',
    'COMPLETED',
    'SUSPENDED',
    'TERMINATED',
    'WITHDRAWN',
    'UNKNOWN',
    'AVAILABLE',
    'NO_LONGER_AVAILABLE',
    'TEMPORARILY_NOT_AVAILABLE',
    'APPROVED_FOR_MARKETING',
    'WITHHELD',
  ]);
  const txt = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const array = (x) => (Array.isArray(x) ? x : []);
  function idFrom(value) {
    const s = String(value || '').trim();
    if (idRx.test(s.toUpperCase())) return s.toUpperCase();
    try {
      const u = new URL(s);
      if (
        u.protocol !== 'https:' ||
        !['clinicaltrials.gov', 'www.clinicaltrials.gov'].includes(u.hostname) ||
        u.username ||
        u.password ||
        u.port
      )
        throw Error();
      const m = u.pathname.match(/^\/study\/(NCT\d{8})\/?$/i);
      if (m) return m[1].toUpperCase();
    } catch {}
    throw Error('Enter an NCT identifier or an HTTPS ClinicalTrials.gov study URL.');
  }
  function dateRange(x) {
    const s = txt(x);
    if (!s || !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(s)) return null;
    let [y, m, d] = s.split('-').map(Number);
    if (y < 1900 || y > 2200 || (m !== undefined && (m < 1 || m > 12))) return null;
    let start = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    if (d !== undefined && (d < 1 || start.getUTCDate() !== d || start.getUTCMonth() !== m - 1)) return null;
    let end = d ? start : m ? new Date(Date.UTC(y, m, 0)) : new Date(Date.UTC(y, 11, 31));
    return { start, end, precision: d ? 'day' : m ? 'month' : 'year', text: s };
  }
  function cutoff12(asOf) {
    const d = new Date(asOf + 'T00:00:00Z');
    const m = d.getUTCMonth();
    d.setUTCFullYear(d.getUTCFullYear() - 1);
    if (d.getUTCMonth() !== m) d.setUTCDate(0);
    return d;
  }
  function ageFlag(v, asOf) {
    const r = dateRange(v),
      a = dateRange(asOf);
    if (!r || !a || a.precision !== 'day') return 'unknown';
    if (r.start > a.start) return 'future';
    const threshold = cutoff12(asOf);
    if (r.end < threshold) return 'older';
    if (r.start < threshold) return 'uncertain';
    return 'recent';
  }
  function inspect(
    raw,
    { asOf, retrievedAt = null, dataTimestamp = null, mode = 'imported', expectedId = null } = {},
  ) {
    const p = raw?.protocolSection;
    if (!p || typeof p !== 'object' || Array.isArray(p))
      throw Error('Not a ClinicalTrials.gov v2 study record.');
    const i = p.identificationModule || {},
      s = p.statusModule || {},
      d = p.designModule || {},
      sc = p.sponsorCollaboratorsModule || {},
      m = p.contactsLocationsModule || {};
    const id = txt(i.nctId);
    if (!id || !idRx.test(id) || (expectedId && id !== expectedId))
      throw Error('Missing or mismatched NCT identifier.');
    if (!dateRange(asOf) || dateRange(asOf).precision !== 'day')
      throw Error('Reference date must be YYYY-MM-DD.');
    const status = txt(s.overallStatus),
      valid = VALID_STATUS.has(status);
    const locations = array(m.locations).map((v, index) => {
      v = v && typeof v === 'object' ? v : {};
      let status = txt(v.status),
        country = txt(v.country);
      return {
        row: index + 1,
        facility: txt(v.facility),
        city: txt(v.city),
        region: txt(v.state),
        country,
        status,
        known: VALID_STATUS.has(status) && status !== 'UNKNOWN',
        recruiting: status === 'RECRUITING',
      };
    });
    const flags = [];
    const flag = (code, state, detail, field) => flags.push({ code, state, detail, field });
    const verification = txt(s.statusVerifiedDate),
      posted = txt(s.lastUpdatePostDateStruct?.date);
    const age = ageFlag(verification, asOf);
    if (!valid)
      flag(
        'OVERALL_STATUS',
        'not recorded',
        'Overall recruitment status is missing or unrecognized.',
        'protocolSection.statusModule.overallStatus',
      );
    if (status === 'UNKNOWN') {
      const last = txt(s.lastKnownStatus);
      flag(
        'OVERALL_STATUS_UNKNOWN',
        'review needed',
        'The registry lists the overall status as Unknown. ClinicalTrials.gov shows this when a study last listed as recruiting, not yet recruiting, or active but not recruiting has passed its completion date and has not been verified within the past 2 years. ' +
          (last
            ? 'Last known status: ' + last.toLowerCase().replace(/_/g, ' ') + '. '
            : 'No last known status is recorded. ') +
          'This does not establish whether the study is open or closed.',
        'protocolSection.statusModule.overallStatus / protocolSection.statusModule.lastKnownStatus',
      );
    }
    if (age === 'older')
      flag(
        'VERIFICATION_AGE',
        'review needed',
        'Record verification is more than 12 calendar months old. This is a Lens review flag, not a finding that recruitment is closed.',
        'protocolSection.statusModule.statusVerifiedDate',
      );
    else if (age === 'uncertain' || age === 'future')
      flag(
        'VERIFICATION_AGE',
        'review needed',
        'Verification date precision or chronology prevents a clear 12-month assessment.',
        'protocolSection.statusModule.statusVerifiedDate',
      );
    else if (age === 'unknown')
      flag(
        'VERIFICATION_AGE',
        'not recorded',
        'No usable record verification date. Last update posted is not a substitute.',
        'protocolSection.statusModule.statusVerifiedDate',
      );
    if (!dateRange(posted))
      flag(
        'LAST_UPDATE',
        'not recorded',
        'No usable last update posted date.',
        'protocolSection.statusModule.lastUpdatePostDateStruct.date',
      );
    if (!locations.length)
      flag(
        'SITE_LIST',
        'not recorded',
        'No site rows are reported in this record. That does not establish that no sites exist.',
        'protocolSection.contactsLocationsModule.locations',
      );
    const missing = locations.filter((x) => !x.known).length;
    const CLOSED = new Set(['TERMINATED', 'COMPLETED', 'WITHDRAWN', 'SUSPENDED']);
    if (missing)
      flag(
        'SITE_STATUS',
        status === 'RECRUITING' ? 'review needed' : 'not recorded',
        missing +
          ' site row(s) have missing, unknown or unrecognized individual status. If you need current participation information, confirm directly with the study team.' +
          (CLOSED.has(status)
            ? ' The overall status is ' +
              status.toLowerCase().replace(/_/g, ' ') +
              ', and individual site status is commonly absent once a study has closed.'
            : ''),
        'protocolSection.contactsLocationsModule.locations[].status',
      );
    if (locations.some((x) => !x.country))
      flag(
        'LOCATION_COUNTRY',
        'not recorded',
        'One or more locations have no reported country.',
        'protocolSection.contactsLocationsModule.locations[].country',
      );
    if (valid && status !== 'RECRUITING' && locations.some((x) => x.recruiting))
      flag(
        'STATUS_CONFLICT',
        'review needed',
        'A site is marked Recruiting while the overall status is different. Review the registry record; no status is overridden.',
        'protocolSection.contactsLocationsModule.locations[].status / protocolSection.statusModule.overallStatus',
      );
    if (status === 'RECRUITING' && locations.length && !locations.some((x) => x.recruiting))
      flag(
        'NO_RECRUITING_SITE_REPORTED',
        'review needed',
        'The study is marked Recruiting but no listed individual site is marked Recruiting. Ask the study team; this does not establish that recruitment is unavailable.',
        'protocolSection.contactsLocationsModule.locations[].status',
      );
    let results = typeof raw.hasResults === 'boolean' ? raw.hasResults : null;
    if (results === null)
      flag(
        'RESULTS_AVAILABILITY',
        'not recorded',
        'The registry hasResults indicator was missing or invalid.',
        'hasResults',
      );
    if (!txt(i.briefTitle))
      flag(
        'TITLE',
        'not recorded',
        'Brief title is missing.',
        'protocolSection.identificationModule.briefTitle',
      );
    return {
      schemaVersion: VERSION,
      mode,
      asOf,
      retrievedAt,
      dataTimestamp,
      source:
        mode === 'synthetic'
          ? 'Synthetic fixture (not registry data)'
          : 'ClinicalTrials.gov (US National Library of Medicine)',
      sourceUrl: mode === 'synthetic' ? null : BASE + '/study/' + id,
      apiUrl: mode === 'synthetic' ? null : BASE + '/api/v2/studies/' + id,
      nctId: id,
      title: txt(i.briefTitle),
      sponsor: txt(sc.leadSponsor?.name),
      studyType: txt(d.studyType),
      phases: array(d.phases).filter((x) => typeof x === 'string'),
      overallStatus: status,
      verificationDate: verification,
      lastUpdatePosted: posted,
      verificationAge: age,
      hasResults: results,
      locations,
      flags,
      transformation:
        'Selected fields extracted without changing source status; calculated date review flags; site rows counted without deduplication; no patient, contact or granular health information included.',
    };
  }
  function summarizeSites(rep, country = 'all') {
    const rows = country === 'all' ? rep.locations : rep.locations.filter((x) => x.country === country);
    return {
      rows,
      total: rows.length,
      recruiting: rows.filter((x) => x.recruiting).length,
      missing: rows.filter((x) => !x.known).length,
    };
  }
  function safeCsv(v) {
    let s = v === null || v === undefined ? '' : String(v);
    if (/^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function csv(rep) {
    const hdr = [
      'nct_id',
      'source',
      'source_url',
      'retrieved_at',
      'registry_data_timestamp',
      'reference_date',
      'rule_version',
      'mode',
      'overall_status',
      'record_verification_date',
      'last_update_posted',
      'has_results',
      'location_row',
      'country',
      'region',
      'city',
      'facility',
      'site_status',
    ];
    const common = [
      rep.nctId,
      rep.source,
      rep.sourceUrl,
      rep.retrievedAt,
      rep.dataTimestamp,
      rep.asOf,
      VERSION,
      rep.mode,
      rep.overallStatus,
      rep.verificationDate,
      rep.lastUpdatePosted,
      rep.hasResults,
    ];
    return [
      hdr,
      ...(rep.locations.length
        ? rep.locations.map((x) => [...common, x.row, x.country, x.region, x.city, x.facility, x.status])
        : [[...common, '', '', '', '', '', '']]),
    ]
      .map((row) => row.map(safeCsv).join(','))
      .join('\r\n');
  }
  function recordFileName(nctId, retrievedAt) {
    return (
      nctId +
      '-record-' +
      String(retrievedAt)
        .replace(/\.\d+Z$/, 'Z')
        .replace(/[-:]/g, '') +
      '.json'
    );
  }
  // Plain wording for a request the registry did not answer: an HTTP status, 'timeout', 'offline' or 'unreadable'. Shared by the web page and the MCP server.
  function requestProblem(x) {
    if (x === 429)
      return 'ClinicalTrials.gov is limiting requests at the moment (HTTP 429). Wait a minute, then try again.';
    if (x === 404)
      return 'ClinicalTrials.gov has no public record for this number (HTTP 404). Check the number.';
    if (x >= 500) return 'ClinicalTrials.gov has a problem at its end (HTTP ' + x + '). Try again later.';
    if (x === 'timeout') return 'ClinicalTrials.gov did not answer in time. Try again.';
    if (x === 'unreadable')
      return 'ClinicalTrials.gov sent an answer the Lens does not recognize. Try again later.';
    if (x === 'offline')
      return 'Could not reach ClinicalTrials.gov. Check your internet connection. If it is working, the registry may be busy or blocked on your network. Wait a minute, then try again.';
    return 'ClinicalTrials.gov did not accept the request (HTTP ' + x + ').';
  }
  const api = {
    VERSION,
    idFrom,
    dateRange,
    ageFlag,
    inspect,
    summarizeSites,
    csv,
    safeCsv,
    recordFileName,
    requestProblem,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lens = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
