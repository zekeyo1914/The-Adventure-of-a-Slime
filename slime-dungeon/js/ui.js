// ===== UI: HUD, title screen, name entry, settings, pause menu, game over =====
const MS=['menu','name','settings']; // states drawn over the dimmed world with the title music
const ITEMS={menu:['PLAY','LOAD GAME','SETTINGS'],settings:['MUSIC','SFX','BACK'],pause:['RESUME','MUSIC','SFX','TO LOBBY','QUIT TO MENU'],over:['TO LOBBY','MENU']};
let NAME='Slimey',sel=0,nameBuf='',overAt=0,BEST={floor:0,score:0};
try{const s=JSON.parse(localStorage.getItem('slimeDungeon')||'{}');
 if(s.name)NAME=s.name;['music','sfx'].forEach(k=>{if(typeof s[k]==='number')ST[k]=s[k]});
 if(s.best)BEST=Object.assign(BEST,s.best);if(s.meta)META=Object.assign({done:{},active:{},story:{}},s.meta);
 STASH=Array.isArray(s.stash)?s.stash.filter(x=>x&&ITEM[x.id]&&x.n>0):[{id:'flask',n:2},{id:'bomb',n:3},{id:'elixir',n:1}]}catch(e){}
function save(){try{localStorage.setItem('slimeDungeon',JSON.stringify({name:NAME,music:ST.music,sfx:ST.sfx,best:BEST,stash:STASH,meta:META}))}catch(e){}}

// ---------- HUD ----------
function hud(){
 // hearts (wrap every 10) + Stardew-style energy bar
 const kk=Math.min(1,uiDt*10);P.hpD=P.hpD===undefined?P.hp:P.hpD+(P.hp-P.hpD)*kk;P.enD=P.enD===undefined?P.en:P.en<P.enD&&P.enD-P.en>40?P.en:P.enD+(P.en-P.enD)*kk;
 for(let i=0;i<P.maxHP;i++){const x=6+(i%10)*11,y=5+((i/10)|0)*11,f=clamp(P.hpD-i,0,1);
  R('#000',x-1,y,10,9);R('#422',x,y+1,8,7);if(f>.02){R('#e33',x,y+1,Math.max(1,Math.round(8*f)),7);if(f>.6)R('#f99',x+1,y+2,2,2)}}
 const ey=6+Math.ceil(P.maxHP/10)*11;
 R('#000',5,ey,52,8);R('#531',6,ey+1,50,6);R(P.en>=CFG.dodgeCost?'#6d3':'#8a4',6,ey+1,50*clamp(P.enD,0,100)/100,6);
 if(P.key){R('#fd3',62,ey,5,5);R('#210',63,ey+1,3,3);R('#fd3',66,ey+2,6,2);R('#fd3',70,ey+3,2,3)} // key icon
 P.goldD=P.goldD===undefined?P.gold:P.goldD+(P.gold-P.goldD)*kk;
 txt(inLobby?'LOBBY':'FLOOR '+floor,6,ey+22,'#bff');txt('SCORE '+score,6,ey+34,'#9ab');
 R('#a80',6,ey+39,8,8);R('#fd3',7,ey+40,6,6);R('#fff8',8,ey+41,2,2);txt(''+Math.round(P.goldD),18,ey+47,'#fd3'); // coin wallet
 txt(NAME,6,ey+59,'#cfc');drawStatus(6,ey+67);drawHotbar();questHud();
 // minimap
 const mx=W-MW-4;if(!inLobby){R('#000',mx-1,3,MW+2,MH+2);
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(seen[y*MW+x]){const v=map[y*MW+x];
  R(v===1?'#334':v===2?'#2a8':v===4?'#fd3':v===8?'#f80':'#887',mx+x,4+y,1,1)}
 R('#6f6',mx+(P.x/T|0),4+(P.y/T|0),2,2);
 if(merchant&&seen[(merchant.y/T|0)*MW+(merchant.x/T|0)])R('#fd3',mx+(merchant.x/T|0),4+(merchant.y/T|0),2,2);
 ents.forEach(e=>{if(!e.dead&&seen[(e.y/T|0)*MW+(e.x/T|0)])R(e.k==='boss'?'#5ff':'#f44',mx+(e.x/T|0),4+(e.y/T|0),e.k==='boss'?2:1,e.k==='boss'?2:1)})}
 // gargoyle health bar
 const b=ents.find(e=>e.k==='boss'&&e.st!=='statue'&&!e.dead);
 if(b){R('#000',W/2-61,10,122,9);R('#244',W/2-60,11,120,7);R('#5ff',W/2-60,11,120*Math.max(0,b.hp)/b.maxHP,7);txt('GARGOYLE',W/2,28,'#bff',7,'center')}
 // banner messages (floor intro, pickups, door/stairs hints)
 if(notice.t>0){g.globalAlpha=Math.min(1,notice.t*2);const slide=-6*Math.max(0,1-(2.4-notice.t)*6); // slides down into place
  txt(notice.s,W/2,(b?44:30)+Math.round(slide),'#ff6',8,'center');g.globalAlpha=1}}

// ---------- menu navigation ----------
const IY=i=>({menu:H/2+2+i*20,settings:H/2-14+i*22,pause:H/2-26+i*20,over:H/2+44+i*18})[state]+0;
const isSlider=l=>l==='MUSIC'||l==='SFX';
function pick(i){const l=ITEMS[state][i];S.pick();
 if(state==='menu'){if(l==='PLAY'){state='name';nameBuf=NAME}else if(l==='LOAD GAME')openSave('menu');else{state='settings';sel=0}}
 else if(state==='settings'){if(l==='BACK'){state='menu';sel=2;save()}}
 else if(state==='pause'){if(l==='RESUME')state='play';else if(l==='TO LOBBY')retreat();else if(l==='QUIT TO MENU'){state='menu';sel=0;save()}}
 else if(state==='over'){if(l==='TO LOBBY')newGame();else{state='menu';sel=0}}}
function adj(d){const l=(ITEMS[state]||[])[sel];if(!isSlider(l))return;
 const k=l.toLowerCase();ST[k]=Math.max(0,Math.min(1,Math.round((ST[k]+d*.1)*10)/10));save();S.hop()}
function startRun(){NAME=(nameBuf.trim()||'Slimey');save();newGame()}
const overLocked=()=>state==='over'&&performance.now()-overAt<800; // stops button-mashing from skipping the game over screen

// Returns true when the key was consumed by a menu.
function menuKey(e){const c=e.code,it=ITEMS[state];
 if(state==='bag')return bagKey(e);
 if(state==='shop')return shopKey(e);
 if(state==='stash')return stashKey(e);
 if(state==='talk')return talkKey(e);
 if(state==='save')return saveKey(e);
 if(state==='name'){
  if(c==='Enter'){if(!e.repeat)startRun()}
  else if(c==='Escape'){state='menu';sel=0}
  else if(c==='Backspace')nameBuf=nameBuf.slice(0,-1);
  else if(e.key&&e.key.length===1&&nameBuf.length<10&&/[\w \-!?]/.test(e.key))nameBuf+=e.key;
  return true}
 if(state==='pause'&&c==='KeyQ'){state='menu';sel=0;save();return true}
 if(!it)return false;
 if(overLocked())return true;
 if(c==='ArrowUp'||c==='KeyW')sel=(sel+it.length-1)%it.length;
 else if(c==='ArrowDown'||c==='KeyS')sel=(sel+1)%it.length;
 else if(c==='ArrowLeft'||c==='KeyA')adj(-1);
 else if(c==='ArrowRight'||c==='KeyD')adj(1);
 else if(c==='Enter'||c==='Space'){if(!e.repeat)pick(sel)}
 else if(c==='Escape'&&state==='settings'){state='menu';sel=2;save()}
 else if(c==='Escape'&&state==='over'){state='menu';sel=0}
 else return false;
 return true}

function menuClick(x,y){
 if(state==='bag'){bagClick(x,y);return}
 if(state==='shop'){shopClick(x,y);return}
 if(state==='stash'){stashClick(x,y);return}
 if(state==='talk'){talkClick();return}
 if(state==='save'){saveClick(x,y);return}
 if(state==='name'){if(Math.abs(y-130)<14){const n=prompt('Name your slime',nameBuf);if(n!=null)nameBuf=n.slice(0,10)}else if(y>157)startRun();return}
 if(overLocked())return;
 const it=ITEMS[state];if(!it)return;
 const i=it.findIndex((_,j)=>Math.abs(y-IY(j))<10);if(i<0)return;sel=i;
 if(isSlider(it[i]))adj(x<W/2?-1:1);else pick(i)}

// ---------- menu drawing ----------
const HOV={}; // per-item hover easing 0..1
function drawItems(sz){const cx=W/2,ga=g.globalAlpha;
 ITEMS[state].forEach((l,i)=>{const y=IY(i),on=sel===i,k=state+i;
  const h=HOV[k]=(HOV[k]||0)+((on?1:0)-(HOV[k]||0))*Math.min(1,uiDt*14),c=`rgb(255,255,${255-153*h|0})`;
  if(isSlider(l)){const v=ST[l.toLowerCase()];
   txt(l,cx-110+h*6,y+4,c,8);g.globalAlpha=ga*h;txt('>',cx-126+h*6,y+4,c,8);g.globalAlpha=ga;
   for(let j=0;j<10;j++)R(j<Math.round(v*10)?(h>.5?'#ff6':'#6f6'):'#333',cx-10+j*10,y-4,8,10);
   txt(Math.round(v*100)+'%',cx+104,y+4,c,8)}
  else{txt(l,cx,y+4,c,sz,'center');g.font=sz+'px "Press Start 2P",monospace';const w=g.measureText(l).width/2;
   g.globalAlpha=ga*h;txt('>',cx-w-6-(1-h)*8,y+4,c,sz,'right');txt('<',cx+w+6+(1-h)*8,y+4,c,sz,'left');g.globalAlpha=ga}})}

// Mouse hover picks the menu entry / bag slot under the cursor.
function menuHover(x,y){
 if(state==='shop'){const i=shopRowAt(x,y);if(i>=0)shopSel=i;C.style.cursor=i>=0?'pointer':'default';return}
 if(state==='save'){saveHover(x,y);return}
 if(state==='stash'){const h=slotAtStash(x,y);if(h)stSel=h;C.style.cursor=h?'pointer':'default';return}
 if(state==='bag'){const i=bagSlotAt(x,y);if(i>=0)bagSel=i;C.style.cursor=i>=0?'pointer':'default';return}
 const it=ITEMS[state];if(!it||overLocked()){C.style.cursor='default';return}
 const i=it.findIndex((_,j)=>Math.abs(y-IY(j))<10);C.style.cursor=i>=0?'pointer':'default';if(i>=0)sel=i}

function drawMenu(){g.fillStyle='rgba(0,0,0,.65)';g.fillRect(0,0,W,H);
 const b=Math.sin(t*3)*2,cx=W/2;
 txt(CFG.title,cx,36,'#6f6',14,'center');
 if(IMG.slime){const hv=(Math.sin(t*2)+1)*3; // the title slime hovers; its shadow shrinks as it rises
  shadow(cx,93,15-hv*1.1);blitFrame('slime','idle',t*ASSETS.slime.fps*.8,cx,90-Math.round(hv),2,2)}
 else{shadow(cx,76,12);R('#2d7a2f',cx-11,56+b,22,19);R('#4fcf4f',cx-10,55+b,20,18);R('#9cf59c',cx-7,57+b,6,3);R('#111',cx-6,63+b,3,5);R('#111',cx+3,63+b,3,5)}
 if(state==='name'){txt('NAME YOUR SLIME',cx,108,'#bff',10,'center');R('#6f6',cx-72,118,144,24);R('#10131f',cx-71,119,142,22);
  txt(nameBuf+(Math.floor(t*2)%2?'_':' '),cx,135,'#fff',10,'center');
  txt('TYPE A NAME - ENTER TO START',cx,168,'#9ab',7,'center');txt('[ START ]',cx,195,'#ff6',10,'center');txt('ESC BACK',cx,215,'#678',7,'center')}
 else if(state==='settings'){txt('SETTINGS',cx,104,'#bff',10,'center');drawItems(8);txt('LEFT / RIGHT TO ADJUST',cx,H-14,'#678',7,'center')}
 else{drawItems(10);
  if(!A)txt('CLICK OR PRESS ANY KEY FOR SOUND',cx,H-52,'#fd3',7,'center');
  if(BEST.floor)txt('BEST: FLOOR '+BEST.floor+'   $'+BEST.score,cx,H-38,'#fd3',7,'center');
  txt('HERO: '+NAME,cx,H-26,'#9ab',7,'center');txt('SPACE SLAM  J GOO  SHIFT DODGE',cx,H-12,'#678',7,'center')}}

function overlay(a,l1,l2,l3){g.fillStyle=`rgba(0,0,0,${a})`;g.fillRect(0,0,W,H);
 txt(l1,W/2,H/2-20,'#6f6',20,'center');txt(l2,W/2,H/2+8,'#fff',8,'center');if(l3)txt(l3,W/2,H/2+26,'#9ab',8,'center')}
function drawPause(){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,W,H);
 txt('PAUSED',W/2,H/2-52,'#6f6',20,'center');drawItems(8);txt('P / ESC RESUME',W/2,H-14,'#678',7,'center')}
function drawOver(){overlay(.7,'GAME OVER',NAME+'  Floor '+floor+'  Score '+score,BEST.floor?'Best: floor '+BEST.floor+'  $'+BEST.score:'');drawItems(8)}
