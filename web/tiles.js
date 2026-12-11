function shuffled(a,r){for(let i=a.length-1;i;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const range=n=>Array.from({length:n},(_,i)=>i);
export function mahjongFree(g,i){
  const t=g.tiles[i];if(!t||t.gone)return false;
  const live=g.tiles.filter(u=>!u.gone);
  if(live.some(u=>u.z>t.z&&u.x===t.x&&u.y===t.y))return false;
  const side=dx=>live.some(u=>u.z===t.z&&u.y===t.y&&u.x===t.x+dx);
  return !side(-1)||!side(1);
}
export function mahjongGame(d,seed,r){
  const n=6+d,tiles=[],height=4+d;
  for(let z=0;z<=d+1;z++){
    const w=n-2*z,h=height-2*z;if(w<2||h<1)break;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)tiles.push({x:x+z,y:y+z,z,face:0,gone:false});
  }
  // An even tile count is required for a complete pairing.
  if(tiles.length%2)tiles.pop();
  const g={mode:'mahjong',d,n,seed,status:'playing',tiles,solution:[]};
  const ranks=shuffled(range(Math.min(34,tiles.length/2)),r),faces=shuffled(range(tiles.length/2).map(i=>ranks[i%ranks.length]),r);
  for(let attempt=0;;attempt++){
    g.solution=[];for(const t of tiles)t.gone=false;
    for(const face of faces){
      const free=shuffled(range(tiles.length).filter(i=>mahjongFree(g,i)),r);
      if(free.length<2)break;
      // Prioritize upper layers on retries to avoid stranding a vertical stack.
      if(attempt)free.sort((a,b)=>tiles[b].z-tiles[a].z);
      const [i,j]=free;for(const k of [i,j]){tiles[k].face=face;tiles[k].gone=true;}g.solution.push([i,j]);
    }
    if(g.solution.length===faces.length)break;
  }
  for(const t of tiles)t.gone=false;return g;
}
export function matchTiles(g,i,j){
  if(g.status!=='playing'||i===j||!mahjongFree(g,i)||!mahjongFree(g,j)||g.tiles[i].face!==g.tiles[j].face)return false;
  g.tiles[i].gone=g.tiles[j].gone=true;if(g.tiles.every(t=>t.gone))g.status='won';return true;
}
function next(g){g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;return g.rng/4294967296;}
function spawn(g,slots){
  const i=slots[Math.floor(next(g)*slots.length)];g.cells[i]=g.mode==='threes'?g.next:next(g)<.9?2:4;
  if(g.mode==='threes')g.next=1+Math.floor(next(g)*3);
}
export function mergeGame(mode,d,seed){
  const n=4,g={mode,d,seed,n,status:'playing',cells:Array(16).fill(0),rng:seed,next:1+(seed%3),score:0,target:(mode==='threes'?[96,384,768]:[256,1024,2048])[d]};
  for(let j=0;j<(mode==='threes'?8:2);j++)spawn(g,range(16).filter(i=>!g.cells[i]));return g;
}
function compatible(a,b,threes){return a&&b&&(threes?(a+b===3||(a>=3&&a===b)):a===b);}
export function slideLine(line,threes){
  let a=line.slice(),score=0;
  if(threes){
    for(let i=0;i<a.length-1;i++){if(!a[i]||compatible(a[i],a[i+1],true)){
      if(a[i]&&a[i+1])score+=a[i]+a[i+1];a[i]+=a[i+1];a[i+1]=0;
    }}
  }else{
    const compact=a.filter(Boolean);a=[];
    for(let i=0;i<compact.length;i++){let x=compact[i];if(x===compact[i+1]){x*=2;score+=x;i++;}a.push(x);}
    while(a.length<line.length)a.push(0);
  }return {a,score};
}
function shift(g,dir){
  const cells=g.cells.slice(),edges=[];let score=0;
  for(let k=0;k<4;k++){
    const idx=range(4).map(j=>({left:k*4+j,right:k*4+3-j,up:j*4+k,down:(3-j)*4+k})[dir]);
    const line=idx.map(i=>cells[i]),s=slideLine(line,g.mode==='threes');
    if(s.a.some((v,i)=>v!==line[i])){edges.push(idx[3]);score+=s.score;idx.forEach((i,j)=>cells[i]=s.a[j]);}
  }return {cells,edges,score};
}
export function slide(g,dir){
  if(g.status!=='playing'||!['left','right','up','down'].includes(dir))return false;
  const s=shift(g,dir);if(!s.edges.length)return false;
  g.cells=s.cells;g.score+=s.score;
  if(Math.max(...g.cells)>=g.target)g.status='won';
  else{spawn(g,g.mode==='threes'?s.edges:range(16).filter(i=>!g.cells[i]));
    if(!['left','right','up','down'].some(d=>shift(g,d).edges.length))g.status='lost';}
  return true;
}
