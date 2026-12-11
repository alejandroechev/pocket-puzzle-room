import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,solveNonogram,mark,mineTap,mineCount,neighbors,lightSolution,lightTap,flowStart,flowStep,sokoStep,sokoWalk} from '../web/engine.js';

test('Nonogram notes toggle, accept replacements, and never stand in for confirmed ink',()=>{
  const g={answer:[1,0],marks:[0,0],status:'playing'};
  mark(g,0,3);assert.equal(g.status,'playing');mark(g,0,3);assert.equal(g.marks[0],0);
  mark(g,1,3);mark(g,1,2);assert.equal(g.marks[1],2);
  mark(g,0,3);mark(g,0,1);assert.equal(g.status,'won');
});

for(const d of [0,1,2]){
  test(`Nonogram tier ${d}: clues force a unique grid and marks win`,()=>{
    for(let seed=0;seed<25;seed++){
      const g=generate('nonogram',d,seed),a=solveNonogram(g.n,g.hints);assert.deepEqual(a,g.answer);
      a.forEach((v,i)=>{if(v)mark(g,i,1);});assert.equal(g.status,'won');
    }
  });
  test(`Mines tier ${d}: safe start, flood, flags, loss and victory`,()=>{
    for(let seed=0;seed<12;seed++){
      const g=generate('mines',d,seed),i=seed%(g.n*g.n);mineTap(g,i,true);assert.equal(mineTap(g,i,false),false);
      mineTap(g,i,true);mineTap(g,i,false);assert.equal(mineCount(g,i),0);assert.ok(g.open[i]);assert.equal(g.bombs.filter(Boolean).length,g.total);
      const copy=structuredClone(g);mineTap(copy,g.bombs.indexOf(true),false);assert.equal(copy.status,'lost');
      g.bombs.forEach((bomb,j)=>{if(!bomb)mineTap(g,j,false);});assert.equal(g.status,'won');
    }
  });
  test(`Lights tier ${d}: verified shortest-solution range`,()=>{
    for(let seed=0;seed<25;seed++){
      const g=generate('lights',d,seed),sol=lightSolution(g.lamps,g.n);
      assert.ok(sol.length>=[2,5,9][d]&&sol.length<=[4,7,13][d]);sol.forEach(i=>lightTap(g,i));assert.equal(g.status,'won');
    }
  });
  test(`Connections tier ${d}: paths cover every cell without crossing`,()=>{
    for(let seed=0;seed<25;seed++){
      const g=generate('flow',d,seed);assert.equal(new Set(g.solution.flat()).size,g.n*g.n);
      g.solution.forEach((path,k)=>{assert.equal(flowStart(g,path[0]),k);for(const i of path.slice(1))assert.ok(flowStep(g,k,i));});
      assert.equal(g.status,'won');
    }
  });
  test(`Warehouse tier ${d}: reverse scramble has a playable forward solution`,()=>{
    for(let seed=0;seed<35;seed++){
      const g=generate('soko',d,seed);assert.equal(g.boxes.length,2+d);assert.ok(g.boxes.some(i=>!g.goals.includes(i)));
      for(const dir of g.solution){if(g.status==='won')break;assert.ok(sokoStep(g,dir),`seed ${seed}, dir ${dir}`);}assert.equal(g.status,'won');
    }
  });
}
test('Connections protect terminals and existing paths; a wrong segment can be trimmed',()=>{
  const g={mode:'flow',n:3,status:'playing',pairs:[[0,2],[6,8]],paths:[[],[]]};flowStart(g,0);assert.ok(flowStep(g,0,1));
  flowStart(g,6);assert.ok(flowStep(g,1,7));assert.ok(flowStep(g,1,4));assert.equal(flowStep(g,1,1),false);
  assert.equal(flowStart(g,7),1);assert.deepEqual(g.paths[1],[6,7]);assert.ok(flowStep(g,1,8));assert.equal(flowStep(g,1,5),false);
  assert.equal(g.status,'playing');
});
test('Sokoban cannot walk through or push a pair of crates',()=>{
  const g={n:5,walls:Array(25).fill(false),player:5,goals:[11,12],boxes:[6,7],status:'playing'};
  assert.equal(sokoStep(g,1),false);assert.equal(sokoWalk(g,6),null);assert.ok(!neighbors(5,5).includes(4));
});
test('seeds reproduce each deal and a seed set produces diverse openings',()=>{
  for(const mode of ['nonogram','mines','lights','flow','soko']){
    const records=new Set();for(let seed=0;seed<16;seed++){
      const g=generate(mode,1,seed),other=generate(mode,1,seed);
      if(mode==='mines'){mineTap(g,0,false);mineTap(other,0,false);}
      assert.deepEqual(g,other);delete g.seed;records.add(JSON.stringify(g));
    }assert.equal(records.size,16);
  }
});
