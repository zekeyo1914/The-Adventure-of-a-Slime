// ===== ENEMIES: skeletons, bats and the gargoyle mini-boss =====
// Every enemy is a small state machine: idle -> patrol -> chase -> attack -> hurt -> dead.
function mkEnemy(k,x,y){
 const base=k==='bat'?CFG.batHP:CFG.skelHP;
 return{k,x,y,vx:0,vy:0,hp:Math.ceil(base*(1+floor*CFG.hpPerFloor)),spd:1+Math.min(.6,floor*CFG.speedPerFloor),
  st:'idle',tm:rnd(0,2),face:0,flash:0,dead:0,cd:0,r:5,ph:rnd(0,6)}}

function mkBoss(x,y){
 const hp=Math.ceil(CFG.bossHP*(1+floor*CFG.hpPerFloor*.5));
 return{k:'boss',x,y,vx:0,vy:0,hp,maxHP:hp,spd:1,st:'statue',tm:0,face:0,flash:0,dead:0,cd:0,r:8,ph:0,n:0}}

function wakeBoss(e){if(e.st!=='statue')return;e.st='wake';e.tm=1.1;S.boss();shake=3;say('THE GARGOYLE AWAKENS!')}

function updateEnemies(dt){
 ents.forEach(e=>enemyAI(e,dt));
 // soft separation so skeletons don't stack into a single sprite
 for(let i=0;i<ents.length;i++)for(let j=i+1;j<ents.length;j++){const a=ents[i],b=ents[j];
  if(a.dead||b.dead||a.k==='bat'||b.k==='bat'||a.k==='boss'||b.k==='boss')continue;
  const dx=b.x-a.x,dy=b.y-a.y,dd=Math.hypot(dx,dy);
  if(dd<8&&dd>0){const p=20*dt/dd;move(a,-dx*p,-dy*p);move(b,dx*p,dy*p)}}
 ents=ents.filter(e=>e.dead<1)}

function enemyAI(e,dt){
 e.flash=Math.max(0,e.flash-dt);e.cd=Math.max(0,e.cd-dt);e.ph+=dt;
 if(e.dead){e.dead+=dt*(e.k==='bat'?1.6:e.k==='boss'?.5:1.2);return}
 if(e.k==='boss'){bossAI(e,dt);return}
 const d=dist(e,P),bat=e.k==='bat',ang=Math.atan2(P.y-e.y,P.x-e.x);
 if(e.st==='hurt'){e.tm-=dt;move(e,e.vx*dt,e.vy*dt,bat);e.vx*=.9;e.vy*=.9;if(e.tm<=0)e.st='chase';return}
 e.tm-=dt;
 if(bat){
  // erratic swoops: flutter -> weave toward the player -> dive -> retreat. Shadow stays on the ground.
  const sp=CFG.batSpeed*e.spd;
  if(e.st==='idle'||e.st==='patrol'){e.vx=Math.cos(e.ph*2)*30;e.vy=Math.sin(e.ph*3)*30;if(d<110){e.st='chase';e.tm=1.2}}
  else if(e.st==='chase'){const a=ang+Math.sin(e.ph*8)*.9;e.vx=Math.cos(a)*sp*.7;e.vy=Math.sin(a)*sp*.7;if(e.tm<=0){e.st='attack';e.tm=.55}}
  else if(e.st==='attack'){e.vx=Math.cos(ang)*sp*1.6;e.vy=Math.sin(ang)*sp*1.6;if(e.tm<=0){e.st='retreat';e.tm=1.1}}
  else{e.vx=-Math.cos(ang)*sp*.8;e.vy=-Math.sin(ang)*sp*.8-Math.sin(e.ph*6)*30;if(e.tm<=0){e.st='chase';e.tm=1}}
  move(e,e.vx*dt,e.vy*dt,true);
  if(d<9&&e.cd<=0){hurtPlayer(1);e.cd=1;e.st='retreat';e.tm=1}}
 else{
  const sp=CFG.skelSpeed*e.spd;
  if(e.st==='idle'){if(e.tm<=0){e.st='patrol';e.tm=rnd(1,2.5);const a=rnd(0,6.28);e.vx=Math.cos(a);e.vy=Math.sin(a)}if(d<90)e.st='chase'}
  else if(e.st==='patrol'){move(e,e.vx*sp*.5*dt,e.vy*sp*.5*dt);if(e.tm<=0){e.st='idle';e.tm=rnd(.5,1.5)}if(d<90)e.st='chase'}
  else if(e.st==='chase'){e.vx=Math.cos(ang);e.vy=Math.sin(ang);move(e,e.vx*sp*dt,e.vy*sp*dt);if(d<13){e.st='attack';e.tm=.4}if(d>150)e.st='idle'}
  else if(e.st==='attack'){if(e.tm<=0){if(dist(e,P)<16)hurtPlayer(1);e.st='chase'}}}
 e.face=Math.abs(e.vx)>Math.abs(e.vy)?(e.vx<0?2:3):(e.vy<0?1:0)}

// Gargoyle: dormant statue -> wakes when you get close -> chases -> charges cyan magic -> fires bolts -> rests.
function bossAI(e,dt){
 const d=dist(e,P),ang=Math.atan2(P.y-e.y,P.x-e.x),mad=e.hp<e.maxHP*.5;
 if(e.st==='statue'){if(d<70)wakeBoss(e);return}
 e.tm-=dt;
 if(e.st==='wake'){if(e.tm<=0){e.st='chase';e.tm=2}return}
 if(e.st==='chase'){const sp=CFG.bossSpeed*(mad?1.5:1);e.vx=Math.cos(ang)*sp;e.vy=Math.sin(ang)*sp;move(e,e.vx*dt,e.vy*dt);
  if(d<15&&e.cd<=0){hurtPlayer(1);e.cd=1}
  if(e.tm<=0){e.st='cast';e.tm=.7}}
 else if(e.st==='cast'){e.vx=e.vy=0;if(e.tm<=0){bossFire(e,ang,mad);e.st='rest';e.tm=.9}}
 else{if(d<15&&e.cd<=0){hurtPlayer(1);e.cd=1}if(e.tm<=0){e.st='chase';e.tm=rnd(1.8,2.6)}}
 e.face=Math.abs(P.x-e.x)>Math.abs(P.y-e.y)?(P.x<e.x?2:3):(P.y<e.y?1:0)}

// Alternates an aimed 3-bolt spread with a full ring of cyan bolts (denser once enraged).
function bossFire(e,ang,mad){
 e.n++;S.bolt();const sp=CFG.bossBoltSpeed*(mad?1.3:1);
 const shot=a=>eshots.push({x:e.x,y:e.y-4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:4});
 if(e.n%2){const n=mad?12:8,off=rnd(0,6.28);for(let i=0;i<n;i++)shot(off+i*6.2832/n)}
 else[-.3,0,.3].forEach(o=>shot(ang+o))}

function updateEShots(dt){
 eshots.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
  if(solid(s.x,s.y,true))s.life=0;
  if(s.life>0&&Math.hypot(s.x-P.x,s.y-P.y)<7){hurtPlayer(1);s.life=0}});
 eshots=eshots.filter(s=>s.life>0)}
