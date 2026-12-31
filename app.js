'use strict';
const $ = (id) => document.getElementById(id);
const today = () => new Date().toISOString().slice(0, 10);
// The 12-month rule is measured against this date. It defaults to today, and is
// settable so the same record can be re-inspected against a fixed date and give
// the same result - which is what 'deterministic' has to mean to be checkable.
// chosen is the date the person picked, or null for today. The field always shows the date the report uses.
let chosen = null;
const asOf = () => chosen || today();
const msg = (s, error = false) => {
  $('message').textContent = s;
  $('message').classList.toggle('error', error);
};
const show = (v) => (v === null || v === undefined || v === '' ? 'Not recorded' : String(v));
const status = (v) =>
  v
    ? String(v)
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/^./, (x) => x.toUpperCase())
    : 'Not recorded';
const el = (tag, text, cls) => {
  const x = document.createElement(tag);
  if (text !== undefined) x.textContent = text;
  if (cls) x.className = cls;
  return x;
};
const DEMO = {
  protocolSection: {
    identificationModule: {
      nctId: 'NCT00000000',
      briefTitle: 'Synthetic study: a demonstration of registry evidence gaps',
    },
    statusModule: {
      overallStatus: 'UNKNOWN',
      lastKnownStatus: 'RECRUITING',
      statusVerifiedDate: '2023-02',
      lastUpdatePostDateStruct: { date: '2023-02-10' },
    },
    designModule: { studyType: 'INTERVENTIONAL', phases: ['PHASE2'] },
    sponsorCollaboratorsModule: { leadSponsor: { name: 'Fictional research organization' } },
    contactsLocationsModule: {
      locations: [
        {
          facility: 'Example Research Centre A',
          city: 'Toronto',
          state: 'Ontario',
          country: 'Canada',
          status: 'RECRUITING',
        },
        {
          facility: 'Example Research Centre B',
          city: 'Ottawa',
          state: 'Ontario',
          status: 'ACTIVE_NOT_RECRUITING',
        },
        {
          facility: 'Example Research Centre C',
          city: 'Boston',
          state: 'Massachusetts',
          country: 'United States',
          status: 'COMPLETED',
        },
      ],
    },
  },
  hasResults: false,
};
// record is what the report was made from, so it can be checked again against another date.
// fullRecord is the registry record behind a live report, kept unchanged so it can be saved.
let report = null,
  record = null,
  fullRecord = null,
  active = 0;
function clear() {
  report = null;
  record = null;
  fullRecord = null;
  explained.clear();
  $('asOf').value = asOf();
  $('report').hidden = true;
  $('saveNote').hidden = true;
  ['saveRecord', 'exportCSV', 'exportJSON', 'print'].forEach((id) => ($(id).disabled = true));
}
function render(rep, raw) {
  if (rep.nctId !== report?.nctId) explained.clear();
  report = rep;
  record = raw;
  $('asOf').value = rep.asOf;
  $('report').hidden = false;
  $('sourceLabel').textContent =
    rep.mode === 'synthetic'
      ? 'SYNTHETIC EXAMPLE · NO REAL STUDY'
      : rep.mode === 'live'
        ? 'LIVE REGISTRY RESPONSE'
        : 'USER-IMPORTED RECORD · UNVERIFIED';
  $('title').textContent = show(rep.title);
  $('identity').textContent = [rep.nctId, rep.sponsor, rep.studyType, rep.phases.map(status).join(', ')]
    .filter(Boolean)
    .join(' · ');
  $('sourceLink').hidden = !rep.sourceUrl;
  if (rep.sourceUrl) $('sourceLink').href = rep.sourceUrl;
  else $('sourceLink').removeAttribute('href');
  $('metrics').replaceChildren();
  const rows = [
    ['Overall recruitment', status(rep.overallStatus), 'Registry-reported status'],
    ['Verification date', show(rep.verificationDate), 'Responsible party’s verification'],
    ['Last update posted', show(rep.lastUpdatePosted), 'Registry posting date'],
    [
      'Results availability',
      rep.hasResults === true ? 'Posted' : rep.hasResults === false ? 'Not posted' : 'Unknown',
      'Not a measure of effectiveness',
    ],
  ];
  for (const [l, v, n] of rows) {
    const c = el('div', undefined, 'metric');
    c.append(el('div', l, 'label'), el('strong', v), el('small', n));
    $('metrics').append(c);
  }
  renderFlags();
  $('country').replaceChildren(new Option('All reported countries', 'all'));
  const countries = [...new Set(rep.locations.map((x) => x.country).filter(Boolean))].sort();
  countries.forEach((c) => $('country').add(new Option(c, c)));
  renderSites();
  renderProvenance();
  ['exportCSV', 'exportJSON', 'print'].forEach((id) => ($(id).disabled = false));
}
function renderProvenance() {
  const rep = report;
  $('provenance').replaceChildren();
  for (const [k, v] of [
    [
      'Data source',
      rep.mode === 'synthetic' ? 'Synthetic fixture (not ClinicalTrials.gov data)' : rep.source,
    ],
    ['Official record', rep.sourceUrl],
    ['API endpoint', rep.apiUrl],
    ['Retrieved at (UTC)', rep.retrievedAt],
    ['Registry processing timestamp', rep.dataTimestamp],
    ['Reference date (UTC)', rep.asOf],
    ['Rules and schema', rep.schemaVersion],
    ['Transformations', rep.transformation],
  ]) {
    $('provenance').append(el('dt', k), el('dd', show(v)));
  }
}
// Flags whose explanation is open. They stay open when the reference date changes.
const explained = new Set();
function renderFlags() {
  const flags = report.flags,
    setters = [],
    all = $('explainAll');
  const label = () => {
    all.textContent = flags.every((f) => explained.has(f.code))
      ? 'Hide all explanations'
      : 'Explain every flag';
  };
  all.hidden = !flags.length;
  if (!flags.length) {
    $('flags').replaceChildren(
      el(
        'p',
        'No flags from the implemented checks. This is not a validation of the study or its completeness.',
        'muted',
      ),
    );
    return;
  }
  $('flags').replaceChildren(
    ...flags.map((f, i) => {
      const x = LensExplain.explain(f, report),
        row = el('div', undefined, 'flag'),
        body = el('div'),
        line = el('p'),
        toggle = el('button', undefined, 'linklike'),
        panel = el('div', undefined, 'explain'),
        parts = el('div', undefined, 'parts'),
        more = el('p', undefined, 'more');
      line.append(
        ...x.line.map((t) =>
          typeof t === 'string' ? t : el('b', t.b, Lens.dateRange(t.b) ? 'date' : undefined),
        ),
      );
      line.id = 'flag-' + i;
      panel.id = 'explain-' + i;
      for (const [head, text] of [
        ['What it is', x.is],
        ['Why it is flagged', x.why],
        ['What it does not tell you', x.not],
      ]) {
        const part = el('div');
        part.append(el('b', head), el('div', text));
        parts.append(part);
      }
      for (const l of x.links) {
        const a = el('a', l.label);
        a.href = l.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        more.append(a);
      }
      panel.append(parts, more);
      toggle.type = 'button';
      toggle.setAttribute('aria-controls', panel.id);
      toggle.setAttribute('aria-describedby', line.id);
      const open = (on) => {
        if (on) explained.add(f.code);
        else explained.delete(f.code);
        panel.hidden = !on;
        toggle.setAttribute('aria-expanded', String(on));
        toggle.textContent = on ? 'Hide explanation' : 'What this means';
      };
      toggle.onclick = () => {
        open(panel.hidden);
        label();
      };
      setters.push(open);
      open(explained.has(f.code));
      body.append(line, toggle, panel, el('small', 'Registry field: ' + f.field, 'fieldpath'));
      row.append(el('span', f.state, f.state === 'review needed' ? 'badge review' : 'badge missing'), body);
      return row;
    }),
  );
  all.onclick = () => {
    const on = !flags.every((f) => explained.has(f.code));
    setters.forEach((open) => open(on));
    label();
  };
  label();
}
// A new reference date is applied to the report on screen at once, so the date shown is always the date used.
function useDate() {
  const v = $('asOf').value;
  if (v && !Lens.dateRange(v)) return; // a year still being typed
  chosen = v && v !== today() ? v : null;
  if (!report || report.asOf === asOf()) return;
  report = Lens.inspect(record, {
    asOf: asOf(),
    retrievedAt: report.retrievedAt,
    dataTimestamp: report.dataTimestamp,
    mode: report.mode,
    expectedId: report.nctId,
  });
  renderFlags();
  renderProvenance();
  msg('Reference date is now ' + report.asOf + '. The flags are up to date.');
}
$('asOf').onchange = useDate;
$('asOf').onblur = () => {
  if (Lens.dateRange($('asOf').value)) return;
  $('asOf').value = '';
  useDate();
  $('asOf').value = report ? report.asOf : asOf();
};
function renderSites() {
  if (!report) return;
  const { rows, total, recruiting, missing } = Lens.summarizeSites(report, $('country').value);
  $('siteCounts').textContent =
    total +
    ' listed row(s) · ' +
    recruiting +
    ' explicitly Recruiting · ' +
    missing +
    ' missing/unknown/unrecognized status. All countries: ' +
    report.locations.length +
    ' rows.';
  $('sites').replaceChildren();
  if (!rows.length) {
    const tr = el('tr'),
      td = el('td', 'No site rows in this view.');
    td.colSpan = 4;
    tr.append(td);
    $('sites').append(tr);
  } else
    for (const x of rows) {
      const tr = el('tr'),
        cell = (label, text) => {
          const c = el('td', text);
          c.dataset.label = label;
          return c;
        };
      tr.append(
        el('td', show(x.facility)),
        cell('City / region', [x.city, x.region].filter(Boolean).join(', ') || 'Not recorded'),
        cell('Country', show(x.country)),
        cell('Status', status(x.status)),
      );
      $('sites').append(tr);
    }
}
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = el('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function getJSON(endpoint, wait = 20000) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), wait);
  let refused = null;
  try {
    const res = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      refused = res.status;
      throw Error();
    }
    return await res.json();
  } catch (e) {
    throw Error(
      Lens.requestProblem(
        refused ||
          (e.name === 'AbortError' ? 'timeout' : e instanceof SyntaxError ? 'unreadable' : 'offline'),
      ),
    );
  } finally {
    clearTimeout(timer);
  }
}
$('lookup').onsubmit = async (e) => {
  e.preventDefault();
  const req = ++active;
  clear();
  let id;
  try {
    id = Lens.idFrom($('nct').value);
  } catch (e) {
    msg(e.message, true);
    return;
  }
  $('fetch').disabled = true;
  msg('Retrieving the public record…');
  try {
    const raw = await getJSON('https://clinicaltrials.gov/api/v2/studies/' + id);
    if (req !== active) return;
    const retrievedAt = new Date().toISOString();
    let dataTimestamp = null;
    try {
      const ver = await getJSON('https://clinicaltrials.gov/api/v2/version');
      dataTimestamp = typeof ver.dataTimestamp === 'string' ? ver.dataTimestamp : null;
    } catch {}
    if (req !== active) return;
    const rep = Lens.inspect(raw, { asOf: asOf(), retrievedAt, dataTimestamp, mode: 'live', expectedId: id });
    render(rep, raw);
    fullRecord = raw;
    $('saveRecord').disabled = false;
    $('saveNote').hidden = false;
    msg(
      dataTimestamp
        ? 'Record retrieved. Review any flags below.'
        : 'Record retrieved; registry processing timestamp unavailable.',
    );
  } catch (e) {
    if (req === active) {
      clear();
      msg(e.message + ' You can also import a saved JSON record.', true);
    }
  } finally {
    if (req === active) $('fetch').disabled = false;
  }
};
$('demo').onclick = () => {
  ++active;
  $('fetch').disabled = false;
  clear();
  render(Lens.inspect(DEMO, { asOf: asOf(), mode: 'synthetic' }), DEMO);
  msg('Synthetic example loaded. No actual trial data.');
};
$('upload').onchange = async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const req = ++active;
  $('fetch').disabled = false;
  clear();
  try {
    if (f.size > 10 * 1024 * 1024) throw Error('Please use a JSON file smaller than 10 MB.');
    const raw = JSON.parse(await f.text());
    if (req !== active) return;
    const rep = Lens.inspect(raw, { asOf: asOf(), mode: 'imported' });
    render(rep, raw);
    msg('Record imported locally. Original retrieval and processing dates not verified.');
  } catch (e) {
    if (req === active) msg('Import rejected: ' + e.message, true);
  } finally {
    $('upload').value = '';
  }
};
$('asOf').value = today();
// The three screens. Each keeps its results while another is open.
const MODES = { inspect: '', set: '#set', compare: '#compare' };
function setMode(mode) {
  for (const name of Object.keys(MODES)) {
    const on = name === mode,
      b = $('mode-' + name);
    $(name + 'View').hidden = !on;
    b.classList.toggle('outline', !on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
}
function openMode(mode) {
  history.replaceState(null, '', MODES[mode] || location.pathname + location.search);
  setMode(mode);
}
// The skip link also changes the address, and must not change the screen.
const modeFromAddress = () =>
  location.hash === '#main' ||
  setMode(Object.keys(MODES).find((m) => MODES[m] && MODES[m] === location.hash) || 'inspect');
for (const name of Object.keys(MODES)) $('mode-' + name).onclick = () => openMode(name);
window.addEventListener('hashchange', modeFromAddress);
modeFromAddress();
$('country').onchange = renderSites;
$('saveRecord').onclick = () => {
  if (report && fullRecord)
    download(
      Lens.recordFileName(report.nctId, report.retrievedAt),
      JSON.stringify(fullRecord, null, 2),
      'application/json',
    );
};
$('exportJSON').onclick = () => {
  if (report) download(report.nctId + '-lens.json', JSON.stringify(report, null, 2), 'application/json');
};
$('exportCSV').onclick = () => {
  if (report) download(report.nctId + '-sites.csv', Lens.csv(report), 'text/csv;charset=utf-8');
};
$('print').onclick = () => window.print();
