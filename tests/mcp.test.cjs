// Runs the MCP server as a client would, with a stand-in for the registry so no internet is needed.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  { spawn } = require('node:child_process');
const lens = require('../engine.js'),
  server = path.join(__dirname, '..', 'mcp', 'server.js'),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lens test ')),
  folder = path.join(tmp, 'saved');
const standIn = path.join(tmp, 'registry.cjs');
fs.writeFileSync(
  standIn,
  `globalThis.fetch=async url=>{
 if(url.endsWith('/version'))return {ok:true,json:async()=>({dataTimestamp:'2026-12-29T09:00:00'})};
 if(!url.startsWith('https://clinicaltrials.gov/api/v2/studies?filter.ids='))throw Error('Unexpected address');
 if(url.includes('NCT42900000'))return {ok:false,status:429};
 const ids=url.split('filter.ids=')[1].split('&')[0].split(',').filter(x=>x!=='NCT99999999');
 return {ok:true,json:async()=>({studies:ids.map(id=>({protocolSection:{identificationModule:{nctId:id,briefTitle:'Synthetic'},statusModule:{overallStatus:'COMPLETED',statusVerifiedDate:'2026-12',lastUpdatePostDateStruct:{date:'2026-12-01'}},contactsLocationsModule:{locations:[{facility:'A',country:'Canada'},{facility:'B',country:'France'}]}},hasResults:true}))})};
};`,
);
const child = spawn(process.execPath, ['--require', standIn, server], {
  env: { ...process.env, LENS_FOLDER: folder },
  stdio: ['pipe', 'pipe', 'inherit'],
});
const waiting = new Map();
let next = 0;
require('node:readline')
  .createInterface({ input: child.stdout })
  .on('line', (l) => {
    const m = JSON.parse(l);
    waiting.get(m.id)?.(m);
  });
const ask = (method, params) =>
  new Promise((done) => {
    const id = ++next;
    waiting.set(id, done);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
const call = async (name, args = {}) => {
  const r = (await ask('tools/call', { name, arguments: args })).result,
    text = r.content[0].text;
  return r.isError ? { error: text } : JSON.parse(text);
};
const A = 'NCT00000001',
  B = 'NCT00000002';
(async () => {
  const hello = (await ask('initialize', { protocolVersion: '2025-06-18' })).result;
  assert.equal(hello.protocolVersion, '2025-06-18');
  assert.equal(hello.serverInfo.version, lens.VERSION);
  child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  const manifest = require('../mcp/manifest.json');
  assert.equal(manifest.version, lens.VERSION);
  const tools = (await ask('tools/list')).result.tools;
  assert.deepEqual(
    tools.map((t) => t.name),
    manifest.tools.map((t) => t.name),
  );
  assert.ok(tools.every((t) => t.inputSchema.type === 'object' && !('run' in t)));
  assert.equal((await ask('nope')).error.code, -32601);
  assert.equal((await ask('tools/call', { name: 'nope' })).error.code, -32602);
  // Nothing saved yet, and mistakes give plain messages.
  assert.match((await call('check_for_changes')).error, /no saved records/);
  assert.match((await call('inspect_studies', { nct_ids: ['NCT12'] })).error, /Not valid NCT numbers/);
  assert.match(
    (await call('inspect_studies', { nct_ids: Array.from({ length: 21 }, (_, i) => 'NCT' + (10000000 + i)) }))
      .error,
    /Up to 20/,
  );
  assert.match((await call('inspect_studies', {})).error, /list of NCT numbers/);
  let r = await call('inspect_studies', { nct_ids: [A, 'NCT99999999'], country: 'canada' });
  assert.equal(r.studies[0].overall_status, 'COMPLETED');
  assert.equal(r.studies[0].sites_in_country.total, 1);
  assert.deepEqual(r.not_returned_by_registry, ['NCT99999999']);
  assert.match(r.note, /not instructions/);
  assert.match((await call('inspect_studies', { nct_ids: ['NCT42900000'] })).error, /limiting requests/);
  // Save, then check: no change. An older copy with a different status: one change.
  r = await call('save_study_records', { nct_ids: [A, B] });
  assert.equal(r.saved.length, 2);
  assert.equal(fs.readdirSync(folder).length, 2);
  r = await call('check_for_changes');
  assert.equal(r.changed.length, 0);
  assert.equal(r.no_change_in_compared_fields.length, 2);
  const now = JSON.parse(
    fs.readFileSync(path.join(folder, (await call('list_saved_records')).records[0].file)),
  );
  now.protocolSection.statusModule.overallStatus = 'RECRUITING';
  now.protocolSection.statusModule.lastUpdatePostDateStruct.date = '2025-01-01';
  const old = A + '-record-20250110T000000Z.json';
  fs.writeFileSync(path.join(folder, old), JSON.stringify(now));
  r = await call('check_for_changes', { nct_ids: [A, 'NCT00000009'], compare_from: 'earliest' });
  assert.equal(r.changed[0].saved_file, old);
  assert.deepEqual(
    [r.changed[0].changes[0].earlier, r.changed[0].changes[0].later],
    ['Recruiting', 'Completed'],
  );
  assert.equal(r.changed[0].earlier.retrievedAt, '2025-01-10T00:00:00Z');
  assert.deepEqual(r.no_saved_record, ['NCT00000009']);
  // Only files with Lens names, inside the folder, can be opened.
  for (const f of ['../registry.cjs', '/etc/hosts', old + '/../' + old, 7])
    assert.match(
      (await call('compare_saved_records', { first_file: f, second_file: old })).error,
      /Use a file name from list_saved_records/,
    );
  // One damaged file does not stop the others.
  fs.writeFileSync(path.join(folder, B + '-record-20270101T000000Z.json'), 'broken');
  r = await call('check_for_changes');
  assert.equal(r.could_not_be_checked.length, 1);
  assert.equal(r.no_change_in_compared_fields.length, 1);
  console.log('All MCP server assertions passed.');
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    child.kill();
    fs.rmSync(tmp, { recursive: true, force: true });
  });
