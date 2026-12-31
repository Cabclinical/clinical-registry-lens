'use strict';
// Screen for checking several studies. Uses the helpers in app.js; the rules are in batch.js.
(() => {
  let run = 0,
    records = [],
    retrieved = null,
    checked = null,
    changes = null;
  const say = (s, error = false) => {
    $('sMessage').textContent = s;
    $('sMessage').classList.toggle('error', error);
  };
  const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const stamp = (v) => (v ? v.slice(0, 16).replace('T', ' ') + ' UTC' : 'unknown');
  function clear() {
    ++run;
    records = [];
    retrieved = checked = changes = null;
    $('sReport').hidden = true;
    $('sSubmit').disabled = false;
  }

  async function current(ids) {
    // One request for the whole set. Records with results can be large, so it is given longer than a single lookup.
    // If it fails, no study was checked, and the message says so.
    let data;
    try {
      data = await getJSON('https://clinicaltrials.gov' + LensBatch.requestPath(ids), 60000);
      if (!Array.isArray(data?.studies)) throw Error(Lens.requestProblem('unreadable'));
    } catch (e) {
      throw Error(
        e.message +
          (ids.length === 1
            ? ' The study was not checked.'
            : ' None of the ' + ids.length + ' studies was checked.'),
      );
    }
    const retrievedAt = new Date().toISOString();
    let dataTimestamp = null;
    try {
      const v = await getJSON('https://clinicaltrials.gov/api/v2/version');
      if (typeof v.dataTimestamp === 'string') dataTimestamp = v.dataTimestamp;
    } catch {}
    return { records: data.studies, retrievedAt, dataTimestamp };
  }
  // Runs one task at a time and ignores an answer that arrives after a newer request.
  async function work(task) {
    const mine = run;
    $('sSubmit').disabled = true;
    say('Retrieving the current records…');
    try {
      await task(() => mine === run);
    } catch (e) {
      if (mine === run) say(e.message, true);
    } finally {
      if (mine === run) $('sSubmit').disabled = false;
    }
  }
  $('sIds').oninput = () => {
    const p = LensBatch.parseIds($('sIds').value),
      n = p.ids.length + p.over.length,
      parts = [];
    if (!n && !p.invalid.length) {
      $('sCount').textContent = 'Paste them with spaces, commas or new lines.';
      return;
    }
    parts.push(count(n, 'study', 'studies') + ' found');
    if (p.repeated) parts.push(count(p.repeated, 'repeat', 'repeats') + ' ignored');
    if (p.invalid.length) parts.push(count(p.invalid.length, 'entry', 'entries') + ' not recognized');
    if (p.over.length) parts.push('the limit is ' + LensBatch.LIMIT);
    $('sCount').textContent = parts.join(', ') + '.';
  };
  $('setForm').onsubmit = (e) => {
    e.preventDefault();
    clear();
    const p = LensBatch.parseIds($('sIds').value);
    if (p.invalid.length) {
      say(
        'Not an NCT number or study link: ' +
          p.invalid.slice(0, 3).join(', ') +
          (p.invalid.length > 3 ? ' and ' + (p.invalid.length - 3) + ' more' : '') +
          '. Correct or remove it, then try again.',
        true,
      );
      return;
    }
    if (p.over.length) {
      say(
        'You entered ' + (p.ids.length + p.over.length) + ' studies. The limit is ' + LensBatch.LIMIT + '.',
        true,
      );
      return;
    }
    if (!p.ids.length) {
      say('Enter at least one NCT number.', true);
      return;
    }
    work(async (live) => {
      const got = await current(p.ids);
      if (!live()) return;
      const r = LensBatch.inspectAll(p.ids, got.records, {
        asOf: today(),
        retrievedAt: got.retrievedAt,
        dataTimestamp: got.dataTimestamp,
        mode: 'live',
      });
      if (!r.studies.length) {
        say(
          'The registry did not return any of these studies: ' + p.ids.join(', ') + '. Check the numbers.',
          true,
        );
        return;
      }
      keep(got, p.ids);
      showTable(r);
      say('Records retrieved.');
    });
  };
  $('sOpen').onchange = async () => {
    const f = $('sOpen').files?.[0];
    if (!f) return;
    clear();
    const mine = run;
    let set;
    try {
      if (f.size > 200 * 1024 * 1024) throw Error('Please use a set file smaller than 200 MB.');
      let raw;
      try {
        raw = JSON.parse(await f.text());
      } catch {
        throw Error('This is not a JSON file.');
      }
      if (raw?.protocolSection)
        throw Error('This is a single study record. Open it under “Compare two versions”.');
      set = LensBatch.readSet(raw);
    } catch (e) {
      if (mine === run) say('Could not open the set: ' + e.message, true);
      return;
    } finally {
      $('sOpen').value = '';
    }
    if (mine !== run) return;
    work(async (live) => {
      const got = await current(set.ids);
      if (!live()) return;
      const r = LensBatch.compareAll(set.records, got.records, {
        earlierSource: { source: 'set', retrievedAt: set.retrievedAt },
        laterSource: { source: 'live', retrievedAt: got.retrievedAt },
      });
      if (!r.changed.length && !r.unchanged.length)
        throw Error('The registry did not return any study in this set.');
      keep(got, set.ids);
      showChanges(r, set.retrievedAt);
      say('Comparison ready.');
    });
  };
  function keep(got, ids) {
    const by = new Map(got.records.map((x) => [x?.protocolSection?.identificationModule?.nctId, x]));
    records = ids.map((id) => by.get(id)).filter(Boolean);
    retrieved = got;
  }

  const link = (text, open) => {
    const b = el('button', text, 'linklike');
    b.type = 'button';
    b.onclick = open;
    return b;
  };
  const rawOf = (id) => records.find((r) => r.protocolSection.identificationModule.nctId === id);
  function warnings(r) {
    const out = [];
    if (r.missing.length)
      out.push([
        'Not returned by the registry: ',
        r.missing.join(', ') +
          '. Check the number. ' +
          (r.missing.length === 1 ? 'It is' : 'They are') +
          ' left out of a saved set.',
      ]);
    for (const f of r.failed) out.push([f.nctId + ' could not be checked: ', f.reason]);
    $('sMissing').replaceChildren(
      ...out.map(([a, b]) => {
        const d = el('div', undefined, 'warn');
        d.append(el('b', a), b);
        return d;
      }),
    );
  }
  function frame(table) {
    const live = !!retrieved;
    $('sReport').hidden = false;
    $('sTablePanel').hidden = !table;
    $('sChanges').hidden = table;
    $('sSave').hidden = !live;
    $('sSave').textContent = table ? 'Save this set' : 'Save updated set';
    $('sCSV').textContent = table ? 'Download summary CSV' : 'Download changes CSV';
    $('sKeep').textContent = !live
      ? 'This is a synthetic example, so there is no set to save.'
      : table
        ? 'Save the set now, then open it later to see what changed.'
        : 'Save an updated set to compare from today next time. Keep the old file too if you want to look further back.';
  }
  function showTable(r) {
    checked = r;
    changes = null;
    const flagged = r.studies.filter((s) => LensBatch.review(s).length).length;
    $('sTitle').textContent =
      count(r.studies.length, 'study', 'studies') +
      ' checked, ' +
      (flagged
        ? flagged + (flagged === 1 ? ' has' : ' have') + ' flags to review'
        : 'none with flags to review');
    $('sIdentity').textContent =
      (retrieved
        ? 'ClinicalTrials.gov, retrieved ' +
          stamp(r.retrievedAt) +
          ' · Registry data ' +
          (r.dataTimestamp || 'timestamp unavailable')
        : 'Synthetic studies, not real records') +
      ' · Reference date ' +
      r.asOf +
      ' · Lens rules ' +
      r.schemaVersion;
    warnings(r);
    $('sRows').replaceChildren(
      ...r.studies.map((s) => {
        const tr = el('tr'),
          th = el('th'),
          td = el('td'),
          notes = LensBatch.review(s),
          gaps = s.flags.length - notes.length;
        th.scope = 'row';
        th.append(
          link(s.nctId, () => {
            ++active;
            $('fetch').disabled = false;
            render(s, rawOf(s.nctId));
            fullRecord = retrieved ? rawOf(s.nctId) : null;
            $('saveRecord').disabled = !fullRecord;
            $('saveNote').hidden = !fullRecord;
            msg('Opened from your set. Select “Check several studies” to go back.');
            openMode('inspect');
            $('report').scrollIntoView();
          }),
          el('small', show(s.title)),
        );
        if (notes.length)
          td.append(el('b', count(notes.length, 'flag', 'flags')), el('small', notes.join('; ')));
        else td.append('No review flags');
        if (gaps) td.append(el('small', count(gaps, 'entry', 'entries') + ' not recorded'));
        const cell = (label, text) => {
          const c = el('td', text);
          c.dataset.label = label;
          return c;
        };
        td.dataset.label = 'To review';
        tr.append(
          th,
          cell('Overall status', status(s.overallStatus)),
          cell('Verified', show(s.verificationDate)),
          cell(
            'Results',
            s.hasResults === true ? 'Posted' : s.hasResults === false ? 'Not posted' : 'Unknown',
          ),
          td,
        );
        return tr;
      }),
    );
    frame(true);
  }
  function showChanges(r, since) {
    changes = r;
    checked = null;
    const total = r.changed.length + r.unchanged.length;
    $('sTitle').textContent = r.changed.length
      ? r.changed.length + ' of ' + count(total, 'study', 'studies') + ' changed'
      : 'No changes in ' + count(total, 'study', 'studies');
    $('sIdentity').textContent =
      (retrieved
        ? 'Set saved ' +
          (since ? since.slice(0, 10) : 'on an unknown date') +
          ' (according to the file, unverified), compared with ClinicalTrials.gov records retrieved ' +
          stamp(retrieved.retrievedAt)
        : 'Synthetic studies, not real records') +
      ' · Lens rules ' +
      r.schemaVersion;
    warnings(r);
    $('sChangedPanel').hidden = !r.changed.length;
    $('sSamePanel').hidden = !r.unchanged.length;
    $('sChanged').replaceChildren(
      ...r.changed.map((c) => {
        const box = el('div', undefined, 'study'),
          cells = el('div', undefined, 'cells');
        for (const f of c.changes) {
          const d = el('div');
          d.append(el('small', f.label), el('div', show(f.before)), el('b', 'Now: ' + show(f.after)));
          if (f.details.length) d.append(el('small', LensCompare.tally(f.details)));
          cells.append(d);
        }
        box.append(
          el('h3', c.nctId + ' · ' + show(c.title)),
          el('small', count(c.changes.length, 'field', 'fields') + ' changed'),
          cells,
          link('See the full comparison', () => {
            showComparison(c, retrieved ? rawOf(c.nctId) : null);
            openMode('compare');
            $('cReport').scrollIntoView();
          }),
        );
        return box;
      }),
    );
    $('sSame').replaceChildren(...r.unchanged.map((c) => el('li', c.nctId + ' · ' + show(c.title))));
    frame(false);
  }
  $('sSave').onclick = () => {
    if (retrieved && records.length)
      download(
        LensBatch.setFileName(retrieved.retrievedAt),
        JSON.stringify(LensBatch.makeSet(records, retrieved)),
        'application/json',
      );
  };
  $('sCSV').onclick = () => {
    if (checked) download('lens-set-summary.csv', LensBatch.csv(checked), 'text/csv;charset=utf-8');
    if (changes)
      download(
        'lens-set-changes.csv',
        LensCompare.csvAll([...changes.changed, ...changes.unchanged], changes.missing),
        'text/csv;charset=utf-8',
      );
  };
  $('sPrint').onclick = () => window.print();

  function demo(later) {
    const make = (n, letter, state, verified, posted, results, site, count) => ({
      protocolSection: {
        identificationModule: { nctId: 'NCT0000000' + n, briefTitle: 'Synthetic study ' + letter },
        statusModule: {
          overallStatus: state,
          statusVerifiedDate: verified,
          lastUpdatePostDateStruct: { date: posted },
        },
        sponsorCollaboratorsModule: { leadSponsor: { name: 'Fictional research organization' } },
        designModule: {
          studyType: 'INTERVENTIONAL',
          phases: ['PHASE2'],
          enrollmentInfo: { count, type: later && n === 1 ? 'ACTUAL' : 'ESTIMATED' },
        },
        contactsLocationsModule: {
          locations: [
            {
              facility: 'Example Research Centre ' + letter,
              city: 'Toronto',
              country: 'Canada',
              status: site,
            },
          ],
        },
      },
      hasResults: results,
    });
    return [
      later
        ? make(1, 'A', 'ACTIVE_NOT_RECRUITING', '2026-11', '2026-11-20', false, 'ACTIVE_NOT_RECRUITING', 180)
        : make(1, 'A', 'RECRUITING', '2026-11', '2026-11-02', false, 'RECRUITING', 240),
      make(2, 'B', 'UNKNOWN', '2023-02', '2023-02-10', false, 'NOT_YET_RECRUITING', 60),
      make(3, 'C', 'RECRUITING', '2026-08', '2026-08-15', false, 'COMPLETED', 90),
      later
        ? make(5, 'D', 'COMPLETED', '2026-11', '2026-11-28', true, 'COMPLETED', 120)
        : make(5, 'D', 'COMPLETED', '2024-05', '2024-05-30', false, 'COMPLETED', 120),
    ];
  }
  $('sDemo').onclick = () => {
    clear();
    records = demo(false);
    showTable(
      LensBatch.inspectAll(
        ['NCT00000001', 'NCT00000002', 'NCT00000003', 'NCT00000004', 'NCT00000005'],
        records,
        { asOf: '2026-12-30', mode: 'synthetic' },
      ),
    );
    say('Synthetic example loaded. No actual trial data.');
  };
  $('sDemoChanges').onclick = () => {
    clear();
    showChanges(
      LensBatch.compareAll(demo(false), demo(true), {
        earlierSource: { source: 'synthetic' },
        laterSource: { source: 'synthetic' },
      }),
      null,
    );
    say('Synthetic example loaded. No actual trial data.');
  };
})();
