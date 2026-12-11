import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from '../web/engine.js';
import {solutionCount,writeNumber} from '../web/numbers.js';
import {mahjongFree,matchTiles,slide,slideLine} from '../web/tiles.js';

for(const mode of ['sudoku','kenken','kakuro'])for(const d of [0,1,2]){
  test(`${mode} tier ${d}: unique, editable, and valid clues`,()=>{
    for(let seed=10;seed<16;seed++){
      const g=generate(mode,d,seed);assert.equal(solutionCount(g),1);
      for(const unit of g.units)assert.equal(new Set(unit.map(i=>g.answer[i])).size,unit.length);
      for(const cage of g.constraints){
        const vs=cage.ids.map(i=>g.answer[i]);const expected=cage.op==='×'?vs.reduce((a,b)=>a*b):cage.op==='÷'?Math.max(...vs)/Math.min(...vs):cage.op==='−'?Math.abs(vs[0]-vs[1]):vs.reduce((a,b)=>a+b);
        assert.equal(cage.total,expected);
      }
      const blank=g.given.indexOf(0);assert.ok(blank>=0);
      writeNumber(g,blank,g.answer[blank]%g.max+1);assert.equal(g.status,'playing');assert.ok(writeNumber(g,blank,0));
      for(let i=0;i<g.given.length;i++){
        if(g.given[i]!==0)assert.equal(writeNumber(g,i,1),false);
        else assert.ok(writeNumber(g,i,g.answer[i]));
      }assert.equal(g.status,'won');
    }
  });
}
test('Mahjong deals have a replayable solution through real cover and side restrictions',()=>{
  for(let d=0;d<3;d++)for(let seed=0;seed<20;seed++){
    const g=generate('mahjong',d,seed),blocked=g.tiles.findIndex((_,i)=>!mahjongFree(g,i));
    assert.ok(blocked>=0);assert.equal(matchTiles(g,blocked,blocked),false);
    for(const [i,j] of g.solution){assert.ok(mahjongFree(g,i)&&mahjongFree(g,j));assert.ok(matchTiles(g,i,j));}
    assert.equal(g.status,'won');
  }
});
test('2048 compresses and merges once; Threes takes one step and matches only 1+2 or equal big tiles',()=>{
  assert.deepEqual(slideLine([2,0,2,4],false),{a:[4,4,0,0],score:4});
  assert.deepEqual(slideLine([2,2,2,2],false).a,[4,4,0,0]);
  assert.deepEqual(slideLine([0,1,2,3],true).a,[1,2,3,0]);
  assert.deepEqual(slideLine([1,1,2,3],true).a,[1,3,3,0]);
  assert.deepEqual(slideLine([3,3,6,0],true).a,[6,6,0,0]);
  assert.deepEqual(slideLine([2,2,0,0],true).a,[2,2,0,0]);
});
test('slides honor direction, deterministic spawns, goal, no-op and terminal boards',()=>{
  for(const mode of ['2048','threes']){
    const g=generate(mode,0,42);g.cells.fill(0);g.cells[0]=mode==='2048'?2:1;
    const backup=structuredClone(g);assert.equal(slide(g,'left'),false);assert.deepEqual(g,backup);
    assert.ok(slide(g,'right'));assert.ok(slide(backup,'right'));assert.deepEqual(g,backup);
    if(mode==='threes'){assert.equal(g.cells[0]>0,true);assert.equal(g.cells[1],1);}
    g.cells.fill(0);g.cells[8]=g.cells[12]=g.target/2;assert.ok(slide(g,'down'));assert.equal(g.status,'won');
    const stuck=generate(mode,0,1);stuck.cells=[0,4,8,16,8,16,4,8,4,8,16,4,8,16,4,8];
    if(mode==='threes')stuck.cells=stuck.cells.map(v=>v*3);
    assert.ok(slide(stuck,'left'));assert.equal(stuck.status,'lost');
  }
});
