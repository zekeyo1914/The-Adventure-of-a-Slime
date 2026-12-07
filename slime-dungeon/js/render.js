// ===== RENDERING =====
// All art below marked PLACEHOLDER is drawn in code. When a sheet in ASSETS loads, its frames are used
// instead (see assets.js). Layers, back to front: parallax backdrop, tiles, torches, loot,
// Y-sorted objects + characters, projectiles, effects, darkness/lighting, glow, dust, vignette, HUD.

// ---------- characters ----------
function drawSlime(){const o=P;
 if(o.hurt>0&&Math.floor(t*30)%2)return;
 if(o.inv>0&&Math.floor(t*14)%2&&o.dodge<=0)return;
 // squash and stretch follows the hop phase (a dodge flattens the slime into a slide)
 const sy=o.dodge>0?.6:1+(o.moving?.18*Math.cos(o.ph*Math.PI*2):.05*Math.sin(t*3)),sx=o.dodge>0?1.4:2-sy;
 const x=o.x,y=o.y;
 if(IMG.slime){const A=ASSETS.slime.anims;
  let a='idle',fi=t*ASSETS.slime.fps*.9,bob=0,sh=1,flip=o.flip;
  if(o.dodge>0){a='attack';fi=(1-o.dodge/CFG.dodgeTime)*A.attack.n;flip=o.dx<0}
  else if(o.slamAnim>0){const p=1-o.slamAnim/CFG.slamAnimTime;a='jump';fi=p*A.jump.n;sh=1-.3*Math.sin(Math.PI*p)}
  else if(o.moving){a=o.run?'run':'walk';fi=o.ph*A[a].n}
  else{bob=(Math.sin(t*2.6)+1)*.9;sh=1-.08*bob} // idle: the slime hovers gently, its shadow breathing with it
  shadow(x,y+5,9*sh*(o.dodge>0?1.2:1));
  if(blitFrame('slime',a,fi,x,y+4-Math.round(bob),1,1,false,flip))return}
 // PLACEHOLDER slime
 const air=o.moving?Math.abs(Math.sin(o.ph*Math.PI))*5:0;
 const w=Math.round(12*(sx>1?Math.min(sx,1.4):1)),hh=Math.round(10*sy);
 shadow(x,y+4,6-air*.3);const by=y+4-air-hh;
 R('#2d7a2f',x-w/2,by+1,w,hh-1);R('#4fcf4f',x-w/2+1,by,w-2,hh);R('#9cf59c',x-w/2+2,by+1,3,2);
 const ex=[0,0,-2,2][o.face],ey=o.face===1?-1:1;
 if(o.face!==1){R('#111',x-3+ex,by+3+ey,2,3);R('#111',x+1+ex,by+3+ey,2,3)}}

function drawSkel(e){
 const x=e.x,y=e.y,fl=e.flash>0,k=e.dead?Math.min(1,e.dead*1.5):0,al=e.dead?Math.max(0,1-Math.max(0,e.dead-.5)*2):1;
 if(IMG.enemies){const a='skel_'+FACE[e.face],mv=e.st==='chase'||e.st==='patrol',dir=DIRS[e.face],
   lunge=e.st==='attack'?(1-Math.max(0,e.tm)/.4)*3:0; // winding up a strike: lean toward the target
  g.globalAlpha=al;
  const ok=blitFrame('enemies',a,mv?t*ASSETS.enemies.fps+e.ph*3:0,x+dir[0]*lunge,y+5+dir[1]*lunge*.6,1,e.dead?Math.max(.2,1-k*.8):1,fl);
  g.globalAlpha=1;if(ok)return}
 // PLACEHOLDER skeleton. On death it collapses: legs vanish, torso flattens, skull drops onto a bone pile.
 const c=fl?'#fff':'#d9cba3',s=fl?'#fff':'#b8a982',w=Math.floor(t*8+e.ph*3)%2,base=y+5;
 const sq=1-k*.7,hh=Math.round(14*sq),th=Math.max(1,Math.round(6*sq));
 g.globalAlpha=al;shadow(x,base,6);
 if(hh>7){R(s,x-3,base-hh+7,2,hh-7-(w?1:0));R(s,x+1,base-hh+7,2,hh-7-(w?0:1))}
 R(c,x-4,base-hh+3,8,th);R(c,x-4,base-hh-3,8,6);
 if(e.face!==1&&!e.dead){R('#222',x-3,base-hh-1,2,2);R('#222',x+1,base-hh-1,2,2)}
 if(e.st==='attack')R(c,x+(e.face===2?-9:e.face===3?6:-1),y-2,4,2);
 g.globalAlpha=1}

function drawBat(e){
 const dd=e.dead,fl=e.flash>0;g.globalAlpha=Math.max(0,1-dd*.9);
 if(IMG.enemies){const a='bat_'+FACE[e.face];
  const ok=blitFrame('enemies',a,t*ASSETS.enemies.fps+e.ph*5,e.x,e.y+5+dd*6,1,1,fl);
  if(ok){g.globalAlpha=1;return}}
 // PLACEHOLDER bat: the body flies above a shadow that stays on the ground; on death it falls and fades
 const x=e.x,y=e.y-8+dd*8,f=dd?3:Math.sin(t*22+e.ph*5)>0?3:-1;
 shadow(e.x,e.y+4,4);const c=fl?'#fff':'#5b3a7a';
 R(c,x-6,y+f,5,3);R(c,x+1,y+f,5,3);R(fl?'#fff':'#3a2250',x-3,y,6,5);R('#f55',x-2,y+1,1,1);R('#f55',x+1,y+1,1,1);
 g.globalAlpha=1}

// PLACEHOLDER gargoyle (replace with your statue/gargoyle tile if you like).
function drawBoss(e){
 if(IMG.tileset&&ASSETS.tileset.map.boss){
  // gargoyle from the tileset: greyed out while it is still stone, bobbing and glowing once awake
  const bx=e.x,by=e.y,aw=e.st!=='statue',bob=aw&&e.st!=='wake'?-Math.round(Math.abs(Math.sin(t*3))*2):0,shk=e.st==='wake'?Math.round(Math.sin(e.ph*40)):0;
  g.globalAlpha=e.dead?Math.max(0,1-e.dead):1;shadow(bx,by+9,13);
  g.filter=e.flash>0?'brightness(2.4)':aw?'none':'grayscale(.85) brightness(.8)'; // (ignored by browsers without canvas filters)
  blitTile('boss',bx-8+shk,by-6+bob);g.filter='none';
  if(e.st==='cast'){g.fillStyle=`rgba(90,255,255,${.22+.2*Math.sin(t*30)})`;g.beginPath();g.arc(Math.round(bx),Math.round(by-18),15,0,6.3);g.fill()}
  g.globalAlpha=1;return}
 const x=e.x,y=e.y,awake=e.st!=='statue',fl=e.flash>0,
  sh=e.st==='wake'?Math.round(Math.sin(e.ph*40)):0,by=y+8-(awake&&e.st!=='wake'?Math.round(Math.abs(Math.sin(t*3))*2):0);
 g.globalAlpha=e.dead?Math.max(0,1-e.dead):1;shadow(x,y+8,10);
 const body=fl?'#fff':awake?'#6f7088':'#5a5b6e',dark=fl?'#fff':'#3d3e52',hi=fl?'#fff':'#8b8ca3';
 if(awake){const f=Math.sin(t*6)>0?2:0;R(dark,x-15,by-19+f,8,11);R(dark,x+7,by-19+f,8,11)}
 else{R(dark,x-9,by-21,3,11);R(dark,x+6,by-21,3,11)}
 R(dark,x-7,by-6,5,6);R(dark,x+2,by-6,5,6);
 R(body,x-8+sh,by-18,16,13);R(hi,x-8+sh,by-18,16,2);
 R(body,x-5+sh,by-27,10,10);R(hi,x-5+sh,by-27,10,2);R(dark,x-6+sh,by-30,2,5);R(dark,x+4+sh,by-30,2,5);
 const eye=awake?(e.st==='cast'&&Math.floor(t*16)%2?'#fff':'#5ff'):'#2a2a3a';
 R(eye,x-3+sh,by-23,2,2);R(eye,x+1+sh,by-23,2,2);
 if(e.st==='cast'){g.fillStyle=`rgba(90,255,255,${.25+.25*Math.sin(t*30)})`;g.beginPath();g.arc(Math.round(x),Math.round(by-12),12,0,6.3);g.fill()}
 g.globalAlpha=1}

// ---------- world objects (Y-sorted with characters so you can walk behind them) ----------
function drawObj(o){const px=o.tx*T,py=o.ty*T,v=o.v,vr=o.tx*7+o.ty*13; // vr picks a stable variant per tile
 if(v===TL.STATUE){if(blitTile('statue',px,py,vr))return;
  // PLACEHOLDER statue: plinth + a hooded figure taller than its tile
  shadow(px+8,py+14,7);R('#3b3b4c',px+2,py+10,12,5);R('#4d4e63',px+2,py+10,12,2);
  R('#6d6e84',px+4,py+2,8,9);R('#8b8ca3',px+4,py+2,8,2);R('#6d6e84',px+5,py-6,6,8);R('#8b8ca3',px+5,py-6,6,2);R('#222',px+6,py-3,1,1);R('#222',px+9,py-3,1,1)}
 else if(v===TL.SARC){if(blitTile('sarcophagus',px,py,vr))return;
  // PLACEHOLDER sarcophagus
  shadow(px+8,py+14,7);R('#2b2a3a',px+1,py+5,14,10);R('#8d8aa3',px+1,py+3,14,9);R('#a9a6bd',px+1,py+3,14,2);R('#6c6a82',px+4,py+6,8,1);R('#6c6a82',px+7,py+4,2,6)}
 else{if(blitTile('coffin',px,py,vr))return;
  // PLACEHOLDER coffin
  shadow(px+8,py+14,6);R('#2a1a0e',px+2,py+4,12,11);R('#6b4425',px+2,py+3,12,10);R('#85582f',px+2,py+3,12,2);R('#c9a35a',px+7,py+5,2,7);R('#c9a35a',px+5,py+7,6,2)}}

function drawChest(c){
 if(IMG.tileset&&blitTile(c.open?'chestOpen':'chestClosed',c.x-8,c.y-8))return;
 shadow(c.x,c.y+6,7);R(c.open?'#5a3a1a':'#8a5a2a',c.x-6,c.y-3,12,9);R(c.open?'#222':'#a97a3a',c.x-6,c.y-6,12,c.open?2:4);R('#fd3',c.x-1,c.y-1,2,3)}

function drawDrop(d){const b=Math.sin(t*4+d.b)*1.5;shadow(d.x,d.y+3,3);
 if(ITEM[d.t]){drawIcon(d.t,d.x-4,d.y-6+b);if(Math.floor(t*3+d.b)%4===0)R('#fff',d.x+3,d.y-7+b,1,1);return} // bag items twinkle
 if(d.t==='key'){if(IMG.tileset&&blitTile('key',d.x-8,d.y-8+b))return;R('#fd3',d.x-3,d.y-3+b,4,4);R('#210',d.x-2,d.y-2+b,2,2);R('#fd3',d.x+1,d.y-2+b,5,2);R('#fd3',d.x+4,d.y-1+b,1,3);return}
 const c={coin:'#fd3',bone:'#eee',gem:'#f6c',potion:'#e44'}[d.t];
 R(c,d.x-2,d.y-3+b,d.t==='bone'?5:4,d.t==='bone'?2:4)}

// ---------- tiles ----------
const FL=['#6b5640','#65513c','#705b44'];
function drawTileSheet(v,x,y,px,py,h){
 // walls: a wall tile above open floor shows the cobble face with its ledge; the row above that shows the upper cobbles
 // (so faces are two tiles tall, like the reference); anything deeper is the dark void
 if(v===TL.WALL)return blitTile(tile(x,y+1)!==1?'wallFace':tile(x,y+2)!==1?'wallFaceUp':'wallTop',px,py);
 if(v===TL.WATER)return blitTile('water',px,py,Math.floor(t*1.5)+x+y);
 if(v===TL.DOOR)return blitTile('wallFace',px,py)&&blitTile('doorLocked',px,py);
 if(!blitTile('floor',px,py,h))return false;
 if(v===TL.SPIKE)blitTile(Math.floor(t*2)%2===0?'spikesUp':'spikesDown',px,py);
 if(v===TL.STAIRS){blitTile('stairs',px,py);if(!stairsOpen)blitTile('gate',px,py)}
 return true}

function drawTile(x,y){const v=map[y*MW+x],px=x*T,py=y*T,h=(x*7+y*13)%3;
 if(IMG.tileset&&drawTileSheet(v,x,y,px,py,h))return;
 // PLACEHOLDER tiles
 if(v===TL.WALL){const below=tile(x,y+1)!==1;R('#26243a',px,py,T,T);
  if(below){R('#4b4660',px,py+4,T,T-4);R('#5d5878',px,py+4,T,2);for(let i=0;i<2;i++)R('#3a364d',px,py+8+i*4,T,1);
   R('#3a364d',px+((y+x)%2?4:10),py+4,1,4);R('#1a1828',px,py+T-1,T,1)}
  else R('#302e48',px+1,py+1,T-2,T-2)}
 else if(v===TL.WATER){R('#1f6b73',px,py,T,T);R('#3aa6a8',px+((Math.floor(t*2)+x)%2?2:8),py+5+(y%2)*4,5,1)}
 else if(v===TL.DOOR){R('#4b4660',px,py,T,T);R('#6b4a2a',px+2,py+2,12,T-2);R('#4a3018',px+2,py+2,12,1);
  for(let i=0;i<3;i++)R('#9a9aa8',px+4+i*4,py+3,1,T-4);R('#fd3',px+6,py+8,4,4);R('#1a1828',px,py+T-1,T,1)}
 else{R(FL[h],px,py,T,T);R('#58452f',px,py+T-1,T,1);if((x+y)%2)R('#58452f',px+T-1,py,1,T);
  if(v===TL.SPIKE){const up=Math.floor(t*2)%2===0;R('#333',px+2,py+2,12,12);
   for(let i=0;i<3;i++)for(let j=0;j<3;j++)R(up?'#ddd':'#888',px+3+i*4,py+3+j*4,2,up?3:1)}
  if(v===TL.STAIRS){R('#2a2018',px+1,py+1,14,14);
   for(let i=0;i<4;i++)R(['#8a7a5a','#6e6048','#51452f','#3a3020'][i],px+1+i*2,py+1+i*3,14-i*2,3);
   if(!stairsOpen){for(let i=0;i<4;i++)R('#aab',px+2+i*4,py,1,T);R('#778',px,py+3,T,1);R('#778',px,py+11,T,1)}}}}

// ---------- lighting layers ----------
const L=document.createElement('canvas');L.width=W;L.height=H;const lg=L.getContext('2d');
const V=document.createElement('canvas');V.width=W;V.height=H;
{const v=V.getContext('2d'),gr=v.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,W*.62);
 gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.75)');v.fillStyle=gr;v.fillRect(0,0,W,H)}
const dust=Array.from({length:30},()=>({x:rnd(0,W),y:rnd(0,H),s:rnd(.3,1),z:rnd(.2,.6)}));
const lamp=(x,y,r,a)=>{const gr=lg.createRadialGradient(x,y,2,x,y,r);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');lg.fillStyle=gr;lg.fillRect(x-r,y-r,r*2,r*2)};
const onScreen=(sx,sy,m)=>sx>-m&&sx<W+m&&sy>-m&&sy<H+m;

function draw(){
 g.fillStyle='#0b0b14';g.fillRect(0,0,W,H);
 // subtle parallax backdrop (visible through gaps and at map edges)
 for(let i=0;i<12;i++)R('#10101c',((i*97-cam.x*.2)%W+W)%W,((i*53-cam.y*.2)%H+H)%H,30,2);
 const ox=shake>0?Math.round(rnd(-shake,shake)):0,oy=shake>0?Math.round(rnd(-shake,shake)):0;
 g.save();g.translate(-Math.round(cam.x)+ox,-Math.round(cam.y)+oy);
 const x0=Math.max(0,cam.x/T|0),x1=Math.min(MW-1,(cam.x+W)/T|0),y0=Math.max(0,cam.y/T|0),y1=Math.min(MH-1,(cam.y+H)/T|0);
 const objs=[];
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){drawTile(x,y);
  const v=map[y*MW+x];if(v===TL.STATUE||v===TL.SARC||v===TL.COFFIN)objs.push({y:y*T+T,obj:1,tx:x,ty:y,v})}
 if(inLobby)lobbyBack();
 torches.forEach(o=>{if(!onScreen(o.x-cam.x,o.y-cam.y,20))return;
  if(IMG.tileset&&blitTile('torch',o.x-8,o.y-14,Math.floor(t*7+o.p)))return;
  const f=Math.sin(t*9+o.p)>0?1:0;R('#444',o.x-1,o.y-2,2,5);R('#5ff',o.x-2,o.y-6-f,4,4);R('#cff',o.x-1,o.y-5-f,2,2)});
 if(IMG.tileset)decor.forEach(d=>{if(onScreen(d.x-cam.x,d.y-cam.y,24))blitTile(d.t,d.x-8,d.y-8)});
 drops.forEach(drawDrop);bombs.forEach(drawBomb);
 // Y-sort: whatever is lower on screen is drawn later, so characters can walk behind statues and crates
 const list=[P];ents.forEach(e=>list.push(e));chests.forEach(c=>list.push({y:c.y+6,chest:c}));if(merchant)list.push({y:merchant.y+7,merch:1});objs.forEach(o=>list.push(o));
 npcObjs(list);if(inLobby)lobbyObjs(list);list.sort((a,b)=>a.y-b.y);
 list.forEach(o=>o===P?drawSlime():o.fn?o.fn():o.merch?drawMerchant():o.chest?drawChest(o.chest):o.obj?drawObj(o):o.k==='bat'?drawBat(o):o.k==='boss'?drawBoss(o):drawSkel(o));
 if(P.shield>0){const a=P.shield<1.5?(Math.floor(t*12)%2?.15:.45):.45+.1*Math.sin(t*6); // ward bubble (flickers when about to fade)
  g.fillStyle=`rgba(90,255,255,${a*.3})`;g.strokeStyle=`rgba(150,255,255,${a})`;g.beginPath();g.ellipse(Math.round(P.x),Math.round(P.y-2),10,11,0,0,6.3);g.fill();g.stroke()}
 shots.forEach(s=>{R('#4fcf4f',s.x-3,s.y-3,6,6);R('#bfb',s.x-2,s.y-2,2,2)});
 eshots.forEach(s=>{R('#5ff',s.x-3,s.y-3,6,6);R('#fff',s.x-1,s.y-1,2,2)});
 fx.forEach(f=>{const life=f.life||.4;
  if(f.t==='ring'){g.strokeStyle=`rgba(150,255,150,${Math.max(0,1-f.a/life)})`;g.beginPath();g.arc(f.x,f.y,f.a/life*CFG.slamR,0,6.3);g.stroke()}
  else if(f.t==='boom'){const k=f.a/life,r=f.r*(.35+.65*Math.min(1,k*2.5));
   g.fillStyle=`rgba(255,${210-k*140|0},70,${(1-k)*.75})`;g.beginPath();g.arc(f.x,f.y,r,0,6.3);g.fill();
   g.strokeStyle=`rgba(255,240,180,${1-k})`;g.beginPath();g.arc(f.x,f.y,r,0,6.3);g.stroke()}
  else if(f.t==='text'){g.globalAlpha=Math.max(0,1-f.a/life);txt(f.s,f.x,f.y-f.a*14,f.c||'#fff',6,'center');g.globalAlpha=1}
  else if(f.t==='bones'){g.globalAlpha=Math.max(0,1-f.a/life);
   [[-6,0],[5,1],[-2,3],[7,-2],[0,-3]].forEach((p,i)=>{const sp=Math.min(1,f.a*3);R('#d9cba3',f.x+p[0]*(.4+sp*.6),f.y+p[1],i%2?3:2,i%2?1:2)});g.globalAlpha=1}
  else{g.fillStyle=`rgba(190,255,190,${Math.max(0,.7-f.a*1.7)})`;g.fillRect(f.x-2+f.a*8,f.y-f.a*8,2,2);g.fillRect(f.x-2-f.a*8,f.y-f.a*8,2,2)}});
 g.restore();

 // darkness layer with holes cut out around the slime, the torches, the boss and boss bolts
 lg.globalCompositeOperation='source-over';if(inLobby)lg.clearRect(0,0,W,H);lg.fillStyle=inLobby?'rgba(4,6,18,.26)':'rgba(4,6,18,.8)';lg.fillRect(0,0,W,H);lg.globalCompositeOperation='destination-out';
 lamp(P.x-cam.x,P.y-cam.y,75+45*Math.min(1,P.lantern/3),.95); // lantern oil widens the light
 torches.forEach(o=>{const sx=o.x-cam.x,sy=o.y-cam.y;if(onScreen(sx,sy,60))lamp(sx,sy,55+Math.sin(t*9+o.p)*3,.85)});
 ents.forEach(e=>{if(e.k==='boss'&&e.st!=='statue'&&!e.dead)lamp(e.x-cam.x,e.y-cam.y,50,.7)});
 if(merchant)lamp(merchant.x-cam.x,merchant.y-cam.y,42,.75);
 npcLights();if(inLobby)lobbyLights();
 eshots.forEach(s=>{const sx=s.x-cam.x,sy=s.y-cam.y;if(onScreen(sx,sy,20))lamp(sx,sy,18,.8)});
 g.drawImage(L,0,0);
 // teal ghost-flame glow
 g.globalCompositeOperation='lighter';
 torches.forEach(o=>{const sx=o.x-cam.x,sy=o.y-cam.y;if(onScreen(sx,sy,40)){
  const gr=g.createRadialGradient(sx,sy,1,sx,sy,40);gr.addColorStop(0,'rgba(60,200,200,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(sx-40,sy-40,80,80)}});
 eshots.forEach(s=>{const sx=s.x-cam.x,sy=s.y-cam.y;if(onScreen(sx,sy,20)){
  const gr=g.createRadialGradient(sx,sy,1,sx,sy,16);gr.addColorStop(0,'rgba(90,255,255,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(sx-16,sy-16,32,32)}});
 g.globalCompositeOperation='source-over';
 if(inLobby)lobbyGlow();
 // floating dust
 g.fillStyle='rgba(200,230,255,.5)';
 dust.forEach(d=>{d.y-=d.s*.15;d.x+=Math.sin(t+d.y*.1)*.1;if(d.y<0)d.y=H;g.fillRect(((d.x-cam.x*d.z)%W+W)%W,d.y,1,1)});
 g.drawImage(V,0,0);
 if(!MS.includes(state))hud()}
