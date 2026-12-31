/* ClinicalRegistry Lens — deterministic comparison of two versions of one study record.
   Reports differences only. It does not say why a change was made or whether it matters. */
(function (root) {
  'use strict';
  const Lens = typeof module === 'object' && module.exports ? require('./engine.js') : root.Lens;
  const txt = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const array = (x) => (Array.isArray(x) ? x : []);
  // Line breaks and spacing are ignored when two values are compared.
  const norm = (v) =>
    String(v === null || v === undefined ? '' : v)
      .replace(/\s+/g, ' ')
      .trim();
  const words = (v) => {
    const s = txt(v);
    return s
      ? s
          .toLowerCase()
          .replace(/_/g, ' ')
          .replace(/^./, (x) => x.toUpperCase())
      : null;
  };

  function study(raw, which) {
    if (raw && typeof raw === 'object' && raw.schemaVersion && Array.isArray(raw.flags))
      throw Error(
        which +
          ' is an inspection JSON, which holds only selected fields. Use a file from "Save full record".',
      );
    const p = raw?.protocolSection;
    if (!p || typeof p !== 'object' || Array.isArray(p))
      throw Error(which + ' is not a ClinicalTrials.gov v2 study record.');
    const id = txt(p.identificationModule?.nctId);
    if (!id || !/^NCT\d{8}$/.test(id)) throw Error(which + ' has no valid NCT identifier.');
    return { p, id, raw };
  }
  // File names from "Save full record" carry the retrieval time. Anyone can rename a file, so it is never treated as verified.
  function retrievedFromName(name) {
    const m = /^NCT\d{8}-record-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/.exec(String(name || ''));
    if (!m) return null;
    const day = m[1] + '-' + m[2] + '-' + m[3];
    return Lens.dateRange(day) && +m[4] < 24 && +m[5] < 60 && +m[6] < 60
      ? day + 'T' + m[4] + ':' + m[5] + ':' + m[6] + 'Z'
      : null;
  }
  const dated = (s) => {
    const d = txt(s?.date);
    return d ? d + (txt(s.type) ? ' (' + s.type.toLowerCase() + ')' : '') : null;
  };
  const FIELDS = [
    ['STATUS', 'Overall status', 'statusModule.overallStatus', (p) => words(p.statusModule?.overallStatus)],
    [
      'ENROLMENT',
      'Enrolment',
      'designModule.enrollmentInfo',
      (p) => {
        const e = p.designModule?.enrollmentInfo;
        return Number.isFinite(e?.count)
          ? e.count + (txt(e.type) ? ' (' + e.type.toLowerCase() + ')' : '')
          : null;
      },
    ],
    [
      'START',
      'Study start date',
      'statusModule.startDateStruct',
      (p) => dated(p.statusModule?.startDateStruct),
    ],
    [
      'PRIMARY_COMPLETION',
      'Primary completion date',
      'statusModule.primaryCompletionDateStruct',
      (p) => dated(p.statusModule?.primaryCompletionDateStruct),
    ],
    [
      'COMPLETION',
      'Study completion date',
      'statusModule.completionDateStruct',
      (p) => dated(p.statusModule?.completionDateStruct),
    ],
    ['PRIMARY_ENDPOINTS', 'Primary endpoints', 'outcomesModule.primaryOutcomes', 'endpoints'],
    ['SECONDARY_ENDPOINTS', 'Secondary endpoints', 'outcomesModule.secondaryOutcomes', 'endpoints'],
    ['CRITERIA', 'Eligibility criteria', 'eligibilityModule.eligibilityCriteria', 'lines'],
    ['MIN_AGE', 'Minimum age', 'eligibilityModule.minimumAge', (p) => txt(p.eligibilityModule?.minimumAge)],
    ['MAX_AGE', 'Maximum age', 'eligibilityModule.maximumAge', (p) => txt(p.eligibilityModule?.maximumAge)],
    ['SEX', 'Sex', 'eligibilityModule.sex', (p) => words(p.eligibilityModule?.sex)],
    [
      'HEALTHY',
      'Healthy volunteers',
      'eligibilityModule.healthyVolunteers',
      (p) => {
        const h = p.eligibilityModule?.healthyVolunteers;
        return h === true ? 'Accepted' : h === false ? 'Not accepted' : null;
      },
    ],
    ['SITES', 'Study sites', 'contactsLocationsModule.locations', 'sites'],
    [
      'TITLE',
      'Brief title',
      'identificationModule.briefTitle',
      (p) => txt(p.identificationModule?.briefTitle),
    ],
    [
      'SPONSOR',
      'Lead sponsor',
      'sponsorCollaboratorsModule.leadSponsor.name',
      (p) => txt(p.sponsorCollaboratorsModule?.leadSponsor?.name),
    ],
    [
      'PHASE',
      'Phase',
      'designModule.phases',
      (p) => array(p.designModule?.phases).map(words).filter(Boolean).join(', ') || null,
    ],
    [
      'RESULTS',
      'Results availability',
      'hasResults',
      (p, raw) => (raw.hasResults === true ? 'Posted' : raw.hasResults === false ? 'Not posted' : null),
    ],
  ];
  // Pairs entries with the same key, identical ones first, so repeated names are not mistaken for changes.
  function pair(before, after, keyOf, sameOf) {
    const tag = (x) => ({ x, key: keyOf(x), same: sameOf(x) });
    let left = before.map(tag),
      right = after.map(tag);
    const pairs = [];
    for (const id of [(t) => JSON.stringify([t.key, t.same]), (t) => t.key]) {
      const waiting = new Map(),
        used = new Set();
      for (const t of right) {
        const k = id(t);
        if (!waiting.has(k)) waiting.set(k, []);
        waiting.get(k).push(t);
      }
      left = left.filter((t) => {
        const match = waiting.get(id(t))?.shift();
        if (!match) return true;
        pairs.push([t.x, match.x]);
        used.add(match);
        return false;
      });
      right = right.filter((t) => !used.has(t));
    }
    return { pairs, removed: left.map((t) => t.x), added: right.map((t) => t.x) };
  }
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const LISTS = {
    endpoints: {
      read: (p, path) =>
        array(
          path === 'outcomesModule.primaryOutcomes'
            ? p.outcomesModule?.primaryOutcomes
            : p.outcomesModule?.secondaryOutcomes,
        ).filter((x) => x && typeof x === 'object'),
      count: (n) => n + ' listed',
      diff(a, b) {
        const r = pair(
            a,
            b,
            (x) => norm(x.measure).toLowerCase(),
            (x) => norm(x.timeFrame) + '|' + norm(x.description),
          ),
          out = [];
        for (const [x, y] of r.pairs)
          for (const [k, label] of [
            ['timeFrame', 'Time frame'],
            ['description', 'Description'],
          ])
            if (norm(x[k]) !== norm(y[k]))
              out.push({
                kind: 'changed',
                item: txt(y.measure) || 'Unnamed endpoint',
                part: label,
                before: txt(x[k]),
                after: txt(y[k]),
              });
        const whole = (x) =>
          (txt(x.measure) || 'Unnamed endpoint') +
          (txt(x.timeFrame) ? ' (time frame: ' + norm(x.timeFrame) + ')' : '');
        r.removed.forEach((x) =>
          out.push({ kind: 'removed', item: whole(x), part: null, before: whole(x), after: null }),
        );
        r.added.forEach((x) =>
          out.push({ kind: 'added', item: whole(x), part: null, before: null, after: whole(x) }),
        );
        return out;
      },
    },
    lines: {
      read: (p) =>
        String(p.eligibilityModule?.eligibilityCriteria || '')
          .split(/\r?\n/)
          .map(norm)
          .filter(Boolean),
      count: (n) => plural(n, 'line', 'lines'),
      diff(a, b) {
        const r = pair(
          a,
          b,
          (x) => x,
          () => '',
        );
        return [
          ...r.removed.map((x) => ({ kind: 'removed', item: x, part: null, before: x, after: null })),
          ...r.added.map((x) => ({ kind: 'added', item: x, part: null, before: null, after: x })),
        ];
      },
    },
    sites: {
      read: (p) => array(p.contactsLocationsModule?.locations).filter((x) => x && typeof x === 'object'),
      count: (n) => plural(n, 'row', 'rows'),
      diff(a, b) {
        const place = (x) =>
          [x.facility, x.city, x.state, x.country].map(norm).filter(Boolean).join(', ') || 'Unnamed site';
        const r = pair(
            a,
            b,
            (x) => place(x).toLowerCase(),
            (x) => norm(x.status),
          ),
          out = [];
        for (const [x, y] of r.pairs)
          if (norm(x.status) !== norm(y.status))
            out.push({
              kind: 'changed',
              item: place(y),
              part: 'Site status',
              before: words(x.status),
              after: words(y.status),
            });
        r.removed.forEach((x) =>
          out.push({ kind: 'removed', item: place(x), part: null, before: place(x), after: null }),
        );
        r.added.forEach((x) =>
          out.push({ kind: 'added', item: place(x), part: null, before: null, after: place(x) }),
        );
        return out;
      },
    },
  };
  function describe(s, source) {
    const m = s.p.statusModule || {};
    return {
      source: source?.source || 'file',
      fileName: source?.fileName || null,
      retrievedAt: source?.retrievedAt || null,
      lastUpdatePosted: txt(m.lastUpdatePostDateStruct?.date),
      verificationDate: txt(m.statusVerifiedDate),
    };
  }
  /* Sources: {source:'file'|'live'|'synthetic', fileName, retrievedAt}. A live record is the current one, so it is always the later version. */
  function compare(rawFirst, rawSecond, first = {}, second = {}) {
    let a = study(rawFirst, 'The first version'),
      b = study(rawSecond, 'The second version');
    if (a.id !== b.id)
      throw Error(
        'These are two different studies (' +
          a.id +
          ' and ' +
          b.id +
          '). Both versions must have the same NCT number.',
      );
    let va = describe(a, first),
      vb = describe(b, second);
    const day = (v) => {
      const r = Lens.dateRange(v.lastUpdatePosted);
      return r && r.precision === 'day' ? r.start.getTime() : null;
    };
    const da = day(va),
      db = day(vb),
      notes = [];
    let order = 'dated';
    if (vb.source === 'live') {
      order = 'live';
      if (da !== null && db !== null && da > db)
        notes.push(
          'The saved file has a later "last update posted" date than the current registry record. Check that the file is a genuine record.',
        );
    } else if (da === null || db === null || da === db) {
      order = 'unknown';
      notes.push(
        da !== null && da === db
          ? 'Both versions have the same "last update posted" date, so the Lens cannot tell which is older. They are shown in the order you chose them.'
          : 'A usable "last update posted" date is missing, so the Lens cannot tell which version is older. They are shown in the order you chose them.',
      );
    } else if (da > db) {
      [a, b] = [b, a];
      [va, vb] = [vb, va];
    }
    const changes = [],
      unchanged = [];
    for (const [code, label, path, get] of FIELDS) {
      const field = path === 'hasResults' ? path : 'protocolSection.' + path;
      if (typeof get === 'function') {
        const before = get(a.p, a.raw),
          after = get(b.p, b.raw);
        if (norm(before) === norm(after)) unchanged.push({ code, label, field, recorded: before !== null });
        else changes.push({ code, label, field, before, after, details: [] });
        continue;
      }
      const L = LISTS[get],
        x = L.read(a.p, path),
        y = L.read(b.p, path),
        details = L.diff(x, y);
      if (!details.length) unchanged.push({ code, label, field, recorded: x.length > 0 });
      else
        changes.push({
          code,
          label,
          field,
          before: x.length ? L.count(x.length) : null,
          after: y.length ? L.count(y.length) : null,
          details,
        });
    }
    return {
      schemaVersion: Lens.VERSION,
      nctId: b.id,
      title: txt(b.p.identificationModule?.briefTitle),
      order,
      notes,
      earlier: va,
      later: vb,
      changes,
      unchanged,
    };
  }
  function tally(details) {
    const n = (k) => details.filter((d) => d.kind === k).length;
    return [
      ['removed', 'no longer listed'],
      ['added', 'added'],
      ['changed', 'changed'],
    ]
      .filter(([k]) => n(k))
      .map(([k, w]) => n(k) + ' ' + w)
      .join(', ');
  }
  // Every entry a comparison reports, counted as it is listed on screen and in the changes CSV.
  function totals(r) {
    const n = { added: 0, removed: 0, changed: 0 };
    for (const c of r.changes) {
      if (!c.details.length) n.changed++;
      for (const d of c.details) n[d.kind]++;
    }
    return n;
  }
  const summary = (r) => {
    const n = totals(r);
    return [
      ['added', 'added'],
      ['removed', 'no longer listed'],
      ['changed', 'changed'],
    ]
      .filter(([k]) => n[k])
      .map(([k, w]) => n[k] + ' ' + w)
      .join(', ');
  };
  function csvAll(results, missing = []) {
    const hdr = [
      'nct_id',
      'field',
      'registry_field',
      'change',
      'item',
      'part',
      'earlier',
      'later',
      'earlier_last_update_posted',
      'later_last_update_posted',
      'earlier_source',
      'later_source',
      'earlier_retrieved_at',
      'later_retrieved_at',
      'version_order',
      'rule_version',
    ];
    const rows = [];
    for (const r of results) {
      const end = [
        r.earlier.lastUpdatePosted,
        r.later.lastUpdatePosted,
        r.earlier.source,
        r.later.source,
        r.earlier.retrievedAt,
        r.later.retrievedAt,
        r.order,
        r.schemaVersion,
      ];
      for (const c of r.changes) {
        if (!c.details.length)
          rows.push([r.nctId, c.label, c.field, 'changed', '', '', c.before, c.after, ...end]);
        for (const d of c.details)
          rows.push([r.nctId, c.label, c.field, d.kind, d.item, d.part, d.before, d.after, ...end]);
      }
      for (const u of r.unchanged)
        rows.push([
          r.nctId,
          u.label,
          u.field,
          u.recorded ? 'unchanged' : 'not recorded in either',
          '',
          '',
          '',
          '',
          ...end,
        ]);
    }
    for (const id of missing)
      rows.push([
        id,
        'Whole record',
        '',
        'not returned by the registry',
        ...Array(11).fill(''),
        Lens.VERSION,
      ]);
    return [hdr, ...rows].map((row) => row.map(Lens.safeCsv).join(',')).join('\r\n');
  }
  const csv = (r) => csvAll([r]);
  const api = { compare, csv, csvAll, tally, totals, summary, retrievedFromName };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LensCompare = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
