import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { importExistingPrices } from './pricing.js';

test('one-time price migration copies only model IDs and valid numeric rates; never overwrites an existing nonempty table automatically', async t => {
  const root=await mkdtemp(path.join(os.tmpdir(),'prism-price-test-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const dataDir=path.join(root,'prism'),localAppData=path.join(root,'appdata');
  const folder=path.join(localAppData,'CodexBar','model-pricing');await mkdir(folder,{recursive:true});
  await writeFile(path.join(folder,'models-dev-v1.json'),JSON.stringify({version:1,private:'DO-NOT-COPY',catalog:{providers:{openai:{models:{
    'model-a':{cost:{input:2,output:10,cache_read:0.2},private:'DO-NOT-COPY'},
    'model-b':{cost:{input:-1,output:10,cache_read:0.2}},
    'model-c':{cost:{input:'2',output:10,cache_read:0.2}},
  }}}}}));
  assert.equal(await importExistingPrices({localAppData,dataDir,onlyIfEmpty:true}),true);
  const content=await readFile(path.join(dataDir,'pricing.json'),'utf8'),value=JSON.parse(content);
  assert.equal(content.includes('DO-NOT-COPY'),false);assert.deepEqual(Object.keys(value.models),['model-a']);
  assert.equal(await importExistingPrices({localAppData,dataDir,onlyIfEmpty:true}),false);
  assert.equal(await readFile(path.join(dataDir,'pricing.json'),'utf8'),content);
});
