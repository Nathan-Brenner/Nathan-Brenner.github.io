(() => {
'use strict';
const $ = id => document.getElementById(id);
const board = $('board');
const links = [...document.querySelectorAll('nav a')];
const games = [
  {
    id:'lamp', title:'Light the <em>Lamp</em>', level:'Warm-up', build:lamp,
    rules:'Trace every groove in one continuous line. You can visit a dot twice, but you can’t retrace a groove.',
    hints:[
      'At each dot you pass through, you need one way in and one way out. Which dots have an extra way out?',
      'Start where the curved base meets the shade. Save the short middle groove until you’ve traced the outside of the shade.'
    ],
    answer:'Start at the left join. Go left, up, across and down. At the right join, cross the short middle groove to the left join. Trace the base back to the right join.',
    solution:[4,5,0,1,2,3,4,6,7,3]
  },
  {
    id:'safe', title:'Crack the <em>Safe</em>', level:'Medium', build:safe,
    rules:'Find four different digits. Each clue tells you how many digits are in place and how many belong in a different spot. The counts are exact.',
    hints:[
      'The first clue rules out four digits. Cross them off in the fourth clue. Only one digit can be in the right spot.',
      'With 8 fixed in third place, there are five candidates for the other three spots. The second clue omits 2, and the third omits 5. Each clue contains only two correct digits, so both missing digits must be in the code.'
    ],
    answer:'8 is third. The clues force 2 and 5 into the code, so the last clue rules out 0. The 5 can’t be first or second, so it goes last. The 2 can’t be first. That leaves 7 as the exact match in the third clue.',
    solution:[7,2,8,5]
  },
  {
    id:'switches', title:'Seven <em>Switches</em>', level:'Tricky', build:switches,
    rules:'Light all 25 bulbs in seven presses. Each press flips that bulb and its neighbors directly above, below, left and right.',
    hints:[
      'Work from the top down. Once you settle on the first row, press directly below each dark bulb in that row. Repeat down the board.',
      'Try pressing just the middle bulb in the top row. Now fix the top row with presses in the second row. Don’t worry if bulbs farther down go dark.'
    ],
    answer:'The rings show the seven switches to press, in any order. Once the top middle switch is pressed, correcting each row from the one below forces all six remaining moves.',
    solution:[2,6,11,12,13,21,23]
  },
  {
    id:'crowns', title:'Eight <em>Crowns</em>', level:'Hard', build:crowns,
    rules:'Place one crown in each row, column and outlined region. Crowns can’t touch, even at a corner. Longer diagonals are fine.',
    hints:[
      'Look at the two narrow regions down the left edge. Each needs its own crown, and together they use up two whole columns.',
      'Only one square in the upper left region lies outside those columns. Put a crown in row 1, column 3. Look at which regions can still use columns 3 and 4 near the bottom.'
    ],
    answer:'The first two columns are reserved for the narrow strips. That forces the top crown into column 3 and the small bottom region into column 4. The winning columns from top to bottom are 3, 5, 8, 1, 7, 2, 6 and 4.',
    solution:[2,12,23,24,38,41,53,59]
  },
  {
    id:'bridges', title:'Island <em>Bridges</em>', level:'Expert', build:bridges,
    rules:'Each island’s number tells you how many lines must touch it. Each line counts at both ends. Connect all the islands in one network without crossing lines.',
    hints:[
      'A 5 with only three neighbors needs a bridge in every direction available to it. Start with the 5 on the left edge.',
      'The 2 directly below that 5 must give at least one bridge to the 5. So the next 2 down can’t send both bridges up. Send one to the right and see which vertical routes that blocks.'
    ],
    answer:'The long horizontal bridge near the bottom blocks two vertical routes. The bottom 1 must connect right, and the bottom 3 sends two bridges to the 5. Check that every island can reach the others.',
    solution:[2,0,2,1,1,1,2,1,1,0,0,2,0,2,0,1,1,2,1,2,1].flatMap((n,i)=>Array(n).fill(i))
  }
];

const storageKey = 'nb-puzzle-table-v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
const states = games.map(g => {
  const state = saved[g.id];
  const limit = {lamp:8, safe:10, switches:25, crowns:64, bridges:21}[g.id];
  const valid = Array.isArray(state?.moves) && state.moves.every(i=>Number.isInteger(i) && i>=0 && i<limit);
  return {moves:valid ? state.moves : [], done:state?.done===true};
});
let game, index, moves, controller, won, hintIndex, preview, timer;
function persist() {
  if (preview) return;
  try { localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(games.map((g,i)=>[g.id,states[i]])))); } catch {}
}
function score() {
  links.forEach((a,i)=>{
    a.classList.toggle('done',states[i].done);
    a.setAttribute('aria-label',a.textContent+(states[i].done?', solved':''));
  });
  $('score').textContent = states.filter(s=>s.done).length+' of 5 solved';
}
function message(text,style='') {
  $('status').textContent=text;
  $('feedback').className=style;
}
function report(label,value,total,note,success,warning=false) {
  won = Boolean(success) && !preview;
  board.classList.toggle('solved',Boolean(success));
  $('measure').textContent=label;
  $('counter').textContent=value+' / '+total;
  $('meter').style.width=Math.min(100,value*100/total)+'%';
  $('undo').disabled=preview || !moves.length;
  $('reset').disabled=preview;
  $('hint').hidden=won;
  $('next').hidden=!won;
  if (won) {
    states[index].done=true;
    score();
    closeTip();
    const target = states.findIndex(s=>!s.done);
    const next = index===games.length-1 && target!==-1 ? target : (index+1)%games.length;
    $('next').href='#'+games[next].id;
    $('next').textContent=next===0 ? 'Lamp ↗' : 'Next →';
    message((target===-1?'All five solved! ':'')+success,'win');
  } else if (preview) {
    message('Solution view. Your moves are saved.');
  } else message(note,warning?'warn':'');
  persist();
}
function choose() {
  index=Math.max(0,games.findIndex(g=>g.id===location.hash.slice(1)));
  game=games[index];
  clearInterval(timer);
  preview=false; won=false; closeTip();
  moves=states[index].moves;
  links.forEach((a,i)=>i===index ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  $('number').textContent='Puzzle 0'+(index+1);
  $('level').textContent=game.level;
  $('title').innerHTML=game.title;
  $('rules').textContent=game.rules;
  $('bridgeExample').hidden=game.id!=='bridges';
  document.title=$('title').textContent+' | The Puzzle Table | Nathan Brenner';
  board.className=game.id;
  board.replaceChildren();
  board.inert=false;
  controller=game.build();
  controller.draw();
  score();
}
function refresh() {
  controller.clear?.();
  controller.draw();
}
function undo() {
  if (preview || !moves.length) return;
  moves.pop();
  refresh();
}
function reset() {
  if (preview) return;
  moves.length=0;
  closeTip();
  refresh();
}
function closeTip() {
  $('tip').hidden=true;
  $('hint').setAttribute('aria-expanded','false');
  hintIndex=-1;
  if (preview) {
    clearInterval(timer);
    preview=false;
    board.inert=false;
    moves=states[index].moves;
    refresh();
  }
}
function showTip() {
  if (preview) return closeTip();
  hintIndex++;
  preview=hintIndex===game.hints.length;
  $('tip').hidden=false;
  $('hint').setAttribute('aria-expanded','true');
  $('tipTitle').textContent=preview?'Solution':'Hint '+(hintIndex+1)+' of '+game.hints.length;
  $('tipText').textContent=preview?game.answer:game.hints[hintIndex];
  $('more').textContent=preview?'Back to my puzzle':hintIndex===game.hints.length-1?'Show solution':'Next hint';
  if (preview) {
    board.inert=true;
    moves=game.solution.slice();
    if (game.id==='lamp' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      moves.length=1;
      timer=setInterval(()=>{
        moves.push(game.solution[moves.length]);
        controller.draw();
        if(moves.length===game.solution.length) clearInterval(timer);
      },450);
    }
    refresh();
    if (board.getBoundingClientRect().top<0) board.scrollIntoView({block:'start'});
  } else if ($('tip').getBoundingClientRect().bottom>innerHeight) $('tip').scrollIntoView({block:'nearest'});
}
$('undo').onclick=undo;
$('reset').onclick=reset;
$('hint').onclick=()=>$('tip').hidden?showTip():closeTip();
$('dismiss').onclick=()=>{closeTip();$('hint').focus()};
$('more').onclick=showTip;
window.addEventListener('hashchange',()=>{choose();window.scrollTo(0,0)});
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  if(e.key==='Escape') return closeTip();
  if(preview) return;
  if(e.key==='Backspace') { e.preventDefault();undo();return; }
  controller.key?.(e);
});

function makeButton(parent, name, action) {
  const b=document.createElement('button');
  b.setAttribute('aria-label',name);
  b.onclick=action;
  parent.append(b);
  return b;
}
// Arrow keys move between cells without requiring a long sequence of Tab stops.
function gridKeys(cells,columns) {
  const steps={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns};
  cells.forEach((b,i)=>{
    b.tabIndex=i? -1:0;
    b.onfocus=()=>cells.forEach(c=>c.tabIndex=c===b?0:-1);
    b.onkeydown=e=>{
      if(!(e.key in steps)) return;
      e.preventDefault();
      cells[i+steps[e.key]]?.focus();
    };
  });
}
const position=(i,n)=>'Row '+(Math.floor(i/n)+1)+', column '+(i%n+1);

function safe() {
  const clues=[['1639',0,0],['5704',0,2],['7042',1,1],['9186',1,0],['2508',0,3]];
  board.innerHTML='<div class="code" aria-label="Your code"><span></span><span></span><span></span><span></span></div>'+
    '<table aria-label="Safe clues"><thead><tr><th>Clue</th><th>In place</th><th>Misplaced</th></tr></thead><tbody>'+
    clues.map(([code,right,other])=>'<tr><th scope="row">'+code+'</th><td>'+right+'</td><td>'+other+'</td></tr>').join('')+
    '</tbody></table><div class="keys"></div>';
  const slots=[...board.querySelectorAll('.code span')], rows=board.querySelectorAll('tbody tr');
  const keys=Array.from({length:10},(_,i)=>{
    const b=makeButton(board.lastChild,String(i),()=>add(i));
    b.textContent=i;
    return b;
  });
  gridKeys(keys,5);
  function add(i) {
    if(won||preview) return;
    if(moves.length===4) moves.length=0;
    if(moves.includes(i)) return message('Each digit can appear only once.','warn');
    moves.push(i); draw();
  }
  function draw() {
    slots.forEach((s,i)=>{
      s.textContent=moves[i]??'·';
      s.classList.toggle('current',i===moves.length);
    });
    keys.forEach((b,i)=>b.classList.toggle('picked',moves.includes(i)));
    const fail=moves.length===4 ? clues.findIndex(([code,right,other])=>{
      const exact=moves.filter((d,i)=>+code[i]===d).length;
      const present=moves.filter(d=>code.includes(d)).length;
      return exact!==right || present-exact!==other;
    }) : -1;
    rows.forEach((r,i)=>r.classList.toggle('bad',i===fail));
    report('Digits entered',moves.length,4,fail<0?'Tap or type four digits to test your code.':'Clue '+(fail+1)+' doesn’t fit. Undo or type a new code.',
      moves.length===4 && fail<0 && 'Safe unlocked. All five clues match.',fail>=0);
  }
  return {draw,key:e=>{if(/^[0-9]$/.test(e.key)) add(Number(e.key));}};
}

function switches() {
  const start=[0,1,4,6,9,13,15,16,18,19,22];
  const cells=Array.from({length:25},(_,i)=>makeButton(board,position(i,5),()=>{
    if(won||preview||moves.length>=7) return;
    moves.push(i); draw();
  }));
  gridKeys(cells,5);
  const adjacent=(i,j)=>Math.abs(i%5-j%5)+Math.abs(Math.floor(i/5)-Math.floor(j/5))<=1;
  function draw() {
    let count=0;
    cells.forEach((b,i)=>{
      const on=moves.reduce((v,j)=>adjacent(i,j)?!v:v,start.includes(i));
      count+=Number(on);
      b.classList.toggle('on',on);
      b.classList.toggle('last',preview?moves.includes(i):moves.at(-1)===i);
      b.setAttribute('aria-pressed',on);
    });
    const stuck=moves.length===7 && count!==25;
    report('Presses used',moves.length,7,count+' of 25 lit. '+(stuck?'Out of presses. Undo or reset.':'Tap a bulb to flip the lights.'),
      count===25 && 'All 25 lit in seven presses!',stuck);
  }
  return {draw};
}

function crowns() {
  const map=['00011222','00111222','01114442','31164422','35166444','35764446','35766646','35776666'].join('');
  const colors=['#efbb85','#a6ceea','#e7aebc','#a4d5b6','#c9b6e8','#f9e197','#94d4d5','#e8e0c7'];
  const icon='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 22 3 9l8 6 5-10 5 10 8-6-3 13zm1 4h18"/><circle cx="3" cy="8" r="1.35"/><circle cx="16" cy="5" r="1.35"/><circle cx="29" cy="8" r="1.35"/></svg>';
  const cells=Array.from(map,(r,i)=>{
    const b=makeButton(board,'',()=>{if(!won&&!preview){moves.push(i);draw()}});
    b.style.setProperty('--color',colors[r]);
    b.style.borderTopWidth=i<8||map[i-8]!==r?'2px':'0';
    b.style.borderLeftWidth=i%8===0||map[i-1]!==r?'2px':'0';
    b.style.borderRightWidth=i%8===7?'2px':'0';
    b.style.borderBottomWidth=i>=56?'2px':'0';
    return b;
  });
  gridKeys(cells,8);
  function draw() {
    const state=Array(64).fill(0);
    moves.forEach(i=>state[i]=(state[i]+1)%3);
    const placed=cells.map((_,i)=>i).filter(i=>state[i]===1);
    const conflict=placed.filter(i=>placed.some(j=>i!==j && (map[i]===map[j] || i%8===j%8 ||
      (i>>3)===(j>>3) || (Math.abs(i%8-j%8)===1 && Math.abs((i>>3)-(j>>3))===1))));
    cells.forEach((b,i)=>{
      const wrong=conflict.includes(i);
      b.className=wrong?'wrong':state[i]===2?'mark':'';
      b.innerHTML=state[i]===1?icon:state[i]===2?'×':'';
      b.setAttribute('aria-label',position(i,8)+', region '+(+map[i]+1)+', '+['empty','crown','excluded'][state[i]]+(wrong?', conflict':''));
    });
    report('Crowns placed',placed.length,8,conflict.length?'The red crowns conflict. Tap one to change it.':'Tap a square to cycle through crown, × and empty.',
      !conflict.length && placed.length===8 && 'Eight crowns, each with its own territory.',conflict.length);
  }
  return {draw};
}

function bridges() {
  const dots=[[0,0,2],[4,0,3],[8,0,2],[0,2,5],[2,2,3],[0,4,2],[2,4,3],[4,4,6],[6,4,2],[8,5,2],[0,6,2],[6,6,3],[2,8,1],[4,8,3],[6,8,5],[8,8,2]];
  // Islands are in reading order. Only the next island below or to the right is visible.
  const edges=[];
  dots.forEach((p,i)=>[0,1].forEach(axis=>{
    const j=dots.findIndex((q,k)=>k>i && p[axis]===q[axis]);
    if(j!==-1) edges.push([i,j]);
  }));
  const xy=v=>28+43*v;
  const across=([i,j])=>dots[i][1]===dots[j][1];
  function crosses(e,f) {
    if(across(e)===across(f)) return false;
    const [[l,r],[t,b]]=across(e)?[e,f]:[f,e];
    return dots[l][0]<dots[t][0] && dots[t][0]<dots[r][0] &&
      dots[t][1]<dots[l][1] && dots[l][1]<dots[b][1];
  }
  board.innerHTML='<svg viewBox="0 0 400 400" aria-hidden="true"><defs>'+
    '<pattern id="wave" width="86" height="86" patternUnits="userSpaceOnUse"><path d="M12 59q4 4 8 0 4 4 8 0 4 4 8 0M65 18q4 4 8 0 4 4 8 0" stroke="#b0ebde" opacity=".22" fill="none" stroke-width="1.6" stroke-linecap="round"/></pattern>'+
    '</defs><rect x="5" y="5" width="390" height="390" rx="16" fill="url(#wave)" stroke="#b1ede23d"/><g id="spans"></g></svg>';
  let selected=-1, values=[];
  const islands=dots.map(([x,y],i)=>{
    const b=makeButton(board,'',()=>select(i));
    b.style.left=xy(x)/4+'%';
    b.style.top=xy(y)/4+'%';
    return b;
  });
  function select(i) {
    if(won||preview) return;
    if(selected<0 || selected===i) {
      selected=selected===i?-1:i;
    } else {
      const k=edges.findIndex(e=>e.includes(i)&&e.includes(selected));
      if(k<0) return message('Choose the next island in the same row or column.','warn');
      if(values[k]===0 && edges.some((e,j)=>values[j] && crosses(e,edges[k])))
        return message('That bridge would cross another. Pick a different island.','warn');
      moves.push(k);
      selected=-1;
    }
    draw();
  }
  function draw() {
    values=edges.map(()=>0);
    moves.forEach(k=>values[k]=(values[k]+1)%3);
    const degree=dots.map(()=>0), seen=new Set([0]);
    let spans='';
    edges.forEach(([a,b],i)=>{
      const count=values[i];
      degree[a]+=count; degree[b]+=count;
      const [x,y]=dots[a], [u,v]=dots[b];
      for(const d of count===2?[-5,5]:count===1?[0]:[]) {
        const dx=x===u?d:0,dy=y===v?d:0;
        const path='M'+(xy(x)+dx)+' '+(xy(y)+dy)+' L'+(xy(u)+dx)+' '+(xy(v)+dy);
        spans+='<path d="'+path+'" stroke="#092e36" stroke-width="7"/><path d="'+path+'" stroke="#ffd67f" stroke-width="4.5"/>';
      }
    });
    $('spans').innerHTML=spans;
    let complete=0, over=false;
    islands.forEach((b,i)=>{
      const [x,y,target]=dots[i];
      if(degree[i]===target) complete++;
      if(degree[i]>target) over=true;
      b.textContent=target;
      b.className=degree[i]===target?'full':degree[i]>target?'over':'';
      b.classList.toggle('selected',selected===i);
      b.setAttribute('aria-pressed',selected===i);
      b.setAttribute('aria-label',position(y*9+x,9)+', '+degree[i]+' of '+target+' bridges');
    });
    // The local totals alone also admit a disconnected layout.
    for(const i of seen) edges.forEach(([a,b],k)=>{
      if(values[k] && (i===a||i===b)) seen.add(i===a?b:a);
    });
    const isolated=complete===dots.length && seen.size!==dots.length;
    let status='Tap two neighboring islands in a row or column. Repeat the pair to add a second line, then again to remove both.';
    if(selected!==-1) {
      const target=dots[selected][2], count=degree[selected], left=target-count;
      const need=left>0?left+' more needed':left===0?'total reached':(-left)+' too many';
      status=count+' of '+target+(target===1?' line, ':' lines, ')+need+'. Tap the next island up, down, left or right.';
    } else if(over) {
      status='Coral islands have too many lines. Repeat a pair to change it.';
    } else if(isolated) {
      status='All totals match, but there are separate groups. Link them together.';
    } else if(moves.length) {
      const count=values[moves.at(-1)];
      if(count===1) status='Tap the same pair again to add a second line. Green means an island has the right total.';
      if(count===2) status='A double bridge adds two lines at each end. Tap the same pair again to remove both.';
    }
    report('Islands with the right total',complete,dots.length,status,
      !isolated && complete===dots.length && 'All 16 islands connected in one network!',selected===-1 && (over||isolated));
  }
  return {draw,clear:()=>selected=-1};
}

function lamp() {
  const dots=[[134,48],[266,48],[338,208],[232,208],[168,208],[62,208],[152,380],[248,380]];
  const names=['Top left','Top right','Right corner','Right join','Left join','Left corner','Bottom left','Bottom right'];
  const paths=[
    [0,1,'M134 48H266'],[1,2,'M266 48 338 208'],[2,3,'M338 208H232'],
    [3,4,'M232 208H168'],[4,5,'M168 208H62'],[5,0,'M62 208 134 48'],
    [4,6,'M168 208C168 252 80 224 80 306C80 352 108 380 152 380'],
    [6,7,'M152 380H248'],
    [7,3,'M248 380C292 380 320 352 320 306C320 224 232 252 232 208']
  ];
  board.innerHTML=`<svg viewBox="0 0 400 428" aria-label="One-stroke lamp" role="group">
  <defs>
    <radialGradient id="brass" cx="32%" cy="22%" r="82%"><stop stop-color="#ffffe9"/><stop offset=".22" stop-color="#fff3c4"/><stop offset=".55" stop-color="#eab658"/><stop offset=".84" stop-color="#b5752a"/><stop offset="1" stop-color="#f9d593"/></radialGradient>
    <radialGradient id="shine"><stop stop-color="#fffbe5"/><stop offset=".42" stop-color="#fff8ab" stop-opacity=".91"/><stop offset="1" stop-color="#ffc326" stop-opacity="0"/></radialGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>
    <filter id="bloom" filterUnits="userSpaceOnUse" x="0" y="0" width="400" height="428"><feGaussianBlur stdDeviation="6"/></filter>
    <g id="screw"><circle cy="1" r="5.2" fill="#fff4bf" opacity=".65"/><circle r="5.1" fill="#684120"/><circle r="4.2" fill="url(#brass)"/><path d="m-2.5 2.5 5-5" stroke="#795123" stroke-width="1.4"/></g>
    <g id="grooves">${paths.map(p=>'<path d="'+p[2]+'"/>').join('')}</g>
  </defs>
  <use href="#screw" x="26" y="26"/><use href="#screw" x="374" y="26"/><use href="#screw" x="26" y="402"/><use href="#screw" x="374" y="402"/>
  <g class="spark">
    <ellipse cx="200" cy="141" rx="205" ry="158" fill="url(#shine)"/>
    <path d="M134 48H266L338 208H62Z" fill="#fff7ad" opacity=".63"/>
    <path d="m80 63-20-17m6 45-30-8m23 36-17 3M320 63l20-17m-6 45 30-8m-23 36 17 3" stroke="#fffcbe" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <use href="#grooves" stroke="#ffedb6" stroke-width="17.5" transform="translate(1 2.5)" filter="url(#soft)"/>
    <use href="#grooves" stroke="#653115" stroke-width="17" opacity=".7"/>
    <use href="#grooves" stroke="#3e1c0d" stroke-width="15"/>
    <use href="#grooves" stroke="#271207" stroke-width="12" transform="translate(.2 -.5)"/>
    <use href="#grooves" stroke="#693819" stroke-width="8.4" transform="translate(1 2)" filter="url(#soft)"/>
    <g id="lit"></g><g id="tipLine"></g>
  </g>
  <g id="studs">${dots.map(([x,y],i)=>`<g class="stud" tabindex="0" role="button" aria-label="${names[i]}" transform="translate(${x} ${y})">
    <circle r="28" fill="transparent"/><circle class="ring" r="17" fill="none"/>
    <circle r="12.2" fill="#49220f" stroke="#fbe0ac" stroke-width="1.6"/>
    <circle class="pin" r="8.9" fill="url(#brass)"/></g>`).join('')}</g>
  </svg>`;
  const svg=board.querySelector('svg'), studs=svg.querySelectorAll('.stud');
  const edges=[...svg.querySelectorAll('#grooves path')].map((p,i)=>{
    const [a,b,d]=paths[i],length=p.getTotalLength(),n=Math.ceil(length/3);
    const samples=Array.from({length:n+1},(_,j)=>p.getPointAtLength(j*length/n));
    return {a,b,d,length,n,samples,i};
  });
  const edgeFor=(a,b)=>edges.find(e=>(e.a===a&&e.b===b)||(e.b===a&&e.a===b));
  const current=()=>moves.at(-1);
  let used, stuck, drag, missed=false;
  function painted(e,part=1,reverse=false) {
    const mask=part===1?'':' stroke-dasharray="'+part*e.length+' '+e.length+'" stroke-dashoffset="'+(reverse?-(1-part)*e.length:0)+'"';
    return '<g'+mask+'><path d="'+e.d+'" stroke="#ffd100" stroke-width="21" filter="url(#bloom)"/>'+
      '<path d="'+e.d+'" stroke="#ffb400" stroke-width="14"/><path d="'+e.d+'" stroke="#ffef26" stroke-width="11"/>'+
      '<path d="'+e.d+'" stroke="#fffdb4" stroke-width="5"/></g>';
  }
  function available() {
    return edges.filter(e=>!used.has(e.i) && (e.a===current()||e.b===current()));
  }
  function draw() {
    used=new Set();
    let lines='';
    for(let k=1;k<moves.length;k++){
      const edge=edgeFor(moves[k-1],moves[k]);
      if(!edge||used.has(edge.i)){moves.length=k;break}
      used.add(edge.i);
      lines+=painted(edge);
    }
    $('lit').innerHTML=lines;
    $('tipLine').replaceChildren();
    const n=used.size;
    stuck=moves.length>0 && n<9 && !available().length;
    studs.forEach((s,i)=>{
      s.classList.toggle('hot',current()===i && n<9);
      s.classList.toggle('used',moves.includes(i));
      s.setAttribute('aria-label',names[i]+(i===current()?', current dot':''));
    });
    const note=stuck?'Dead end. Undo or start again on a new dot.':
      missed?'You lifted early. Start a fresh stroke on any dot.':
      !moves.length?'Drag from a brass dot or tap from dot to dot.':
      drag?.tracing?'Keep tracing without lifting.':'Choose a connected dot along an unlit groove.';
    report('Grooves lit',n,9,note,n===9 && 'Lamp lit! Nine grooves in one unbroken line.',stuck||missed);
  }
  function tap(i) {
    if(preview||won) return;
    if(stuck||missed){moves.length=0;missed=false}
    if(moves.length){
      if(current()===i) return;
      const edge=edgeFor(current(),i);
      if(!edge) return message('Choose a dot connected to the green ring.','warn');
      if(used.has(edge.i)) return message('That groove is already lit. Choose another.','warn');
    }
    moves.push(i);
    draw();
  }
  studs.forEach((s,i)=>{
    s.onclick=e=>{if(e.detail===0) tap(i)};
    s.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(i)}
    };
  });
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  function point(e) {
    const r=svg.getBoundingClientRect();
    return {x:(e.clientX-r.left)*400/r.width,y:(e.clientY-r.top)*428/r.height};
  }
  function nearest(p) {
    return dots.findIndex(([x,y])=>dist(p,{x,y})<=29);
  }
  svg.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || won || preview || drag) return;
    e.preventDefault();
    const p=point(e), i=nearest(p);
    if(i<0) return message('Start at a brass dot.','warn');
    if(stuck || missed){moves.length=0;missed=false}
    const start=moves.length===0;
    drag={id:e.pointerId,last:p,first:p,anchor:i,start,tracing:false,edge:null,step:0};
    svg.setPointerCapture(e.pointerId);
    if(start) tap(i);
  };
  // Walk samples in path order. A fast pointer can pass a junction between events,
  // but a shortcut across the inside of the lamp cannot complete a curve.
  function follow(p) {
    if(stuck||won) return;
    let best=30, next=null;
    for(const e of drag.edge?[drag.edge]:available()) {
      const reverse=e.b===current();
      const lo=Math.max(0,drag.step-6), hi=Math.min(e.n,drag.step+13);
      for(let step=lo;step<=hi;step++) {
        const q=e.samples[reverse?e.n-step:step],d=dist(p,q);
        if(d<best){best=d;next={e,step,reverse}}
      }
    }
    if(!next) return;
    const {e,step,reverse}=next;
    if(step<4 && !drag.edge) return;
    if(step<=2) {
      drag.edge=null;drag.step=0;
      $('tipLine').replaceChildren();
      return;
    }
    drag.edge=e;
    drag.step=step;
    if((e.n-step)*e.length/e.n<=18 && dist(p,e.samples[reverse?0:e.n])<25) {
      drag.edge=null;drag.step=0;
      tap(reverse?e.a:e.b);
    }
  }
  function move(e) {
    if(!drag || drag.id!==e.pointerId || won || stuck) return;
    const p=point(e);
    if(!drag.tracing) {
      if(dist(p,drag.first)<11 || drag.anchor!==current()) return;
      drag.tracing=true;
    }
    const prev=drag.last,steps=Math.ceil(dist(prev,p)/5);
    for(let j=1;j<=steps;j++) follow({x:prev.x+(p.x-prev.x)*j/steps,y:prev.y+(p.y-prev.y)*j/steps});
    drag.last=p;
    if(drag.edge) $('tipLine').innerHTML=painted(drag.edge,drag.step/drag.edge.n,drag.edge.b===current());
  }
  svg.onpointermove=move;
  function end(e) {
    if(!drag||drag.id!==e.pointerId) return;
    if(e.type==='pointerup') move(e);
    const d=drag;
    drag=null;
    if(won||stuck) return;
    if(d.tracing) {missed=true;draw()}
    else if(!d.start && e.type==='pointerup' && d.anchor===nearest(point(e))) tap(d.anchor);
  }
  svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=end;
  return {draw,clear:()=>{drag=null;missed=false}};
}
choose();
})();
