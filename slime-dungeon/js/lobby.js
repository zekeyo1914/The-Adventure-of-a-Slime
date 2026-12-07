// ===== LOBBY: the hub between runs =====
// A hand-built hall at the mouth of the dungeon. A STASH chest (E) lets you organize items: move them between the bag and a
// 24-slot stash that survives death and is saved in localStorage. The cave at the top of the rug (walk into it) starts floor 1.
// Retreating from the pause menu stores your bag in the stash; dying loses the bag but never the stash.
const LW=30,LH=24,STASH_CAP=24,SC=8;
const fade={a:0,dir:0,cb:null};
const startFade=cb=>{if(fade.dir)return;fade.dir=1;fade.cb=cb};
function updateFade(dt){
 if(fade.dir===1){fade.a=Math.min(1,fade.a+dt*2.2);if(fade.a>=1){if(fade.cb)fade.cb();fade.cb=null;fade.dir=-1}}
 else if(fade.dir===-1){fade.a=Math.max(0,fade.a-dt*2.2);if(fade.a<=0)fade.dir=0}}

// ---------- the cave mouth: pixel art generated once in code (128x112, covers tiles 11..18 x 0..6) ----------
const CAVE=(()=>{const c=document.createElement('canvas');c.width=128;c.height=112;const q=c.getContext('2d');
 const px=(col,x,y,w=1,h=1)=>{q.fillStyle=col;q.fillRect(x,y,w,h)};
 const hash=(a,b)=>((a*73856093)^(b*19349663))>>>0;
 const rock=['#2c2940','#34304a','#3d3955','#46415f','#2a2740'];
 const top=x=>Math.round(8+30*Math.pow(Math.abs(x-64)/64,2.2)),aTop=x=>Math.round(34+40*Math.pow(Math.abs(x-64)/38,3));
 const inside=(x,y)=>x>=26&&x<=102&&y>=aTop(x);
 for(let x=0;x<128;x++){const t0=top(x);
  for(let y=t0;y<112;y++){
   if(inside(x,y)){const k=Math.min(1,(y-34)/78),m=1-Math.abs(x-64)/38;
    px(`rgb(${4+k*16|0},${5+k*14+m*k*22|0},${10+k*26+m*k*14|0})`,x,y)}
   else{let col=rock[hash(x>>2,y>>2)%5];
    if(inside(x-1,y)||inside(x+1,y)||inside(x,y-1)||inside(x,y+1))col='#15131f'; // dark rim around the opening
    px(col,x,y)}}
  px('#14121e',x,t0-1);px('#6a6590',x,t0);px('#58537a',x,t0+1);px('#1a1828',x,111)}
 for(const sx of[32,41,51,77,87,97]){const len=5+hash(sx,3)%5;
  for(let j=0;j<len;j++){const w=Math.max(0,Math.round(2.2-j*2.2/len));px('#1f1c33',sx-w,aTop(sx)+j,w*2+1,1)}}
 for(let y=92;y<112;y++)for(let x=27;x<102;x++){q.globalAlpha=(y-92)/20*.8; // cobbled path fading into the dark
  px(((x>>3)+(y>>2))%2?'#2e2a44':'#26223a',x,y)}
 q.globalAlpha=1;return c})();

// ---------- building the hall ----------
function buildLobby(){
 inLobby=true;WBW=LW*T;WBH=LH*T;
 map=new Uint8Array(MW*MH).fill(TL.WALL);seen=new Uint8Array(MW*MH).fill(1);
 npcs=[mkNpc('moss',12,17),mkNpc('brin',19,15)];rooms=[];chests=[];ents=[];drops=[];bombs=[];merchant=null;shots=[];eshots=[];fx=[];tileHP={};door=null;stairsOpen=true;stairs={x:-99,y:-99};
 for(let y=7;y<LH-1;y++)for(let x=1;x<LW-1;x++)setT(x,y,TL.FLOOR);
 for(let y=3;y<7;y++)for(let x=13;x<=16;x++)setT(x,y,TL.FLOOR);      // the cave passage
 [[2,8],[27,8],[2,21],[27,21]].forEach(p=>setT(p[0],p[1],TL.STATUE));
 for(let y=16;y<=18;y++)for(let x=22;x<=25;x++)setT(x,y,TL.WATER);   // little pool
 [[4,10],[5,10],[15,13]].concat(FURN_TILES).forEach(p=>setT(p[0],p[1],TL.PIT));         // stash chest + campfire block movement
 torches=[3,7,10,19,22,26].map(x=>({x:x*T+8,y:6*T+13,p:rnd(0,6)}));
 decor=[{t:'skullPile',x:9*T+8,y:19*T+12,v:0},{t:'bones',x:18*T+8,y:19*T+12,v:0},{t:'skull',x:10*T+8,y:9*T+12,v:0}];
 Object.assign(P,{x:240,y:20*T,vx:0,vy:0,face:1,ph:0,dodge:0,inv:0,slamCD:0,gooCD:0,hurt:0,moving:0,key:0,aspd:0,slamAnim:0});
 cam.x=0;cam.y=clamp(P.y-H/2,0,WBH-H);
 say('THE LOBBY - ORGANIZE, THEN ENTER THE CAVE')}

function startLobby(){floor=1;score=0;gems=0;P=newPlayer();buildLobby();state='play';sel=0;fade.a=0;fade.dir=0}
function enterDungeon(){floor=1;gen()}
function lobbyTick(){if(fade.dir)return;
 if(P.y<5*T&&Math.abs(P.x-240)<34){say('DESCENDING...');S.stairs();startFade(enterDungeon)}}

// Pause menu "TO LOBBY": the bag is banked into the stash (whatever does not fit is lost).
function retreat(){
 let lost=0;
 if(!inLobby){P.bag.forEach(s=>{lost+=putStack(STASH,s,STASH_CAP)});
  if(floor>BEST.floor)BEST.floor=floor;if(score>BEST.score)BEST.score=score;save()}
 startLobby();say(lost?'STASH FULL - '+lost+' ITEMS LOST':'WELCOME BACK - ITEMS STORED')}

// ---------- stash logic ----------
const nearStash=()=>inLobby&&dist(P,{x:5*T,y:11*T+6})<30;
function interact(){if(state!=='play')return;
 if(nearStash())openStash();else if(nearLectern())openSave('lobby');else{const n=nearNpc();if(n)talkTo(n);else openShop()}}
let stSel={s:0,i:0};
function openStash(){state='stash';stSel={s:0,i:0};S.pick()}
function closeStash(){if(state==='stash'){state='play';save()}}

// Moves as much of stack s into list (stacks cap at CFG.bagStack, list at cap slots). Returns how many did NOT fit.
function putStack(list,s,cap){
 for(const d of list){if(s.n<=0)break;if(d.id===s.id&&d.n<CFG.bagStack){const k=Math.min(s.n,CFG.bagStack-d.n);d.n+=k;s.n-=k}}
 while(s.n>0&&list.length<cap){const k=Math.min(s.n,CFG.bagStack);list.push({id:s.id,n:k});s.n-=k}
 return s.n}
function moveSlot(sec,i){
 const from=sec?STASH:P.bag,to=sec?P.bag:STASH,s=from[i];if(!s)return;
 const before=s.n,left=putStack(to,s,sec?CFG.bagSlots:STASH_CAP);
 if(left===before){S.hit();say(sec?'YOUR BAG IS FULL':'THE STASH IS FULL');return}
 if(left<=0)from.splice(i,1);
 S.pick();save()}
// Merge duplicate stacks and order everything the same way as the drop table.
function sortList(l){const tot={};l.forEach(s=>tot[s.id]=(tot[s.id]||0)+s.n);l.length=0;
 ITEM_W.forEach(([id])=>{let n=tot[id]||0;while(n>0){const k=Math.min(n,CFG.bagStack);l.push({id,n:k});n-=k}})}

// ---------- stash screen ----------
const SG={cw:40,ch:28,px:52,pw:376,py:14,ph:240,gx:(W-(SC*44-4))>>1};
const slotCount=s=>s?STASH_CAP:CFG.bagSlots;
const slotXY=(s,i)=>s?{x:SG.gx+(i%SC)*44,y:SG.py+92+((i/SC)|0)*32}:{x:SG.gx+i*44,y:SG.py+40};
function slotAtStash(x,y){for(let s=0;s<2;s++)for(let i=0;i<slotCount(s);i++){const p=slotXY(s,i);
 if(x>=p.x&&x<p.x+SG.cw&&y>=p.y&&y<p.y+SG.ch)return{s,i}}return null}
function stashKey(e){const c=e.code;let{s,i}=stSel;const col=i%SC,row=(i/SC)|0,n=slotCount(s);
 if(c==='Escape'||c==='Tab'||c==='KeyI'||c==='KeyQ'){if(!e.repeat)closeStash();return true}
 if(c==='ArrowLeft'||c==='KeyA')i=s?row*SC+(col+SC-1)%SC:(i+n-1)%n;
 else if(c==='ArrowRight'||c==='KeyD')i=s?row*SC+(col+1)%SC:(i+1)%n;
 else if(c==='ArrowUp'||c==='KeyW'){if(s&&row>0)i-=SC;else if(s){s=0;i=Math.min(col,CFG.bagSlots-1)}else{s=1;i=2*SC+Math.min(i,SC-1)}}
 else if(c==='ArrowDown'||c==='KeyS'){if(s&&row<2)i+=SC;else if(s){s=0;i=Math.min(col,CFG.bagSlots-1)}else{s=1;i=Math.min(i,SC-1)}}
 else if(c==='Enter'||c==='Space'||c==='KeyE'){if(!e.repeat)moveSlot(s,i);return true}
 else if(c==='KeyO'){sortList(P.bag);sortList(STASH);S.pick();save();return true}
 stSel={s,i};return true}
function stashClick(x,y){const h=slotAtStash(x,y);
 if(!h){if(x<SG.px||x>SG.px+SG.pw||y<SG.py||y>SG.py+SG.ph)closeStash();return}
 if(stSel.s===h.s&&stSel.i===h.i)moveSlot(h.s,h.i);else stSel=h}

function drawStash(){
 g.fillStyle='rgba(0,0,0,.65)';g.fillRect(0,0,W,H);
 const X=SG.px,Y=SG.py;
 R('#000',X-1,Y-1,SG.pw+2,SG.ph+2);R('#fd3',X,Y,SG.pw,SG.ph);R('#141828',X+1,Y+1,SG.pw-2,SG.ph-2);
 txt('STASH',X+10,Y+18,'#fd3',10);txt('SAFE FROM THE DUNGEON',X+SG.pw-10,Y+18,'#789',6,'right');
 txt('BAG '+P.bag.length+'/'+CFG.bagSlots,SG.gx,Y+34,'#9ab',6);
 txt('STASH '+STASH.length+'/'+STASH_CAP,SG.gx,Y+86,'#9ab',6);
 [0,1].forEach(s=>{const L=s?STASH:P.bag;
  for(let i=0;i<slotCount(s);i++){const p=slotXY(s,i),it=L[i];
   R('#000',p.x,p.y,SG.cw,SG.ch);R(it?'#232a40':'#0d0f19',p.x+1,p.y+1,SG.cw-2,SG.ch-2);
   if(it){drawIcon(it.id,p.x+5,p.y+6,2);txt('x'+it.n,p.x+SG.cw-3,p.y+SG.ch-5,'#fff',6,'right')}}});
 const p=slotXY(stSel.s,stSel.i),cur=(stSel.s?STASH:P.bag)[stSel.i];
 R('#ff6',p.x,p.y,SG.cw,1);R('#ff6',p.x,p.y+SG.ch-1,SG.cw,1);R('#ff6',p.x,p.y,1,SG.ch);R('#ff6',p.x+SG.cw-1,p.y,1,SG.ch);
 const iy=Y+SG.ph-52;
 txt(cur?ITEM[cur.id].name:'EMPTY',W/2,iy,cur?'#ff6':'#567',8,'center');
 txt(cur?ITEM[cur.id].desc:'Select an item and press ENTER to move it.',W/2,iy+14,'#bcd',6,'center');
 txt(stSel.s?'ENTER  TAKE INTO BAG':'ENTER  STORE IN STASH',W/2,iy+28,'#9ab',6,'center');
 txt('O SORT   ESC CLOSE',W/2,iy+40,'#678',6,'center')}

// ---------- drawing hooks used by render.js ----------
function lobbyBack(){ // rug, cave mouth and sign (after the tiles, before everything that stands on them)
 R('#2a0f18',14*T-2,7*T,2*T+4,14*T);R('#4a1a26',14*T,7*T,2*T,14*T);
 for(let y=7*T;y<21*T;y+=16)R('#6a2a38',14*T+3,y+2,2*T-6,12);
 R('#c9a35a',14*T,7*T,2,14*T);R('#c9a35a',16*T-2,7*T,2,14*T);
 drawBanners();g.drawImage(CAVE,11*T,0);
 R('#000',203,13,74,17);R('#6b4425',204,14,72,15);R('#85582f',204,14,72,2);R('#3a2a18',204,27,72,2);
 txt('DUNGEON',240,26,'#fd3',8,'center')}
function drawStashChest(){
 const x=4*T+8,y=10*T;shadow(5*T,11*T-2,15);
 if(!(IMG.tileset&&blitTile(state==='stash'?'chestOpen':'chestClosed',x,y))){R('#5a3a1a',66,152,28,22);R('#a97a3a',66,146,28,8);R('#fd3',78,152,4,6)}
 if(state==='play'&&nearStash()){R('#000',5*T-40,9*T-22,80,11);txt('E - ORGANIZE',5*T,9*T-14,'#ff6',6,'center')}
 else txt('STASH',5*T,9*T-6+Math.round(Math.sin(t*2)),'#9ab',6,'center')}
function drawFire(){
 const x=15*T+8,y=13*T+8,f=Math.floor(t*10)%3;shadow(x,y+6,10);
 R('#4a3018',x-6,y,12,4);R('#6b6688',x-9,y+2,18,4);R('#2a2740',x-6,y+4,12,3);R('#8d88b0',x-9,y+2,18,1);
 R('#f60',x-4,y-6-f,8,8+f);R('#fa2',x-3,y-4-f,6,6+f);R('#ffd',x-1,y-2,2,3)}
function lobbyObjs(list){list.push({y:11*T,fn:drawStashChest},{y:13*T+8,fn:drawFire});FURN.forEach(f=>list.push(f))}
function lobbyLights(){ // holes in the darkness layer
 lamp(15*T+8-cam.x,13*T+4-cam.y,120+Math.sin(t*9)*3,.95);lamp(80-cam.x,10*T-cam.y,40,.7);lamp(240-cam.x,96-cam.y,46,.5);lamp(22*T+8-cam.x,12*T-cam.y,52,.8);lamp(8*T+8-cam.x,10*T-cam.y,30,.6)}
function lobbyGlow(){ // warm campfire + teal breath from the cave
 g.globalCompositeOperation='lighter';
 const gl=(x,y,r,c)=>{const sx=x-cam.x,sy=y-cam.y,gr=g.createRadialGradient(sx,sy,1,sx,sy,r);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(sx-r,sy-r,r*2,r*2)};
 gl(240,88,52+Math.sin(t*3)*4,'rgba(50,200,200,.16)');gl(15*T+8,13*T+4,58+Math.sin(t*11)*3,'rgba(255,140,50,.2)');
 g.globalCompositeOperation='source-over'}
