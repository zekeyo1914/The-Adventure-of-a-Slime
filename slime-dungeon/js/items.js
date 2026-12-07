// ===== ITEMS: the bag, dungeon pickups and what they do =====
// Items are found in chests, crates, enemy drops and lying around in rooms. Walk over one to put it in your bag
// (it stays on the floor if the bag is full). Use them from the bag (Tab / I) or with the 1-8 hotkeys.
// To add an item: give it an ICONS entry (8x8), an ITEM entry (name, desc, use) and a weight in ITEM_W.

// ---------- icons: 8x8 pixel art, one letter per colour, '.' = transparent ----------
const ICONS={
 bomb:{p:{k:'#55556e',K:'#a8a8c8',y:'#c97',o:'#fd3'},d:[
  '......oo','.....y.o','...kky..','..kkkkk.','.kKkkkkk','.kKkkkkk','.kkkkkkk','..kkkkk.']},
 flask:{p:{c:'#a86',g:'#cde',r:'#e33',R:'#f99'},d:[
  '...cc...','...gg...','..gRrg..','.gRrrrg.','.grrrrg.','.grrrrg.','.grrrrg.','..gggg..']},
 elixir:{p:{c:'#a86',g:'#cde',L:'#6d3',l:'#cf9'},d:[
  '..cccc..','...gg...','..gggg..','.gLLLLg.','gLLlLLLg','gLLLLLLg','.gLLLLg.','..gggg..']},
 ward:{p:{s:'#2aa',S:'#5ff',w:'#fff'},d:[
  '.ssssss.','sSSSSSSs','sSwSSSSs','sSwSSSSs','sSSSSSSs','.sSSSSs.','..sSSs..','...ss...']},
 tonic:{p:{y:'#fd3'},d:[
  '....yyyy','...yyy..','..yyy...','.yyyyyy.','...yyy..','..yyy...','..yy....','.y......']},
 oil:{p:{h:'#aaa',b:'#865',f:'#fa3',F:'#ffd'},d:[
  '...hh...','..h..h..','.bbbbbb.','.bffffb.','.bfFFfb.','.bfFFfb.','.bffffb.','.bbbbbb.']},
 scroll:{p:{p:'#a85',P:'#edc',x:'#a33'},d:[
  '.pppppp.','pPPPPPPp','pPxPPxPp','pPPxxPPp','pPxPPPPp','pPPPPxPp','pPPPPPPp','.pppppp.']}};

function drawPix(ic,x,y,s=1){
 for(let j=0;j<ic.d.length;j++)for(let i=0;i<ic.d[j].length;i++){const c=ic.d[j][i];if(c!=='.')R(ic.p[c],x+i*s,y+j*s,s,s)}}
function drawIcon(id,x,y,s=1){const ic=ICONS[id];if(ic)drawPix(ic,x,y,s)}

// ---------- item definitions. use() returns false to refuse (the item is then not consumed) ----------
const ITEM={
 bomb:{name:'BOMB',desc:'Fuse 1.5s. Blasts foes and crates.',use(){
  bombs.push({x:P.x,y:P.y+2,t:CFG.bombFuse});S.fuse();say('BOMB SET - RUN!')}},
 flask:{name:'HEALTH FLASK',desc:'Restores 3 hearts.',use(){
  if(P.hp>=P.maxHP){say('HEARTS ALREADY FULL');return false}
  P.hp=Math.min(P.maxHP,P.hp+CFG.flaskHeal);S.drink();
  fx.push({t:'text',s:'+'+CFG.flaskHeal+' HP',x:P.x,y:P.y-8,a:0,life:.9,c:'#f99'})}},
 elixir:{name:'ENERGY ELIXIR',desc:'Refills all your energy.',use(){
  if(P.en>=99){say('ENERGY ALREADY FULL');return false}
  P.en=100;S.drink();fx.push({t:'text',s:'ENERGY',x:P.x,y:P.y-8,a:0,life:.9,c:'#8f8'})}},
 ward:{name:'WARD CHARM',desc:'Take no damage for 6 seconds.',use(){
  P.shield=CFG.wardTime;S.up();say('WARDED!')}},
 tonic:{name:'HASTE TONIC',desc:'Hop 50% faster for 12 seconds.',use(){
  P.haste=CFG.hasteTime;S.drink();say('HASTE!')}},
 oil:{name:'LANTERN OIL',desc:'Wider light radius for 45 seconds.',use(){
  P.lantern=CFG.lanternTime;S.drink();say('THE DARKNESS RECEDES')}},
 scroll:{name:'MAP SCROLL',desc:'Reveals the whole floor map.',use(){
  seen.fill(1);S.up();say('FLOOR MAPPED')}}};

// Relative drop weights (they just need to be relative to each other).
const ITEM_W=[['bomb',24],['flask',22],['elixir',18],['tonic',12],['ward',10],['oil',8],['scroll',6]];
function rollItem(){let r=Math.random()*ITEM_W.reduce((a,e)=>a+e[1],0);
 for(const e of ITEM_W){if((r-=e[1])<0)return e[0]}return ITEM_W[0][0]}

// ---------- the bag ----------
function canAdd(id){return P.bag.some(s=>s.id===id&&s.n<CFG.bagStack)||P.bag.length<CFG.bagSlots}
function addItem(id){const s=P.bag.find(s=>s.id===id&&s.n<CFG.bagStack);
 if(s)s.n++;else if(P.bag.length<CFG.bagSlots)P.bag.push({id,n:1});else return false;
 return true}
function useSlot(i){const s=P.bag[i];if(!s||(state!=='play'&&state!=='bag'))return false;
 if(ITEM[s.id].use()===false)return false;
 if(--s.n<=0)P.bag.splice(i,1);
 if(state==='bag')state='play'; // using something from the bag drops you straight back into the action
 return true}
function trashSlot(i){const s=P.bag[i];if(!s)return;S.crate();say('DISCARDED '+ITEM[s.id].name);if(--s.n<=0)P.bag.splice(i,1)}
function openBag(){if(state==='play'){state='bag';S.pick()}}
function closeBag(){if(state==='bag')state='play'}

// ---------- bombs ----------
function boom(x,y){const rad=CFG.bombRadius;S.boom();shake=Math.max(shake,5);
 fx.push({t:'boom',x,y,a:0,life:.5,r:rad});
 ents.forEach(e=>{if(e.dead)return;const dd=dist(e,{x,y});
  if(dd<rad+e.r){const m=dd||1;hurtEnemy(e,CFG.bombDmg,(e.x-x)/m,(e.y-y)/m)}});
 breakNear(x,y,rad,3);
 if(dist(P,{x,y})<rad*.5)hurtPlayer(1)} // standing right on top of it hurts (dodging or a ward charm saves you)

function updateBombs(dt){
 bombs.forEach(b=>{b.t-=dt;if(b.t<=0)boom(b.x,b.y)});
 bombs=bombs.filter(b=>b.t>0)}

function drawBomb(b){shadow(b.x,b.y+4,4);
 if(b.t<.7){g.strokeStyle='rgba(255,120,60,.35)';g.beginPath();g.arc(b.x,b.y,CFG.bombRadius,0,6.3);g.stroke()} // blast radius warning
 drawIcon('bomb',b.x-4,b.y-6);
 if(b.t<.7&&Math.floor(t*14)%2)R('rgba(255,90,60,.6)',b.x-3,b.y-3,6,6)}

// ---------- HUD bits: hotbar along the bottom, active effects under the player name ----------
function drawHotbar(){const n=CFG.bagSlots,sw=18,x0=(W-n*sw)>>1,y=H-21;
 for(let i=0;i<n;i++){const x=x0+i*sw,s=P.bag[i];
  R('#000',x,y,17,17);R(s?'#232a40':'#12141f',x+1,y+1,15,15);
  if(s){drawIcon(s.id,x+4,y+3);if(s.n>1)txt(''+s.n,x+16,y+16,'#fff',6,'right')}}
 txt('TAB',x0-4,y+12,'#678',6,'right')}

function drawStatus(x,y){
 [['ward','shield'],['tonic','haste'],['oil','lantern']].forEach(([id,k])=>{
  if(P[k]>0){drawIcon(id,x,y);txt(Math.ceil(P[k])+'s',x+11,y+8,'#bff',6);y+=11}})}

// ---------- the bag screen ----------
const BAG={cols:4,cw:52,ch:40,gap:4};
BAG.rows=Math.ceil(CFG.bagSlots/BAG.cols);
BAG.gw=BAG.cols*BAG.cw+(BAG.cols-1)*BAG.gap;BAG.gh=BAG.rows*BAG.ch+(BAG.rows-1)*BAG.gap;
BAG.px=((W-BAG.gw)>>1)-14;BAG.pw=BAG.gw+28;BAG.py=40;BAG.x0=BAG.px+14;BAG.y0=BAG.py+30;BAG.ph=BAG.gh+30+62;
const bagSlotPos=i=>({x:BAG.x0+(i%BAG.cols)*(BAG.cw+BAG.gap),y:BAG.y0+((i/BAG.cols)|0)*(BAG.ch+BAG.gap)});
function bagSlotAt(x,y){for(let i=0;i<CFG.bagSlots;i++){const p=bagSlotPos(i);
 if(x>=p.x&&x<p.x+BAG.cw&&y>=p.y&&y<p.y+BAG.ch)return i}return -1}
const inBagPanel=(x,y)=>x>=BAG.px&&x<BAG.px+BAG.pw&&y>=BAG.py&&y<BAG.py+BAG.ph;

function bagKey(e){const c=e.code,n=CFG.bagSlots,cols=BAG.cols;
 if(c==='Tab'||c==='KeyI'||c==='KeyB'||c==='Escape'){if(!e.repeat)closeBag()}
 else if(c==='ArrowLeft'||c==='KeyA')bagSel=(bagSel+n-1)%n;
 else if(c==='ArrowRight'||c==='KeyD')bagSel=(bagSel+1)%n;
 else if(c==='ArrowUp'||c==='KeyW')bagSel=(bagSel+n-cols)%n;
 else if(c==='ArrowDown'||c==='KeyS')bagSel=(bagSel+cols)%n;
 else if(c==='Enter'||c==='Space'||c==='KeyE'){if(!e.repeat)useSlot(bagSel)}
 else if(c==='KeyX'||c==='Delete'||c==='Backspace'){if(!e.repeat)trashSlot(bagSel)}
 return true}

function bagClick(x,y){const i=bagSlotAt(x,y);
 if(i<0){if(!inBagPanel(x,y))closeBag();return}
 if(bagSel===i&&P.bag[i])useSlot(i);else bagSel=i}

function drawBag(){
 const e=1-Math.pow(1-bagT,3),cy=BAG.py+BAG.ph/2; // ease-out: the panel fades and scales in
 g.fillStyle=`rgba(0,0,0,${.6*e})`;g.fillRect(0,0,W,H);
 g.save();g.translate(W/2,cy);g.scale(.92+.08*e,.92+.08*e);g.translate(-W/2,-cy);g.globalAlpha=e;
 R('#000',BAG.px-1,BAG.py-1,BAG.pw+2,BAG.ph+2);R('#6f6',BAG.px,BAG.py,BAG.pw,BAG.ph);R('#141828',BAG.px+1,BAG.py+1,BAG.pw-2,BAG.ph-2);
 txt('BAG',BAG.px+10,BAG.py+18,'#6f6',10);
 txt(P.bag.length+'/'+CFG.bagSlots,BAG.px+BAG.pw-10,BAG.py+18,'#9ab',7,'right');
 for(let i=0;i<CFG.bagSlots;i++){const p=bagSlotPos(i),s=P.bag[i],on=i===bagSel;
  R('#000',p.x,p.y,BAG.cw,BAG.ch);R(s?'#232a40':'#0d0f19',p.x+1,p.y+1,BAG.cw-2,BAG.ch-2);
  if(i<9)txt(''+(i+1),p.x+4,p.y+9,'#567',6);
  if(s){drawIcon(s.id,p.x+((BAG.cw-24)>>1),p.y+((BAG.ch-24)>>1)-2,3);
   if(s.n>1)txt('x'+s.n,p.x+BAG.cw-4,p.y+BAG.ch-5,'#fff',7,'right')}}
 // the selection frame glides between slots
 const tp=bagSlotPos(bagSel);if(!bagCur)bagCur={x:tp.x,y:tp.y};const kk=Math.min(1,uiDt*18);bagCur.x+=(tp.x-bagCur.x)*kk;bagCur.y+=(tp.y-bagCur.y)*kk;
 R('#ff6',bagCur.x,bagCur.y,BAG.cw,1);R('#ff6',bagCur.x,bagCur.y+BAG.ch-1,BAG.cw,1);R('#ff6',bagCur.x,bagCur.y,1,BAG.ch);R('#ff6',bagCur.x+BAG.cw-1,bagCur.y,1,BAG.ch);
 const s=P.bag[bagSel],cx=W/2,iy=BAG.y0+BAG.gh+16;
 txt(s?ITEM[s.id].name:'EMPTY',cx,iy,s?'#ff6':'#567',8,'center');
 txt(s?ITEM[s.id].desc:'Find items in chests, crates and rooms.',cx,iy+14,'#bcd',6,'center');
 txt('ENTER USE   X DISCARD   TAB CLOSE',cx,iy+30,'#678',6,'center');
 g.restore()}
