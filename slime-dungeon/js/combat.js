// ===== COMBAT: damage, attacks, loot, breakable crates =====
function hurtPlayer(d){
 if(P.inv>0||P.dodge>0||P.shield>0||state!=='play')return;
 P.hp-=d;P.inv=1;P.hurt=.2;shake=Math.max(shake,2.5);S.hit();
 if(P.hp<=0)gameOver()}

function addDrop(type,x,y){drops.push({x,y,t:type,b:rnd(0,6)})}
function pickType(tbl){const r=Math.random();for(const e of tbl)if(r<=e[1])return e[0];return tbl[tbl.length-1][0]}
const LOOT={
 skel:[['bone',.5],['coin',.8],['gem',.92],['potion',1]],
 bat:[['coin',.6],['gem',.85],['potion',1]],
 sarc:[['bone',.4],['coin',.8],['gem',1]],
 coffin:[['bone',.6],['coin',1]]};

function dropLoot(e){
 if(e.k==='boss'){for(let i=0;i<4;i++)addDrop('gem',e.x+rnd(-14,14),e.y+rnd(-10,10));
  for(let i=0;i<2;i++)addDrop('potion',e.x+rnd(-14,14),e.y+rnd(-10,10));
  for(let i=0;i<4;i++)addDrop('coin',e.x+rnd(-14,14),e.y+rnd(-10,10));
  for(let i=0;i<2;i++)addDrop(rollItem(),e.x+rnd(-14,14),e.y+rnd(-10,10));return}
 const n=e.k==='bat'?ri(1,2):ri(1,3);
 for(let i=0;i<n;i++)addDrop(pickType(LOOT[e.k]),e.x+rnd(-6,6),e.y+rnd(-6,6));
 if(Math.random()<CFG.itemEnemy)addDrop(rollItem(),e.x+rnd(-6,6),e.y+rnd(-6,6))}

function hurtEnemy(e,d,kx,ky){
 if(e.dead)return;
 if(e.k==='boss'&&(e.st==='statue'||e.st==='wake')){wakeBoss(e);return} // stone: untouchable until it wakes
 e.hp-=d;e.flash=.12;S.hit();
 if(e.k!=='boss'){e.vx=kx*130;e.vy=ky*130;e.st='hurt';e.tm=.2}
 else{e.vx=kx*20;e.vy=ky*20;move(e,kx*1.5,ky*1.5)} // the gargoyle barely budges
 if(e.hp<=0){e.dead=.0001;S.die();questEvent('kill',1);if(e.k==='boss')questEvent('boss',1);
  score+=e.k==='boss'?200:e.k==='bat'?15:25;dropLoot(e);
  if(e.k==='skel')fx.push({t:'bones',x:e.x,y:e.y+4,a:0,life:1.1});
  if(e.k==='boss')bossDown()}}

function bossDown(){stairsOpen=true;shake=5;S.stairs();say('THE STAIRS ARE OPEN!');
 fx.push({t:'ring',x:stairs.x,y:stairs.y,a:0})}

// Hit a breakable sarcophagus/coffin tile. Returns true if the tile was one.
function hitTile(tx,ty,d){
 const i=ty*MW+tx,v=map[i];if(v!==TL.SARC&&v!==TL.COFFIN)return false;
 const hp=(tileHP[i]??(v===TL.SARC?CFG.sarcHP:CFG.coffinHP))-d,px=tx*T+8,py=ty*T+8;
 S.crate();
 if(hp>0){tileHP[i]=hp;fx.push({t:'puff',x:px,y:py,a:0});return true}
 map[i]=TL.FLOOR;delete tileHP[i];
 fx.push({t:'puff',x:px,y:py,a:0},{t:'puff',x:px-4,y:py+3,a:0},{t:'puff',x:px+4,y:py-2,a:0});
 const n=v===TL.SARC?ri(2,3):ri(1,2);
 for(let k=0;k<n;k++)addDrop(pickType(v===TL.SARC?LOOT.sarc:LOOT.coffin),px+rnd(-5,5),py+rnd(-5,5));
 if(Math.random()<(v===TL.SARC?CFG.itemSarc:CFG.itemCoffin))addDrop(rollItem(),px+rnd(-5,5),py+rnd(-5,5));
 if(v===TL.SARC&&Math.random()<.3)ents.push(mkEnemy('skel',px,py)); // something was sleeping in there...
 return true}

function breakNear(x,y,rad,d){
 const x0=Math.max(0,(x-rad-T)/T|0),x1=Math.min(MW-1,(x+rad+T)/T|0),y0=Math.max(0,(y-rad-T)/T|0),y1=Math.min(MH-1,(y+rad+T)/T|0);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)
  if(Math.hypot(tx*T+8-x,ty*T+8-y)<rad+8)hitTile(tx,ty,d)}

// ---- attack 1: slam (short-range shockwave + knockback) ----
function slam(){P.slamCD=CFG.slamCD;P.slamAnim=CFG.slamAnimTime;S.slam();shake=Math.max(shake,2);fx.push({t:'ring',x:P.x,y:P.y,a:0});
 ents.forEach(e=>{if(e.dead)return;const dd=dist(e,P);
  if(dd<CFG.slamR+(e.r-5)){const m=dd||1;hurtEnemy(e,CFG.slamDmg,(e.x-P.x)/m,(e.y-P.y)/m)}});
 breakNear(P.x,P.y,CFG.slamR,CFG.slamDmg)}

// ---- attack 2: goo shot (ranged, costs energy) ----
function goo(dx,dy){
 if(P.en<CFG.gooCost||P.gooCD>0)return;
 P.en-=CFG.gooCost;P.gooCD=CFG.gooCD;S.goo();
 const m=Math.hypot(dx,dy)||1;
 shots.push({x:P.x,y:P.y,vx:dx/m*CFG.gooSpeed,vy:dy/m*CFG.gooSpeed,life:1})}

function updateShots(dt){
 shots.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
  const tx=s.x/T|0,ty=s.y/T|0,v=tile(tx,ty);
  if(v===TL.SARC||v===TL.COFFIN){hitTile(tx,ty,CFG.gooDmg+P.gooUp);s.life=0}
  else if(solid(s.x,s.y,true))s.life=0;
  ents.forEach(e=>{if(!e.dead&&s.life>0&&dist(e,s)<4+e.r){
   hurtEnemy(e,CFG.gooDmg+P.gooUp,s.vx/CFG.gooSpeed,s.vy/CFG.gooSpeed);s.life=0}})});
 shots=shots.filter(s=>s.life>0)}
