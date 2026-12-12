// All cell indices are row-major. The seed plus game and difficulty reproduce a level.
import {numberGame} from './numbers.js';
import {mahjongGame,mergeGame} from './tiles.js';
import {expertSeeds} from './expert-seeds.js';
export const modes=['nonogram','mines','lights','flow','soko','sudoku','2048','threes','mahjong','kenken','kakuro'];
export function random(seed){
  let a=seed>>>0;
  return ()=>{a=(a+0x6d2b79f5)>>>0;let x=Math.imul(a^(a>>>15),1|a);
    x=(x+Math.imul(x^(x>>>7),61|x))^x;return ((x^(x>>>14))>>>0)/4294967296;};
}
const pick=(xs,r)=>xs[Math.floor(r()*xs.length)];
function shuffle(a,r){for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const cells=n=>Array.from({length:n*n},(_,i)=>i);
export function neighbors(i,n,diagonal=false){
  const out=[],x=i%n,y=Math.floor(i/n);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if((!dx&&!dy)||(!diagonal&&dx&&dy))continue;
    if(x+dx>=0&&x+dx<n&&y+dy>=0&&y+dy<n)out.push(i+dy*n+dx);
  }return out;
}
export function runs(line){
  const out=[];let k=0;
  for(const on of [...line,false]){if(on)k++;else if(k){out.push(k);k=0;}}
  return out;
}
function clues(a,n){return [0,1].map(axis=>Array.from({length:n},(_,i)=>runs(Array.from({length:n},(_,j)=>a[axis?j*n+i:i*n+j]))));}
const patterns=new Map();
function lineOptions(n,c){
  const key=n+':'+c.join(',');
  if(!patterns.has(key)){
    const masks=[];for(let m=0;m<2**n;m++)if(runs(Array.from({length:n},(_,i)=>m&(1<<i))).join(',')===c.join(','))masks.push(m);
    patterns.set(key,masks);
  }return patterns.get(key);
}
function propagate(n,hints,a,maxSweeps=Infinity){
  let changed,sweeps=0;
  do{changed=false;
    for(let axis=0;axis<2;axis++)for(let i=0;i<n;i++){
      const idx=Array.from({length:n},(_,j)=>axis?j*n+i:i*n+j);
      const ok=lineOptions(n,hints[axis][i]).filter(m=>idx.every((p,j)=>a[p]<0||a[p]===((m>>j)&1)));
      if(!ok.length)return null;
      const common=ok.reduce((x,y)=>x&y),any=ok.reduce((x,y)=>x|y);
      idx.forEach((p,j)=>{if(a[p]<0&&((common^any)&(1<<j))===0){a[p]=(common>>j)&1;changed=true;}});
    }
  }while(changed&&++sweeps<maxSweeps);
  return a;
}
export function solveNonogram(n,hints){
  const a=propagate(n,hints,Array(n*n).fill(-1));
  return a?.every(v=>v>=0)?a:null;
}
// Only commit a cell when its opposite contradicts a clue within two sweeps.
// Thus every step is forced; a completed grid is also a uniqueness proof.
export function expertProof(n,hints){
  const a=Array(n*n).fill(-1);let probes=0;
  while(propagate(n,hints,a)){
    if(!a.includes(-1))return probes?{answer:a,probes}:null;
    if(probes===2)return null;
    let forced=false;
    for(let i=0;i<a.length&&!forced;i++)if(a[i]<0){
      for(const v of [0,1]){
        const trial=a.slice();trial[i]=v;
        if(!propagate(n,hints,trial,2)){a[i]=1-v;forced=true;probes++;break;}
      }
    }
    if(!forced)return null;
  }
  return null;
}
export function expertCandidate(seed){
  const r=random(seed),density=.43+r()*.18;
  return cells(9).map(()=>+(r()<density));
}
function nonogram(g,r){
  const n=g.n;
  if(g.d===3){
    const a=expertCandidate(pick(expertSeeds,r));
    return Object.assign(g,{answer:a,hints:clues(a,n),marks:Array(n*n).fill(0)});
  }
  for(let t=0;t<1000;t++){
    const density=.42+r()*.24,a=cells(n).map(()=>+(r()<density)),h=clues(a,n);
    if(h.flat().some(c=>!c.length||c[0]===n)||!solveNonogram(n,h))continue;
    return Object.assign(g,{answer:a,hints:h,marks:Array(n*n).fill(0)});
  }
  // Two runs with one interior gap fill each row exactly.
  const gaps=Array.from({length:n},()=>1+Math.floor(r()*(n-2))),a=cells(n).map(i=>+(i%n!==gaps[Math.floor(i/n)]));
  return Object.assign(g,{answer:a,hints:clues(a,n),marks:Array(n*n).fill(0)});
}
export function mark(g,i,tool){
  if(g.status!=='playing'||i<0||i>=g.marks.length)return false;
  g.marks[i]=g.marks[i]===tool?0:tool;
  if(g.answer.every((x,j)=>Boolean(x)===(g.marks[j]===1)))g.status='won';
  return true;
}
export function mineCount(g,i){return neighbors(i,g.n,true).filter(j=>g.bombs[j]).length;}
export function mineTap(g,i,flag){
  if(g.status!=='playing'||g.open[i])return false;
  if(flag){if(!g.flags[i]&&g.flags.filter(Boolean).length>=g.total)return false;g.flags[i]=!g.flags[i];return true;}
  if(g.flags[i])return false;
  if(!g.bombs){
    const safe=new Set([i,...neighbors(i,g.n,true)]),pool=shuffle(cells(g.n).filter(j=>!safe.has(j)),random(g.seed^0xb019));
    g.bombs=Array(g.n*g.n).fill(false);pool.slice(0,g.total).forEach(j=>g.bombs[j]=true);
  }
  if(g.bombs[i]){g.hit=i;g.status='lost';return true;}
  const queue=[i];while(queue.length){const j=queue.pop();if(g.open[j]||g.flags[j])continue;g.open[j]=true;if(!mineCount(g,j))queue.push(...neighbors(j,g.n,true));}
  if(g.open.filter(Boolean).length===g.n*g.n-g.total)g.status='won';return true;
}
function toggle(a,n,i){for(const j of [i,...neighbors(i,n)])a[j]^=1;}
export function lightTap(g,i){if(g.status!=='playing')return false;toggle(g.lamps,g.n,i);if(!g.lamps.some(Boolean))g.status='won';return true;}
export function lightSolution(a,n){
  let best=null;
  for(let mask=0;mask<2**n;mask++){
    const b=a.slice(),steps=[];
    for(let i=0;i<n*n;i++)if(i<n?(mask&(1<<i)):b[i-n]){toggle(b,n,i);steps.push(i);}
    if(!b.some(Boolean)&&(!best||steps.length<best.length))best=steps;
  }return best;
}
function lights(g,r){
  const range=[[2,4],[5,7],[9,13]][g.d];
  for(;;){const a=cells(g.n).fill(0),t=range[0]+Math.floor(r()*(range[1]-range[0]+1));
    shuffle(cells(g.n),r).slice(0,t).forEach(i=>toggle(a,g.n,i));
    if(lightSolution(a,g.n).length>=range[0])return Object.assign(g,{lamps:a});
  }
}
function flow(g,r){
  const n=g.n,count=[4,5,7][g.d],walk=cells(n).map(i=>Math.floor(i/n)%2?Math.floor(i/n)*n+n-1-i%n:i);
  // Backbite moves reshape a Hamiltonian path without ever leaving a hole.
  for(let t=0;t<n*n*10;t++){if(r()<.5)walk.reverse();const j=walk.indexOf(pick(neighbors(walk[0],n),r));if(j>1)walk.splice(0,j,...walk.slice(0,j).reverse());}
  let pieces;
  for(let t=0;t<80;t++){
    const lengths=Array(count).fill(3);for(let i=3*count;i<n*n;i++)lengths[Math.floor(r()*count)]++;
    let k=0;pieces=lengths.map(l=>walk.slice(k,(k+=l)));
    if(pieces.every(p=>!neighbors(p[0],n).includes(p.at(-1))))break;
  }
  return Object.assign(g,{pairs:pieces.map(p=>[p[0],p.at(-1)]),paths:pieces.map(()=>[]),solution:pieces});
}
export function flowStart(g,i){
  if(g.status!=='playing')return -1;
  let k=g.pairs.findIndex(p=>p.includes(i));
  if(k>=0){g.paths[k]=[i];return k;}
  k=g.paths.findIndex(p=>p.includes(i));if(k>=0)g.paths[k].splice(g.paths[k].indexOf(i)+1);
  return k;
}
export function flowStep(g,k,i){
  if(g.status!=='playing'||k<0||!g.paths[k]?.length)return false;
  const p=g.paths[k];if(!neighbors(p.at(-1),g.n).includes(i))return false;
  const at=p.indexOf(i);if(at>=0){p.splice(at+1);return true;}
  if(p.length>1&&g.pairs[k].includes(p.at(-1)))return false;
  if(g.pairs.some((pair,j)=>j!==k&&pair.includes(i))||g.paths.some((path,j)=>j!==k&&path.includes(i)))return false;
  p.push(i);
  if(g.paths.flat().length===g.n*g.n&&g.paths.every((path,j)=>path.length>1&&g.pairs[j].includes(path.at(-1))))g.status='won';return true;
}
function reach(start,free,n){
  let parent=new Map([[start,-1]]),queue=[start];
  for(let j=0;j<queue.length;j++)for(const p of neighbors(queue[j],n))if(free(p)&&!parent.has(p)){parent.set(p,queue[j]);queue.push(p);}
  return parent;
}
export function sokoWalk(g,to){
  const par=reach(g.player,i=>!g.walls[i]&&!g.boxes.includes(i),g.n);
  if(!par.has(to))return null;
  const dirs=[];while(par.get(to)!==-1){const prev=par.get(to);dirs.push(to-prev);to=prev;}return dirs.reverse();
}
export function sokoStep(g,dir){
  if(g.status!=='playing')return false;
  let to=g.player+dir;if(!neighbors(g.player,g.n).includes(to)||g.walls[to])return false;
  const k=g.boxes.indexOf(to);
  if(k>=0){const dest=to+dir;if(!neighbors(to,g.n).includes(dest)||g.walls[dest]||g.boxes.includes(dest))return false;g.boxes[k]=dest;}
  g.player=to;if(g.boxes.every(i=>g.goals.includes(i)))g.status='won';return true;
}
function sokoban(g,r){
  let best=null,score=-1;
  for(let trial=0;trial<65;trial++){
    const n=g.n,all=cells(n),walls=all.map(i=>i%n===0||i%n===n-1||i<n||i>=n*(n-1)||r()<[.04,.09,.13][g.d]);
    const floor=shuffle(all.filter(i=>!walls[i]),r),goals=floor.slice(0,2+g.d),boxes=goals.slice(),used=new Set();
    let player=floor[goals.length],reverse=[];
    if(player==null||reach(player,i=>!walls[i],n).size!==floor.length)continue;
    for(let t=0;t<[12,26,48][g.d];t++){
      const free=i=>!walls[i]&&!boxes.includes(i),par=reach(player,free,n),choices=[];
      boxes.forEach((b,k)=>{for(const a of neighbors(b,n)){const dest=a+(a-b);if(!par.has(a)||!neighbors(a,n).includes(dest)||!free(dest))continue;
        const next=boxes.slice();next[k]=a;const key=next.slice().sort((x,y)=>x-y).join(',')+':'+dest;if(!used.has(key))choices.push({a,b,k,dest,key});}});
      if(!choices.length)break;
      const {a,b,k,dest,key}=pick(choices,r);used.add(key);
      let back=[];for(let at=a;at!==player;at=par.get(at))back.push(par.get(at)-at);
      reverse.push([b-a,...back]);boxes[k]=a;player=dest;
      const dist=boxes.reduce((s,i)=>s+Math.min(...goals.map(j=>Math.abs(i%n-j%n)+Math.abs((i/n|0)-(j/n|0)))),0);
      const value=dist*3+boxes.filter(i=>!goals.includes(i)).length*5+Math.min(t,20)*.1;
      if(dist && value>score){score=value;best={walls,goals,boxes:boxes.slice(),player,solution:reverse.slice().reverse().flat()};}
    }
    if(score>=[17,31,45][g.d])break;
  }
  if(!best){
    const n=g.n,goals=Array.from({length:2+g.d},(_,k)=>(k+1)*n+n-2);
    const boxes=goals.map(i=>i-1),walls=cells(n).map(i=>i%n===0||i%n===n-1||i<n||i>=n*(n-1));
    const player=boxes[0]-1,solution=[];
    for(let k=0;k<boxes.length;k++){if(k)solution.push(-1,n);solution.push(1);}
    best={walls,goals,boxes,player,solution};
  }
  return Object.assign(g,best);
}
export function generate(mode,d,seed){
  if(['sudoku','kenken','kakuro'].includes(mode))return numberGame(mode,d,seed,random(seed));
  if(mode==='mahjong')return mahjongGame(d,seed,random(seed));
  if(mode==='2048'||mode==='threes')return mergeGame(mode,d,seed);
  const n=({nonogram:[5,7,9,9],mines:[8,10,12],lights:[3,4,5],flow:[5,6,8],soko:[6,7,8]})[mode][d];
  const g={mode,d,seed:seed>>>0,n,status:'playing'},r=random(seed);
  if(mode==='nonogram')return nonogram(g,r);
  if(mode==='lights')return lights(g,r);
  if(mode==='flow')return flow(g,r);
  if(mode==='soko')return sokoban(g,r);
  return Object.assign(g,{total:[8,16,27][d],open:cells(n).fill(false),flags:cells(n).fill(false),bombs:null});
}
