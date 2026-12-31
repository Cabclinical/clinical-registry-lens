'use strict';
// Screen for comparing two versions. Uses the helpers in app.js; the rules are in compare.js.
(() => {
  let first = null,
    second = null,
    result = null,
    liveRecord = null,
    run = 0;
  const say = (s, error = false) => {
    $('cMessage').textContent = s;
    $('cMessage').classList.toggle('error', error);
  };
  const secondIsLive = () => $('cLive').checked;

  function clearResult() {
    ++run;
    result = null;
    liveRecord = null;
    $('cReport').hidden = true;
    $('cSubmit').disabled = false;
  }
  async function readFile(input, label) {
    const f = input.files?.[0];
    if (!f) return undefined;
    try {
      if (f.size > 10 * 1024 * 1024) throw Error('Please use a JSON file smaller than 10 MB.');
      let raw;
      try {
        raw = JSON.parse(await f.text());
      } catch {
        throw Error('This is not a JSON file.');
      }
      // Comparing a file with itself runs every check on it before it is accepted.
      const self = LensCompare.compare(raw, raw);
      $(label).textContent =
        f.name + ' · ' + self.nctId + ' · last update posted ' + show(self.later.lastUpdatePosted);
      say('');
      return {
        raw,
        source: { source: 'file', fileName: f.name, retrievedAt: LensCompare.retrievedFromName(f.name) },
      };
    } catch (e) {
      $(label).textContent = 'No file chosen';
      say('Import rejected: ' + e.message.replace('The first version', 'This file'), true);
      return null;
    } finally {
      input.value = '';
    }
  }
  $('cFirst').onchange = async () => {
    clearResult();
    const f = await readFile($('cFirst'), 'cFirstName');
    if (f !== undefined) first = f;
  };
  $('cSecond').onchange = async () => {
    clearResult();
    const f = await readFile($('cSecond'), 'cSecondName');
    if (f !== undefined) second = f;
  };
  $('cLive').onchange = $('cFile').onchange = () => {
    clearResult();
    $('cSecondPick').hidden = secondIsLive();
  };

  $('compareForm').onsubmit = async (e) => {
    e.preventDefault();
    clearResult();
    const mine = run;
    if (!first) {
      say('Choose a saved record for the first version.', true);
      return;
    }
    if (!secondIsLive() && !second) {
      say('Choose a saved record for the second version.', true);
      return;
    }
    try {
      let b = second;
      if (secondIsLive()) {
        const id = first.raw.protocolSection.identificationModule.nctId.trim();
        $('cSubmit').disabled = true;
        say('Retrieving the current record…');
        const raw = await getJSON('https://clinicaltrials.gov/api/v2/studies/' + id);
        if (mine !== run) return;
        b = { raw, source: { source: 'live', retrievedAt: new Date().toISOString() } };
      }
      render(LensCompare.compare(first.raw, b.raw, first.source, b.source));
      if (b.source.source === 'live') {
        liveRecord = b.raw;
        $('cSave').hidden = false;
      }
      say('Comparison ready.');
    } catch (e) {
      if (mine === run) say(e.message, true);
    } finally {
      if (mine === run) $('cSubmit').disabled = false;
    }
  };
  $('cDemo').onclick = () => {
    clearResult();
    const site = (facility, city, status) => ({ facility, city, country: 'Canada', status });
    const record = (status, posted, count, type, completion, frame, extra, sites, criteria) => ({
      protocolSection: {
        identificationModule: {
          nctId: 'NCT00000000',
          briefTitle: 'Synthetic study: a demonstration of record changes',
        },
        statusModule: {
          overallStatus: status,
          statusVerifiedDate: posted.slice(0, 7),
          lastUpdatePostDateStruct: { date: posted },
          startDateStruct: { date: '2024-09', type: 'ACTUAL' },
          primaryCompletionDateStruct: { date: completion, type: 'ESTIMATED' },
        },
        sponsorCollaboratorsModule: { leadSponsor: { name: 'Fictional research organization' } },
        designModule: { phases: ['PHASE2'], enrollmentInfo: { count, type } },
        outcomesModule: {
          primaryOutcomes: [{ measure: 'Change in walking distance', timeFrame: frame }],
          secondaryOutcomes: [{ measure: 'Number of falls', timeFrame: '24 weeks' }, ...extra],
        },
        eligibilityModule: {
          eligibilityCriteria: criteria,
          minimumAge: '18 Years',
          sex: 'ALL',
          healthyVolunteers: false,
        },
        contactsLocationsModule: { locations: sites },
      },
      hasResults: false,
    });
    const a = record(
      'RECRUITING',
      '2025-03-14',
      240,
      'ESTIMATED',
      '2026-06',
      '12 weeks',
      [],
      [
        site('Example Research Centre A', 'Toronto', 'RECRUITING'),
        site('Example Research Centre B', 'Ottawa', 'RECRUITING'),
        site('Example Research Centre C', 'Halifax', 'RECRUITING'),
      ],
      'Inclusion Criteria:\n\n* Able to walk 50 metres\n* Stable medication for 3 months\n\nExclusion Criteria:\n\n* Recent surgery',
    );
    const b = record(
      'ACTIVE_NOT_RECRUITING',
      '2026-11-02',
      180,
      'ACTUAL',
      '2027-03',
      '24 weeks',
      [{ measure: 'Quality of life score', timeFrame: '24 weeks' }],
      [
        site('Example Research Centre A', 'Toronto', 'ACTIVE_NOT_RECRUITING'),
        site('Example Research Centre B', 'Ottawa', 'COMPLETED'),
      ],
      'Inclusion Criteria:\n\n* Able to walk 25 metres\n* Stable medication for 3 months\n\nExclusion Criteria:\n\n* Recent surgery',
    );
    render(LensCompare.compare(a, b, { source: 'synthetic' }, { source: 'synthetic' }));
    say('Synthetic example loaded. No actual trial data.');
  };

  const SOURCE = {
    live: (v) =>
      'Current record, retrieved from ClinicalTrials.gov ' +
      v.retrievedAt.slice(0, 16).replace('T', ' ') +
      ' UTC',
    synthetic: () => 'Synthetic example, not registry data',
    set: (v) =>
      'Saved set, unverified. ' +
      (v.retrievedAt
        ? 'Retrieved ' + v.retrievedAt.slice(0, 10) + ' according to the set file'
        : 'Retrieval date not known'),
    file: (v) =>
      'Saved file, unverified. ' +
      (v.retrievedAt
        ? 'Retrieved ' + v.retrievedAt.slice(0, 10) + ' according to its file name'
        : 'Retrieval date not known'),
  };
  function render(r) {
    result = r;
    $('cReport').hidden = false;
    $('cSave').hidden = true;
    const n = r.changes.length,
      known = r.order !== 'unknown';
    $('cTitle').textContent = n
      ? n + (n === 1 ? ' field changed' : ' fields changed')
      : 'No changes in the fields compared';
    $('cIdentity').textContent = r.nctId + ' · ' + show(r.title) + ' · Lens rules ' + r.schemaVersion;
    $('cVersions').replaceChildren(
      ...[
        [known ? 'Earlier version' : 'First version', r.earlier],
        [known ? 'Later version' : 'Second version', r.later],
      ].map(([label, v]) => {
        const c = el('div', undefined, 'metric');
        c.append(
          el('div', label, 'label'),
          el('strong', 'Update posted ' + show(v.lastUpdatePosted).toLowerCase()),
          el('small', SOURCE[v.source](v) + ' · Verified ' + show(v.verificationDate).toLowerCase()),
        );
        return c;
      }),
    );
    $('cNotes').replaceChildren(
      ...r.notes.map((x) => {
        const d = el('div', undefined, 'flag'),
          b = el('span', 'review needed', 'badge review');
        d.append(b, el('p', x));
        return d;
      }),
    );
    $('cHeadBefore').textContent = known ? 'Earlier' : 'First';
    $('cHeadAfter').textContent = known ? 'Later' : 'Second';
    $('cTotals').textContent = n ? 'In total: ' + LensCompare.summary(r) + '.' : '';
    $('cTable').hidden = !n;
    $('cRows').replaceChildren(
      ...r.changes.map((c) => {
        const tr = el('tr'),
          th = el('th'),
          before = el('td', show(c.before)),
          after = el('td', undefined, 'after');
        th.scope = 'row';
        th.append(el('span', c.label), el('small', c.field.replace('protocolSection.', '')));
        after.append(el('b', show(c.after)));
        if (c.details.length) after.append(el('small', LensCompare.tally(c.details)));
        tr.append(th, before, after);
        return tr;
      }),
    );
    const withDetails = r.changes.filter((c) => c.details.length);
    $('cDetailsPanel').hidden = !withDetails.length;
    $('cDetails').replaceChildren(
      ...withDetails.map((c) => {
        const box = el('details'),
          list = el('ul', undefined, 'changes');
        box.open = c.details.length <= 12;
        box.append(el('summary', c.label + ': ' + LensCompare.tally(c.details)));
        for (const d of c.details) {
          const li = el('li'),
            text = el('div');
          li.append(
            el(
              'span',
              d.kind === 'removed' ? 'no longer listed' : d.kind,
              'badge ' + (d.kind === 'changed' ? 'review' : d.kind === 'removed' ? 'missing' : ''),
            ),
          );
          text.append(el('div', d.item));
          if (d.kind === 'changed') {
            text.append(
              el('small', d.part + ', ' + (known ? 'earlier' : 'first') + ': ' + show(d.before)),
              el('small', d.part + ', ' + (known ? 'later' : 'second') + ': ' + show(d.after)),
            );
          }
          li.append(text);
          list.append(li);
        }
        box.append(list);
        return box;
      }),
    );
    const same = r.unchanged.filter((u) => u.recorded).map((u) => u.label),
      none = r.unchanged.filter((u) => !u.recorded).map((u) => u.label);
    $('cSame').textContent = same.length ? 'Checked and unchanged: ' + same.join(', ') + '.' : '';
    $('cNone').textContent = none.length ? 'Not recorded in either version: ' + none.join(', ') + '.' : '';
    $('cHistory').hidden = r.later.source === 'synthetic';
    $('cHistory').href = 'https://clinicaltrials.gov/study/' + r.nctId + '?tab=history';
  }
  // Opens one study's comparison from a set.
  window.showComparison = (r, live) => {
    clearResult();
    render(r);
    if (live) {
      liveRecord = live;
      $('cSave').hidden = false;
    }
    say('Opened from your set. Select “Check several studies” to go back.');
  };
  $('cCSV').onclick = () => {
    if (result) download(result.nctId + '-changes.csv', LensCompare.csv(result), 'text/csv;charset=utf-8');
  };
  $('cSave').onclick = () => {
    if (result && liveRecord)
      download(
        Lens.recordFileName(result.nctId, result.later.retrievedAt),
        JSON.stringify(liveRecord, null, 2),
        'application/json',
      );
  };
  $('cPrint').onclick = () => {
    $('cDetails')
      .querySelectorAll('details')
      .forEach((d) => (d.open = true));
    window.print();
  };
})();
