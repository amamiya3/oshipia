import {rank} from './destiny-scoring-v2.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const f=JSON.parse(readFileSync(new URL('./destiny-fixtures.json',import.meta.url),'utf8'));
assert.equal(f.productionAllowed,false);assert.equal(f.candidates.length,30);assert.ok(f.candidates.every(c=>c.synthetic&&c.id.startsWith('TEST-')));
for(const fan of f.fans)assert.equal(rank(fan.answers,f.candidates)[0].type,fan.id);
console.log('6 targeted type tests passed');
