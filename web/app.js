import {modes,generate,neighbors,mark,mineCount,mineTap,lightTap,flowStart,flowStep,sokoWalk,sokoStep} from './engine.js';
import {writeNumber} from './numbers.js';
import {slide,mahjongFree,matchTiles} from './tiles.js';
const numberMode=m=>['sudoku','kenken','kakuro'].includes(m),mergeMode=m=>['2048','threes'].includes(m);
const tileFace=v=>v<27?`${v%9+1}${['●','竹','萬'][Math.floor(v/9)]}`:['東','南','西','北','中','發','白'][v-27];
const meta={
  sudoku:['Sudoku','▦','Cuaderno de cifras','Toca una casilla vacía y elige un número. Cada fila, columna y bloque de 3 × 3 debe contener los números del 1 al 9 sin repetir. Las cifras oscuras son pistas fijas.'],
  '2048':['2048','◈','Potencias de dos','Desliza o usa las flechas. Todas las fichas avanzan hasta el borde; dos iguales se fusionan una sola vez por movimiento. Aparece un 2 o un 4. Alcanza la ficha objetivo antes de quedarte sin movimientos.'],
  threes:['Threes','③','Tríos de colores','Desliza o usa las flechas. Las fichas avanzan una casilla por turno. El 1 y el 2 forman un 3; desde el 3 solo se juntan dos iguales. La ficha indicada entra por el borde de una línea que se movió. Alcanza el objetivo.'],
  mahjong:['Mahjong','◉','Jardín de fichas','Retira dos fichas con la misma inscripción. Una ficha libre no tiene otra encima y tiene libre al menos el lado izquierdo o derecho. Las fichas atenuadas están bloqueadas. Vacía todas las capas.'],
  kenken:['KenKen','⊞','Jaulas aritméticas','Completa cada fila y columna sin repetir las cifras del 1 al tamaño del tablero. Dentro de cada zona delimitada, combina las cifras con la operación indicada para obtener el objetivo. En resta y división puedes cambiar el orden.'],
  kakuro:['Kakuro','∑','Sumas cruzadas','Rellena las casillas claras con cifras del 1 al 9, sin repetir dentro de cada tramo. En las casillas oscuras, → indica la suma hacia la derecha y ↓ la suma hacia abajo.'],
  nonogram:['Nonogramas','▦','Tinta y papel','Rellena las casillas que indican las pistas. Cada número es un grupo de casillas seguidas; deja al menos una vacía entre grupos. Usa × para marcar los huecos. Con Duda puedes dejar un cuadrado azul en una casilla sin contarla como rellena. Tócala de nuevo para borrar la nota o usa Rellenar para confirmarla.'],
  mines:['Buscaminas','⚑','Campo de exploración','Descubre todas las casillas sin minas. El número indica cuántas minas hay entre sus ocho vecinas. Cambia a Bandera para señalar una sospecha. La primera apertura y sus vecinas son seguras.'],
  lights:['Luces fuera','✦','Circuito de ámbar','Apaga todas las luces. Cada toque invierte esa luz y sus vecinas de arriba, abajo, izquierda y derecha. Tocar dos veces la misma casilla se cancela.'],
  flow:['Conexiones','⌁','Trazos de color','Une los extremos con la misma letra sin cruzar líneas y cubre toda la cuadrícula. Arrastra desde un extremo o toca las casillas consecutivas. Para corregir, toca una parte de la línea; para rehacerla, toca su extremo.'],
  soko:['Sokoban','▣','El almacén','Empuja todas las cajas sobre los objetivos ◇. Solo puedes empujar una a la vez, nunca tirar de ella. Usa las flechas, toca suelo libre para caminar o toca una caja adyacente para empujar. Deshacer te saca de un rincón.']
};
const levels=['Fácil','Media','Difícil','Experto'],details={nonogram:['5 × 5','7 × 7','9 × 9','9 × 9 · deduce por contradicción'],mines:['8 × 8 · 8 minas','10 × 10 · 16 minas','12 × 12 · 27 minas'],lights:['3 × 3 · al menos 2 toques','4 × 4 · al menos 5 toques','5 × 5 · al menos 9 toques'],flow:['5 × 5 · 4 líneas','6 × 6 · 5 líneas','8 × 8 · 7 líneas'],soko:['6 × 6 · 2 cajas','7 × 7 · 3 cajas','8 × 8 · 4 cajas']};
const colors=['#ffc16e','#83c9ff','#a5dc95','#e6a1e2','#f08485','#71daca','#d0b7ff'];
Object.assign(details,{sudoku:['Más pistas','Menos pistas','Mínima ayuda'],'2048':['Objetivo 256','Objetivo 1024','Objetivo 2048'],threes:['Objetivo 96','Objetivo 384','Objetivo 768'],mahjong:['6 columnas','7 columnas','8 columnas'],kenken:['4 × 4','5 × 5','6 × 6'],kakuro:['5 × 5','6 × 6','7 × 7']});
const $=id=>document.getElementById(id),key='sala-logica-v1',seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let data;try{data=JSON.parse(localStorage.getItem(key));}catch{}
if(!data?.sessions||!modes.includes(data.mode))data={mode:'nonogram',sessions:{}};
function setup(mode,d){const g=generate(mode,d,seed());data.sessions[mode]={g,history:[]};}
if(!data.sessions[data.mode])setup(data.mode,0);
const session=()=>data.sessions[data.mode],game=()=>session().g;
let tool='fill',active=-1,gesture=null,note='',saveOK=true;
function save(){try{localStorage.setItem(key,JSON.stringify(data));saveOK=true;}catch{saveOK=false;}}
function el(tag,cls='',text=''){const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;}
function button(text,fn,cls=''){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function resetTools(){tool='fill';active=-1;gesture=null;note='';}
function push(before){const h=session().history;h.push(before);if(h.length>45)h.shift();}
function act(change){const g=game(),before=JSON.stringify(g);if(!change(g))return false;push(before);note='';save();render();return true;}
function dialog(title){const c=$('contents');c.replaceChildren(el('h2','',title));$('sheet').setAttribute('aria-label',title);if(!$('sheet').open)$('sheet').showModal();return c;}
function choose(mode){
  const c=dialog(`Nuevo · ${meta[mode][0]}`),s=data.sessions[mode];let d=s?.g.d??0;
  c.append(el('p','','Elige la dificultad. Se generará otro tablero y se reemplazará solo esta partida.'));
  const list=el('div','levels');const refresh=()=>[...list.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===d)));
  details[mode].forEach((detail,i)=>list.append(button(`${levels[i]} — ${detail}`,()=>{d=i;refresh();})));refresh();
  c.append(list,button('Generar partida',()=>{setup(mode,d);data.mode=mode;resetTools();save();$('sheet').close();render();},'primary'));
}
$('library').onclick=()=>{const c=dialog('Sala de juegos');for(const mode of modes){
  const s=data.sessions[mode],b=button('',()=>{if(!s)return choose(mode);data.mode=mode;resetTools();save();$('sheet').close();render();},'choice');
  b.append(el('span','glyph',meta[mode][1]));const label=el('span');label.append(el('strong','',meta[mode][0]),el('small','',s?`${levels[s.g.d]} · ${s.g.status==='won'?'Resuelto':s.g.status==='lost'?'Terminado':'Continuar'}`:meta[mode][2]));b.append(label);c.append(b);
}};
$('new').onclick=()=>choose(data.mode);$('help').onclick=()=>{
  const c=dialog(`Cómo jugar · ${meta[data.mode][0]}`);c.append(el('p','',meta[data.mode][3]));
  if(data.mode==='nonogram'&&game().d===3)c.append(el('p','','En Experto, cuando las pistas de una sola línea ya no basten, usa Duda para probar una hipótesis. Si al seguir sus consecuencias una pista resulta imposible, la casilla debe tener el valor contrario. No necesitas adivinar.'));
};
$('close').onclick=()=>$('sheet').close();
$('restart').onclick=()=>{const c=dialog('¿Reiniciar este tablero?');c.append(el('p','','Volverás al principio del mismo nivel.'),button('Reiniciar tablero',()=>{const g=game();session().g=generate(g.mode,g.d,g.seed);session().history=[];resetTools();save();$('sheet').close();render();},'primary'));};
$('undo').onclick=()=>{if(!session().history.length)return;session().g=JSON.parse(session().history.pop());resetTools();save();render();};
function walk(dir){act(g=>sokoStep(g,dir));}
function tap(i){const g=game();if(g.status!=='playing')return;
  if(numberMode(g.mode)){if(g.given[i]===0){active=i;render();}return;}
  if(g.mode==='mahjong'){
    if(!mahjongFree(g,i))return;
    if(active!==i&&active>=0&&act(x=>matchTiles(x,active,i))){active=-1;render();return;}
    active=active===i?-1:i;render();return;
  }
  switch(g.mode){
    case 'nonogram':act(x=>mark(x,i,{fill:1,cross:2,doubt:3}[tool]));break;
    case 'mines':act(x=>mineTap(x,i,tool==='flag'));break;
    case 'lights':act(x=>lightTap(x,i));break;
    case 'soko':if(g.boxes.includes(i)){if(neighbors(g.player,g.n).includes(i))walk(i-g.player);}else{const path=sokoWalk(g,i);if(path?.length)act(x=>{path.forEach(dir=>sokoStep(x,dir));return true;});}break;
    case 'flow':flowTouch(i,false);break;
  }
}
function flowTouch(i,drag){
  const g=game(),before=JSON.stringify(g);let ok=false;
  if(active>=0)ok=flowStep(g,active,i);
  if(!ok&&!drag){active=flowStart(g,i);ok=active>=0;}
  if(ok){if(before!==JSON.stringify(g)){
    if(!gesture?.recorded){push(before);if(gesture)gesture.recorded=true;}
    if(g.paths[active].length>1&&g.pairs[active].includes(g.paths[active].at(-1)))active=-1;
    save();
  }render();}
}
const board=$('board');
let swipe=null;
board.addEventListener('pointerdown',e=>{if(mergeMode(data.mode)&&game().status==='playing'){swipe=[e.clientX,e.clientY,e.pointerId];board.setPointerCapture(e.pointerId);}});
board.addEventListener('pointercancel',()=>{swipe=null;});
board.addEventListener('pointerup',e=>{if(!swipe||swipe[2]!==e.pointerId)return;const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;
  if(mergeMode(data.mode)&&Math.max(Math.abs(dx),Math.abs(dy))>=16)act(g=>slide(g,Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down'));
});
board.onpointerdown=e=>{if(data.mode!=='flow'||game().status!=='playing'||gesture)return;const t=e.target.closest('[data-i]');if(!t)return;e.preventDefault();gesture={pointer:e.pointerId,recorded:false,last:+t.dataset.i};board.setPointerCapture(e.pointerId);flowTouch(gesture.last,false);};
board.onpointermove=e=>{if(!gesture||gesture.pointer!==e.pointerId||data.mode!=='flow')return;const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-i]');if(t&&gesture.last!==+t.dataset.i){gesture.last=+t.dataset.i;flowTouch(gesture.last,true);}};
board.onpointerup=board.onpointercancel=board.onlostpointercapture=()=>{gesture=null;};
document.addEventListener('keydown',e=>{if(data.mode!=='soko'||$('sheet').open||game().status!=='playing')return;const n=game().n,dir={ArrowUp:-n,ArrowDown:n,ArrowLeft:-1,ArrowRight:1}[e.key];if(dir){e.preventDefault();walk(dir);}});
function tools(g){const t=$('tools');t.replaceChildren();
  if(numberMode(g.mode)){
    const pad=el('div','digits');for(let v=1;v<=g.max+1;v++){const value=v%(g.max+1);
      const b=button(value?String(value):'Borrar',()=>act(x=>writeNumber(x,active,value)));b.disabled=active<0||g.status!=='playing';pad.append(b);}
    t.append(pad);return;
  }
  if(mergeMode(g.mode)){for(const [dir,arrow,name] of [['left','←','Izquierda'],['up','↑','Arriba'],['down','↓','Abajo'],['right','→','Derecha']]){
    const b=button(arrow,()=>act(x=>slide(x,dir)));b.setAttribute('aria-label',name);b.disabled=g.status!=='playing';t.append(b);}return;}
  const options=g.mode==='nonogram'?[['fill','Rellenar'],['cross','Marcar ×'],['doubt','Duda']]:g.mode==='mines'?[['fill','Descubrir'],['flag','⚑ Bandera']]:[];
  for(const [id,title] of options){const b=button(title,()=>{tool=id;render();});b.setAttribute('aria-pressed',String(tool===id));t.append(b);}
  if(g.mode==='soko'){const pad=el('div','dpad');for(const [d,label,name] of [[-g.n,'↑','Arriba'],[-1,'←','Izquierda'],[g.n,'↓','Abajo'],[1,'→','Derecha']]){const b=button(label,()=>walk(d));b.setAttribute('aria-label',name);pad.append(b);}t.append(pad);}
}
function render(){
  const g=game(),[title,icon,series]=meta[g.mode];document.body.dataset.mode=g.mode;
  const solved=g.status==='won';
  document.body.classList.toggle('solved',solved);
  $('title').textContent=solved?'¡Ganaste!':title;$('emblem').textContent=solved?'★':icon;
  $('series').textContent=(solved?title:series).toUpperCase();$('new').textContent=solved?'Otro reto':'Nuevo';
  $('level').textContent=levels[g.d];$('code').textContent='#'+g.seed.toString(16).padStart(8,'0').toUpperCase();
  board.replaceChildren();board.style.setProperty('--n',g.n);board.setAttribute('aria-label',`Tablero de ${title}`);
  if(g.mode==='nonogram'){board.append(el('span'));g.hints[1].forEach(c=>board.append(el('span','clue',c.join('\n')||'0')));}
  for(let i=0;i<(g.mode==='mahjong'?g.tiles.length:g.n*g.n);i++){
    let b=button('',e=>{if(g.mode!=='flow'||e.detail===0)tap(i);},'tile'),desc='';
    if(numberMode(g.mode)){
      const v=g.values[i];b.classList.add('digit-cell');b.textContent=v>0?String(v):'';
      if(v<0){
        b.classList.add('sum-block');for(const c of g.constraints){const step=c.ids[1]-c.ids[0];if(c.ids[0]-step===i)b.append(el('small','',`${step===1?'→':'↓'}${c.total}`));}
        b.disabled=true;desc=b.textContent||'Bloque';
      }else{
        if(g.given[i]){b.classList.add('given');b.disabled=true;}
        if(i===active)b.classList.add('cursor');desc=v?`${v}${g.given[i]?' fijo':''}`:'Vacía';
        if(g.mode==='sudoku'){if(i%3===0)b.classList.add('west');if((i/9|0)%3===0)b.classList.add('north');}
        if(g.mode==='kenken'){const c=g.constraints.find(c=>c.ids.includes(i));if(c.ids[0]===i)b.prepend(el('small','cage',`${c.total}${c.op==='='?'':c.op}`));
          for(const [delta,side] of [[-1,'west'],[1,'east'],[-g.n,'north'],[g.n,'south']])if(!neighbors(i,g.n).includes(i+delta)||!c.ids.includes(i+delta))b.classList.add(side);
          desc+=`. Zona ${c.total}${c.op}`;}
      }
    }else if(mergeMode(g.mode)){
      const v=g.cells[i];b.classList.add('number-tile');b.style.setProperty('--tone',v?String(Math.min(78,40+Math.log2(v)*4))+'%':'22%');b.textContent=v||'';desc=v?String(v):'Vacía';b.tabIndex=-1;
    }else if(g.mode==='mahjong'){
      const t=g.tiles[i];if(t.gone)continue;b.classList.add('stone');b.textContent=tileFace(t.face);b.disabled=!mahjongFree(g,i);
      b.style.gridColumn=t.x+1;b.style.gridRow=t.y+1;b.style.zIndex=t.z+1;b.style.setProperty('--z',t.z);if(active===i)b.classList.add('cursor');desc=`Ficha ${b.textContent}, capa ${t.z+1}`;
    }else if(g.mode==='nonogram'){
      if(i%g.n===0)board.append(el('span','clue rowclue',g.hints[0][i/g.n].join(' ')||'0'));
      b.classList.add('paper');if(i%g.n===5)b.classList.add('guide');if(g.marks[i]===1)b.classList.add('filled');if(g.marks[i]===2)b.textContent='×';if(g.marks[i]===3)b.classList.add('doubt');desc=['Vacía','Llena','Marcada','Dudosa'][g.marks[i]];
    }else if(g.mode==='mines'){
      b.classList.add('mine');if(g.open[i]){const c=mineCount(g,i);b.dataset.count=c;b.classList.add('open');b.textContent=c||'';desc=`Descubierta, ${c} minas vecinas`;}
      else if(g.status==='lost'&&g.bombs[i]){b.textContent='✹';b.classList.add('hit');desc='Mina';}
      else if(g.flags[i]){b.textContent='⚑';b.classList.add('flag');desc='Bandera';}else desc='Cubierta';
    }else if(g.mode==='lights'){
      b.classList.add('lamp');if(g.lamps[i])b.classList.add('lit');desc=g.lamps[i]?'Encendida':'Apagada';b.setAttribute('aria-pressed',String(!!g.lamps[i]));
    }else if(g.mode==='flow'){
      const end=g.pairs.findIndex(p=>p.includes(i)),k=g.paths.findIndex(p=>p.includes(i));b.classList.add('flow');desc='Vacía';
      if(k>=0||end>=0){const color=k>=0?k:end;b.style.setProperty('--line',colors[color]);desc=(end>=0?'Extremo ':'Línea ')+String.fromCharCode(65+color);}
      if(k>=0){const path=g.paths[k],idx=path.indexOf(i);b.append(el('span','strand dot'));for(const j of [path[idx-1],path[idx+1]])if(j!==undefined)b.append(el('span','strand '+({'1':'e','-1':'w',[g.n]:'s',[-g.n]:'n'}[j-i])));}
      if(end>=0){b.append(el('b','',String.fromCharCode(65+end)));if(end===active)b.classList.add('active');}
    }else{
      if(g.walls[i]){b.classList.add('wall');b.disabled=true;desc='Muro';}
      else{b.classList.add('floor');if(g.goals.includes(i))b.textContent='◇';if(g.boxes.includes(i))b.classList.add('crate');if(g.goals.includes(i)&&g.boxes.includes(i))b.classList.add('parked');if(g.player===i)b.classList.add('worker');desc=g.player===i?'Jugador':g.boxes.includes(i)?'Caja':'Suelo';if(g.goals.includes(i))desc+=' en objetivo';}
    }
    b.dataset.i=i;b.setAttribute('aria-label',g.mode==='mahjong'?desc:`Fila ${Math.floor(i/g.n)+1}, columna ${i%g.n+1}: ${desc}`);board.append(b);
  }
  tools(g);$('undo').disabled=!session().history.length;
  const progress={nonogram:'Usa los grupos de las pistas.',mines:g.mode==='mines'?`Banderas: ${g.flags.filter(Boolean).length} / ${g.total}`:'',lights:g.mode==='lights'?`Luces encendidas: ${g.lamps.filter(Boolean).length}`:'',flow:g.mode==='flow'?`Líneas completas: ${g.paths.filter((p,k)=>p.length>1&&g.pairs[k].includes(p.at(-1))).length} / ${g.pairs.length}`:'',soko:'Camina o empuja una caja.'};
  if(numberMode(g.mode))progress[g.mode]=active<0?'Elige una casilla y luego una cifra.':'Elige una cifra o toca otra casilla.';
  if(mergeMode(g.mode))progress[g.mode]=`Objetivo: ${g.target} · Puntos: ${g.score}`+(g.mode==='threes'?` · Siguiente: ${g.next}`:'');
  if(g.mode==='mahjong'){const free=g.tiles.filter((_,i)=>mahjongFree(g,i));progress.mahjong=free.some((t,j)=>free.slice(j+1).some(u=>u.face===t.face))?`Fichas restantes: ${g.tiles.filter(t=>!t.gone).length}`:'Sin parejas libres. Prueba Deshacer.';}
  $('status').textContent=!saveOK?'No se pudo guardar en este dispositivo.':solved?`¡Resuelto! Completaste ${title} en dificultad ${levels[g.d].toLowerCase()}.`:g.status==='lost'?(g.mode==='mines'?'¡Mina!':'Sin movimientos.')+' Puedes deshacer o empezar de nuevo.':note||progress[g.mode];
}
save();render();
