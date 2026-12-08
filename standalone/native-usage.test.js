import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, appendFile, readFile, rm, symlink } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createNativeUsage } from './native-usage.js';

const meta = (id, parent) => ({ type: 'session_meta', payload: { id, ...(parent ? { forked_from_id: parent } : {}) } });
const context = model => ({ type: 'turn_context', payload: { model, cwd: 'PRIVATE-DIRECTORY', base_instructions: 'PRIVATE-INSTRUCTIONS' } });
const usage = (input, cached, output) => ({ input_tokens: input, cached_input_tokens: cached, output_tokens: output, reasoning_output_tokens: 0 });
const event = (date, total, last = total) => ({ timestamp: date, type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: total, last_token_usage: last } } });
const lines = rows => rows.map(row => JSON.stringify(row)).join('\n') + '\n';
const tokens = snapshot => snapshot.days.flatMap(day => day.models).reduce((sum, row) => sum + row.totalTokens, 0);
async function fixture(t, options = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'prism-native-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const home = path.join(root, 'codex'), folder = path.join(home, 'sessions'), dataDir = path.join(root, 'data');
  await mkdir(folder, { recursive: true });
  const config = { home, dataDir, timezone: 'Asia/Shanghai', now: () => new Date('2026-12-09T12:00:00Z'), budgetMs: 20000, ...options };
  return { root, home, folder, dataDir, config, scanner: createNativeUsage(config) };
}
test('cumulative snapshots, repeated totals, day boundary and model switch stay correct after restart', async t => {
  const f = await fixture(t), file = path.join(f.folder, 'a.jsonl');
  await writeFile(file, lines([meta('session-a'), context('model-a'),
    event('2026-12-07T15:59:00Z', usage(100, 50, 20)),
    event('2026-12-07T15:59:01Z', usage(100, 50, 20)),
    context('model-b'), event('2026-12-07T16:01:00Z', usage(150, 70, 30), usage(50, 20, 10))]));
  const first = await f.scanner.loadSnapshot();
  assert.equal(first.incomplete, false); assert.equal(tokens(first), 180);
  assert.deepEqual(first.days.map(day => day.date), ['2026-12-07','2026-12-08']);
  assert.equal(first.days[1].models[0].model, 'model-b');
  assert.equal(tokens(await createNativeUsage(f.config).loadSnapshot()), 180);
  await appendFile(file, lines([event('2026-12-08T02:00:00Z', usage(190, 90, 40), usage(40, 20, 10))]));
  assert.equal(tokens(await createNativeUsage(f.config).loadSnapshot()), 230);
});
test('forked copied history is deduplicated but two independent sessions remain distinct', async t => {
  const f = await fixture(t);
  const history = [context('model-a'), event('2026-12-08T00:00:00Z', usage(100, 50, 20))];
  await writeFile(path.join(f.folder, 'root.jsonl'), lines([meta('root'), ...history]));
  await writeFile(path.join(f.folder, 'child.jsonl'), lines([meta('child','root'), ...history,
    event('2026-12-08T00:01:00Z', usage(150,70,30), usage(50,20,10))]));
  await writeFile(path.join(f.folder, 'other.jsonl'), lines([meta('other'), ...history]));
  assert.equal(tokens(await f.scanner.loadSnapshot()), 300);
});
test('partial JSONL rows survive refresh and cumulative reset uses only the new last request', async t => {
  const f = await fixture(t), file = path.join(f.folder, 'a.jsonl');
  const complete = lines([event('2026-12-08T01:00:00Z', usage(30,10,5))]);
  await writeFile(file, lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]) + complete.slice(0,40));
  const partial = await f.scanner.loadSnapshot(); assert.equal(partial.incomplete,true); assert.equal(tokens(partial),120);
  await appendFile(file, complete.slice(40));
  const done = await f.scanner.loadSnapshot(); assert.equal(done.incomplete,false); assert.equal(tokens(done),155);
});
test('scans yield to a byte budget then resume, without persisting message contents or raw paths', async t => {
  const f = await fixture(t, { budgetBytes: 128 * 1024 });
  const file = path.join(f.folder,'a.jsonl');
  const noise = { type:'response_item', payload:{ text:'PRIVATE-CHAT-' + 'x'.repeat(100000) } };
  await writeFile(file, lines([meta('PRIVATE-SESSION-ID'),context('model-a'),noise,noise,noise,event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  assert.equal((await f.scanner.loadSnapshot()).incomplete,true);
  let result; for(let i=0;i<5;i++) { result=await f.scanner.loadSnapshot(); if(!result.incomplete)break; }
  assert.equal(tokens(result),120); assert.equal(result.incomplete,false);
  const cache=await readFile(path.join(f.dataDir,'usage-v1.json'),'utf8');
  for(const secret of ['PRIVATE-CHAT','PRIVATE-INSTRUCTIONS','PRIVATE-DIRECTORY','PRIVATE-SESSION-ID',f.home]) assert.equal(cache.includes(secret),false);
});
test('replacement and deletion do not leave stale contributions or count them twice', async t => {
  const f=await fixture(t), file=path.join(f.folder,'a.jsonl');
  await writeFile(file,lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  assert.equal(tokens(await f.scanner.loadSnapshot()),120);
  await writeFile(file,lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(20,0,3))]));
  assert.equal(tokens(await f.scanner.loadSnapshot()),23);
  await rm(file); assert.equal(tokens(await f.scanner.loadSnapshot()),0);
});
test('local prices are optional; cached input is included once and costs use per-million units', async t => {
  const f=await fixture(t);
  await writeFile(path.join(f.folder,'a.jsonl'),lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(1000000,500000,100000))]));
  assert.equal((await f.scanner.loadSnapshot()).days[0].models[0].costUsd,null);
  await writeFile(path.join(f.dataDir,'pricing.json'),JSON.stringify({version:1,models:{'model-a':{input:2,cache_read:0.2,output:10}}}));
  assert.equal((await f.scanner.loadSnapshot()).days[0].models[0].costUsd,2.1);
});

test('official prices estimate every historical day without a local catalog and keep unknown models separate', async t => {
  const f = await fixture(t);
  await writeFile(path.join(f.folder, 'official.jsonl'), lines([meta('official'), context('gpt-6.1-sol'),
    event('2026-12-04T00:00:00Z', usage(1000000, 500000, 100000)),
    event('2026-12-08T00:00:00Z', usage(2000000, 1000000, 200000), usage(1000000, 500000, 100000))]));
  await writeFile(path.join(f.folder, 'unknown.jsonl'), lines([meta('unknown'), context('codex-auto-review'),
    event('2026-12-04T00:00:00Z', usage(100, 0, 20))]));
  const value = await f.scanner.loadSnapshot();
  assert.equal(value.officialPricing.verifiedAt, '2026-12-08');
  assert.deepEqual(value.days.map(day => day.date), ['2026-12-04', '2026-12-08']);
  for (const day of value.days) {
    const priced = day.models.find(row => row.model === 'gpt-6.1-sol');
    assert.equal(priced.costUsd, 2.05); assert.equal(priced.priceBasis, 'official-standard');
  }
  assert.equal(value.days[0].models.find(row => row.model === 'codex-auto-review').costUsd, null);
  await writeFile(path.join(f.dataDir, 'pricing.json'), JSON.stringify({ version: 1, models: { 'gpt-6.1-sol': { input: 999, cache_read: 999, output: 999 } } }));
  assert.equal((await createNativeUsage(f.config).loadSnapshot()).days[1].models[0].costUsd, 2.05);
});
test('invalid count fields never become negative/false totals', async t => {
  const f=await fixture(t);
  await writeFile(path.join(f.folder,'a.jsonl'),lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(10,20,2)),event('2026-12-08T00:00:01Z',usage(-1,0,2))]));
  const snapshot=await f.scanner.loadSnapshot();assert.equal(tokens(snapshot),0);assert.equal(snapshot.incomplete,true);
});
test('concurrent refreshes share one scan and cancellation does not fabricate an empty success', async t => {
  const f=await fixture(t);
  const a=f.scanner.loadSnapshot(), b=f.scanner.loadSnapshot();assert.equal(a,b);await a;
  const controller=new AbortController();controller.abort();
  await assert.rejects(f.scanner.loadSnapshot({signal:controller.signal}));
});
test('directory junctions cannot redirect collection outside the Codex home', async t => {
  const f=await fixture(t), outside=path.join(f.root,'outside');await mkdir(outside);
  await writeFile(path.join(outside,'secret.jsonl'),lines([meta('s'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,0,0))]));
  await symlink(outside,path.join(f.folder,'link'),process.platform==='win32'?'junction':'dir');
  const snapshot=await f.scanner.loadSnapshot();assert.equal(tokens(snapshot),0);assert.equal(snapshot.incomplete,true);
});
