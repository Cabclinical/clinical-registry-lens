/* ClinicalRegistry Lens — deterministic checks for a set of up to 20 studies.
   Uses the same rules as a single inspection (engine.js) and a single comparison (compare.js). */
(function (root) {
  'use strict';
  const node = typeof module === 'object' && module.exports;
  const Lens = node ? require('./engine.js') : root.Lens,
    LensCompare = node ? require('./compare.js') : root.LensCompare;
  const LIMIT = 20,
    SET_TYPE = 'clinicalregistry-lens-set';

  // Reads NCT numbers and study links from pasted text, in the order given.
  function parseIds(text) {
    const ids = [],
      invalid = [];
    let repeated = 0;
    for (const part of String(text || '')
      .split(/[\s,;]+/)
      .filter(Boolean)) {
      let id;
      try {
        id = Lens.idFrom(part);
      } catch {
        invalid.push(part);
        continue;
      }
      if (ids.includes(id)) repeated++;
      else ids.push(id);
    }
    return { ids: ids.slice(0, LIMIT), over: ids.slice(LIMIT), invalid, repeated };
  }
  const requestPath = (ids) => '/api/v2/studies?filter.ids=' + ids.join(',') + '&pageSize=' + LIMIT;
  const idOf = (raw) => raw?.protocolSection?.identificationModule?.nctId;

  // One report per study asked for, in the order asked. A study the registry did not return is listed, not dropped.
  function inspectAll(ids, records, options) {
    const byId = new Map(records.map((r) => [idOf(r), r])),
      studies = [],
      missing = [],
      failed = [];
    for (const id of ids) {
      if (!byId.has(id)) {
        missing.push(id);
        continue;
      }
      try {
        studies.push(Lens.inspect(byId.get(id), { ...options, expectedId: id }));
      } catch (e) {
        failed.push({ nctId: id, reason: e.message });
      }
    }
    return {
      schemaVersion: Lens.VERSION,
      asOf: options.asOf,
      retrievedAt: options.retrievedAt || null,
      dataTimestamp: options.dataTimestamp || null,
      studies,
      missing,
      failed,
    };
  }
  // A set file keeps every record as retrieved, so the whole set can be checked again later.
  function makeSet(records, { retrievedAt, dataTimestamp = null }) {
    return {
      type: SET_TYPE,
      setVersion: 1,
      lensVersion: Lens.VERSION,
      source: 'ClinicalTrials.gov (US National Library of Medicine)',
      retrievedAt,
      dataTimestamp,
      records,
    };
  }
  function readSet(raw) {
    if (!raw || raw.type !== SET_TYPE || !Array.isArray(raw.records))
      throw Error('This is not a Lens set file.');
    if (raw.setVersion !== 1) throw Error('This set file was made by a newer version of the Lens.');
    if (!raw.records.length) throw Error('This set file has no studies in it.');
    if (raw.records.length > LIMIT) throw Error('A set file can hold up to ' + LIMIT + ' studies.');
    const ids = raw.records.map(idOf);
    if (ids.some((x) => !/^NCT\d{8}$/.test(x || '')))
      throw Error('A record in this set file has no valid NCT identifier.');
    if (new Set(ids).size !== ids.length) throw Error('This set file lists the same study more than once.');
    return {
      ids,
      records: raw.records,
      retrievedAt: typeof raw.retrievedAt === 'string' ? raw.retrievedAt : null,
    };
  }
  // Compares each earlier record with the current one. Sources follow compare.js.
  function compareAll(
    earlier,
    current,
    { earlierSource = { source: 'set' }, laterSource = { source: 'live' } } = {},
  ) {
    const now = new Map(current.map((r) => [idOf(r), r])),
      changed = [],
      unchanged = [],
      missing = [],
      failed = [];
    for (const raw of earlier) {
      const id = idOf(raw);
      if (!now.has(id)) {
        missing.push(id);
        continue;
      }
      try {
        const r = LensCompare.compare(raw, now.get(id), earlierSource, laterSource);
        (r.changes.length ? changed : unchanged).push(r);
      } catch (e) {
        failed.push({ nctId: id, reason: e.message });
      }
    }
    return { schemaVersion: Lens.VERSION, changed, unchanged, missing, failed };
  }
  // Short wording for the summary table. The full text is in each study's own inspection.
  const SHORT = {
    OVERALL_STATUS_UNKNOWN: () => 'Status is Unknown',
    VERIFICATION_AGE: (s) =>
      s.verificationAge === 'older' ? 'Verification over 12 months old' : 'Verification date unclear',
    SITE_STATUS: (s) => Lens.summarizeSites(s).missing + ' site row(s) without a usable status',
    STATUS_CONFLICT: () => 'A site is marked Recruiting but the study is not',
    NO_RECRUITING_SITE_REPORTED: () => 'No listed site is marked Recruiting',
  };
  function review(study) {
    return study.flags
      .filter((f) => f.state === 'review needed')
      .map((f) => (SHORT[f.code] || (() => f.detail))(study));
  }
  const setFileName = (retrievedAt) =>
    'lens-set-' +
    String(retrievedAt)
      .replace(/\.\d+Z$/, 'Z')
      .replace(/[-:]/g, '') +
    '.json';
  function csv(result) {
    const hdr = [
      'nct_id',
      'title',
      'sponsor',
      'overall_status',
      'record_verification_date',
      'last_update_posted',
      'has_results',
      'site_rows',
      'recruiting_site_rows',
      'flags_review_needed',
      'flags_not_recorded',
      'flag_codes',
      'source_url',
      'retrieved_at',
      'registry_data_timestamp',
      'reference_date',
      'rule_version',
    ];
    const rows = result.studies.map((s) => {
      const sites = Lens.summarizeSites(s),
        n = (state) => s.flags.filter((f) => f.state === state).length;
      return [
        s.nctId,
        s.title,
        s.sponsor,
        s.overallStatus,
        s.verificationDate,
        s.lastUpdatePosted,
        s.hasResults,
        sites.total,
        sites.recruiting,
        n('review needed'),
        n('not recorded'),
        s.flags.map((f) => f.code).join(' '),
        s.sourceUrl,
        s.retrievedAt,
        s.dataTimestamp,
        s.asOf,
        s.schemaVersion,
      ];
    });
    for (const id of result.missing)
      rows.push([
        id,
        'Not returned by the registry',
        ...Array(10).fill(''),
        '',
        result.retrievedAt,
        result.dataTimestamp,
        result.asOf,
        result.schemaVersion,
      ]);
    return [hdr, ...rows].map((r) => r.map(Lens.safeCsv).join(',')).join('\r\n');
  }
  const api = {
    LIMIT,
    parseIds,
    requestPath,
    inspectAll,
    makeSet,
    readSet,
    compareAll,
    review,
    setFileName,
    csv,
  };
  if (node) module.exports = api;
  else root.LensBatch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
