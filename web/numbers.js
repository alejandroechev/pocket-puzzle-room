// All three number puzzles share editable cells, immutable clues and a uniqueness check.
const range=n=>Array.from({length:n},(_,i)=>i);
function mix(a,r){for(let i=a.length-1;i;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function groups(n){return [...range(n).map(y=>range(n).map(x=>y*n+x)),...range(n).map(x=>range(n).map(y=>y*n+x))];}
function result(a,op){
  if(op==='−')return Math.abs(a[0]-a[1]);
  if(op==='÷')return Math.max(...a)/Math.min(...a);
  if(op==='×')return a.reduce((x,y)=>x*y,1);
  return a.reduce((x,y)=>x+y,0);
}
const tupleCache=new Map();
function tuples(c,max){
  const key=[max,c.ids.length,c.op,c.total,c.distinct].join(':');
  if(tupleCache.has(key))return tupleCache.get(key);
  const out=[],a=[];
  function visit(sum){if(a.length===c.ids.length){if(result(a,c.op)===c.total)out.push(a.slice());return;}
    for(let v=1;v<=max;v++){if((c.distinct&&a.includes(v))||(c.op==='+'&&sum+v>c.total))continue;
      a.push(v);visit(sum+v);a.pop();}}
  visit(0);tupleCache.set(key,out);return out;
}
export function solutionCount(g,limit=2){
  const a=g.given.slice(),units=g.units.map(()=>0),which=a.map(()=>[]),constraints=a.map(()=>[]);
  g.units.forEach((u,k)=>u.forEach(i=>which[i].push(k)));
  g.constraints.forEach(c=>{const opts=tuples(c,g.max);c.ids.forEach((i,j)=>constraints[i].push({c,j,opts}));});
  for(let i=0;i<a.length;i++)if(a[i]>0)for(const k of which[i]){if(units[k]&(1<<a[i]))return 0;units[k]|=1<<a[i];}
  let count=0,budget=15000;
  function visit(){
    if(count>=limit)return;
    // Conservatively reject clue removals that take too long to prove.
    if(--budget<0){count=limit;return;}
    let best=-1,mask=0,min=99;
    for(let i=0;i<a.length;i++)if(a[i]===0){
      let bits=(2<<g.max)-2;for(const k of which[i])bits&=~units[k];
      for(const {c,j,opts} of constraints[i]){
        let allowed=0;for(const t of opts){if(!(bits&(1<<t[j])))continue;
          if(c.ids.every((p,x)=>!a[p]||a[p]===t[x]))allowed|=1<<t[j];}
        bits&=allowed;
      }
      if(!bits)return;
      let size=0;for(let b=bits;b;b&=b-1)size++;
      if(size<min){best=i;min=size;mask=bits;if(size===1)break;}
    }
    if(best<0){if(g.constraints.every(c=>result(c.ids.map(i=>a[i]),c.op)===c.total))count++;return;}
    while(mask&&count<limit){const bit=mask&-mask;mask-=bit;a[best]=Math.log2(bit);
      for(const k of which[best])units[k]|=bit;visit();for(const k of which[best])units[k]^=bit;a[best]=0;}
  }
  visit();return count;
}
function kakuro(g,r){
  const n=g.n,m=n-1,rows=mix(range(9),r),cols=mix(range(9),r),digits=mix(range(9).map(i=>i+1),r);
  const a=range(n*n).map(i=>i%n&&i>=n?digits[(rows[(i/n|0)-1]+cols[i%n-1])%9]:-1);
  const lines=groups(n);
  function runs(){
    const list=[];for(const line of lines){let run=[];for(const i of [...line,-1]){
      if(i>=0&&a[i]>0)run.push(i);else if(run.length){list.push(run);run=[];}
    }}return list;
  }
  for(const i of mix(range(n*n).filter(i=>a[i]>0),r)){
    const old=a[i];a[i]=-1;const list=runs();
    if(list.some(run=>run.length<2)||a.filter(v=>v>0).length<Math.ceil(.75*m*m))a[i]=old;
  }
  g.units=runs();g.constraints=g.units.map(ids=>({ids,op:'+',total:result(ids.map(i=>a[i]),'+'),distinct:true}));
  g.max=9;return a;
}
export function numberGame(mode,d,seed,r){
  const n=mode==='sudoku'?9:mode==='kenken'?4+d:5+d;
  const g={mode,d,seed,n,max:n,status:'playing',units:groups(n),constraints:[]};
  let a;
  if(mode==='sudoku'){
    const order=()=>mix(range(3),r).flatMap(b=>mix(range(3),r).map(i=>3*b+i));
    const rows=order(),cols=order(),digits=mix(range(9).map(i=>i+1),r);
    a=range(81).map(i=>digits[(3*(rows[i/9|0]%3)+(rows[i/9|0]/3|0)+cols[i%9])%9]);
    for(let b=0;b<9;b++)g.units.push(range(9).map(j=>27*(b/3|0)+3*(b%3)+9*(j/3|0)+j%3));
  }else if(mode==='kenken'){
    const rows=mix(range(n),r),cols=mix(range(n),r),digits=mix(range(n).map(i=>i+1),r);
    a=range(n*n).map(i=>digits[(rows[i/n|0]+cols[i%n])%n]);
    const free=new Set(mix(range(n*n),r));
    while(free.size){const ids=[free.values().next().value];free.delete(ids[0]);const len=2+Math.floor(r()*(d===0?1:2));
      while(ids.length<len){const pool=[...free].filter(i=>ids.some(j=>Math.abs(i%n-j%n)+Math.abs((i/n|0)-(j/n|0))===1));
        if(!pool.length)break;const next=pool[Math.floor(r()*pool.length)];ids.push(next);free.delete(next);}
      ids.sort((x,y)=>x-y);const vals=ids.map(i=>a[i]),ops=ids.length===1?['=']:['+','×'];
      if(ids.length===2){ops.push('−');if(Number.isInteger(result(vals,'÷')))ops.push('÷');}
      const op=ops[Math.floor(r()*ops.length)];g.constraints.push({ids,op,total:result(vals,op)});
    }
  }else a=kakuro(g,r);
  g.answer=a;g.given=a.slice();
  const target=mode==='sudoku'?[40,47,54][d]:Math.ceil(a.filter(v=>v>0).length*[.8,.9,1][d]);
  let holes=0;
  for(const i of mix(range(a.length).filter(i=>a[i]>0),r)){
    g.given[i]=0;if(solutionCount(g)===1){if(++holes===target)break;}else g.given[i]=a[i];
  }
  g.values=g.given.slice();return g;
}
export function writeNumber(g,i,v){
  if(g.status!=='playing'||g.given[i]!==0||!Number.isInteger(v)||v<0||v>g.max||v===g.values[i])return false;
  g.values[i]=v;if(g.values.every((x,j)=>x===g.answer[j]))g.status='won';return true;
}
