import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,expertCandidate,expertProof,runs,solveNonogram} from '../web/engine.js';
import {expertSeeds} from '../web/expert-seeds.js';

test('every shipped Expert puzzle stalls on line deductions and is proved by at most two contradictions',()=>{
  const boards=new Set(),depths=new Set();
  for(const seed of expertSeeds){
    const a=expertCandidate(seed),hints=[0,1].map(axis=>Array.from({length:9},(_,i)=>runs(Array.from({length:9},(_,j)=>a[axis?j*9+i:i*9+j]))));
    assert.equal(solveNonogram(9,hints),null);
    const proof=expertProof(9,hints);assert.deepEqual(proof?.answer,a);
    depths.add(proof.probes);boards.add(a.join(''));
  }
  assert.equal(boards.size,1024);assert.deepEqual(depths,new Set([1,2]));
});
test('Expert deals reproduce their verified solution and start without marks',()=>{
  const g=generate('nonogram',3,42);
  assert.equal(g.n,9);assert.deepEqual(g,generate('nonogram',3,42));
  assert.ok(g.marks.every(v=>v===0));assert.deepEqual(expertProof(9,g.hints).answer,g.answer);
});
