// ===== THE SLIME =====
function newPlayer(){return{hp:CFG.maxHP,maxHP:CFG.maxHP,en:100,gooUp:0,spdUp:0,key:0,
 x:0,y:0,vx:0,vy:0,face:0,ph:0,dodge:0,dx:0,dy:0,inv:0,slamCD:0,gooCD:0,hurt:0,r:5,moving:0,
 gold:0,bag:[],shield:0,haste:0,lantern:0,aspd:0,flip:false,run:false,slamAnim:0}}

// Moves a circle-ish body with per-axis wall sliding. `fly` lets bats cross water.
function move(o,dx,dy,fly){const r=o.r;
 const hit=(x,y)=>solid(x-r,y-r,fly)||solid(x+r,y-r,fly)||solid(x-r,y+r,fly)||solid(x+r,y+r,fly);
 if(!hit(o.x+dx,o.y))o.x+=dx;
 if(!hit(o.x,o.y+dy))o.y+=dy}

function updatePlayer(dt,inp){
 let mx=inp.mx,my=inp.my;
 ['slamCD','gooCD','inv','hurt','shield','haste','lantern','slamAnim'].forEach(k=>P[k]=Math.max(0,P[k]-dt));
 P.en=Math.min(100,P.en+CFG.energyRegen*dt);
 if(mx||my){const l=Math.hypot(mx,my);mx/=l;my/=l;P.face=Math.abs(mx)>Math.abs(my)?(mx<0?2:3):(my<0?1:0)}
 const want=!!(mx||my);

 // dodge: a quick slippery slide with brief invulnerability
 if(inp.dodge&&P.dodge<=0&&P.en>=CFG.dodgeCost&&want){P.dodge=CFG.dodgeTime;P.en-=CFG.dodgeCost;P.dx=mx;P.dy=my;S.hop()}
 const ox=P.x,oy=P.y;
 if(P.dodge>0){P.dodge-=dt;P.vx=P.dx*CFG.dodgeSpeed;P.vy=P.dy*CFG.dodgeSpeed;move(P,P.vx*dt,P.vy*dt);
  if(P.dodge<=0){P.vx*=.5;P.vy*=.5} // keep some momentum: the slide eases out instead of stopping dead
  if(Math.random()<.5)fx.push({t:'puff',x:P.x,y:P.y+4,a:0})}
 else{
  // smooth movement: velocity eases toward the target speed (accel) and glides back to zero (friction) in every direction
  const top=CFG.speed*(1+P.spdUp)*(P.haste>0?CFG.hasteMult:1),tx=mx*top,ty=my*top;
  const dvx=tx-P.vx,dvy=ty-P.vy,d=Math.hypot(dvx,dvy),ac=(want?CFG.accel:CFG.friction)*dt;
  if(d<=ac){P.vx=tx;P.vy=ty}else{P.vx+=dvx/d*ac;P.vy+=dvy/d*ac}
  move(P,P.vx*dt,P.vy*dt)}
 // real ground speed (0 while pressed against a wall) drives the animation, so feet never run on the spot
 const as=Math.hypot(P.x-ox,P.y-oy)/Math.max(dt,.001);P.aspd+=(as-P.aspd)*Math.min(1,dt*14);
 P.moving=P.aspd>8;
 if(Math.abs(P.vx)>5)P.flip=P.vx<0;
 if(P.aspd>CFG.speed*1.4)P.run=true;else if(P.aspd<CFG.speed*1.2)P.run=false;
 if(P.moving&&P.dodge<=0){const old=P.ph;P.ph=(P.ph+dt*P.aspd/CFG.stride)%1;
  if(P.ph<old){S.hop();fx.push({t:'puff',x:P.x,y:P.y+5,a:0})}} // a little dust each stride
 else if(!P.moving)P.ph=0;

 // attacks
 if(inp.slam&&P.slamCD<=0)slam();
 if(inp.goo&&P.gooCD<=0){const d=inp.aim?[inp.aim.x,inp.aim.y]:DIRS[P.face];goo(d[0],d[1])}
 if(clicked&&mouse){goo(mouse.x+cam.x-P.x,mouse.y+cam.y-P.y);clicked=false}}

// Things the tile under the slime does, plus the key door and the stairs.
function playerTileEffects(){
 const tp=tile(P.x/T|0,P.y/T|0);
 if(tp===TL.SPIKE&&Math.floor(t*2)%2===0)hurtPlayer(1);
 if(door){const dd=Math.hypot(P.x-door.x,P.y-door.y);
  if(dd<20){
   if(P.key){P.key=0;setT(door.tx,door.ty,TL.FLOOR);S.door();say('DOOR UNLOCKED!');
    fx.push({t:'puff',x:door.x,y:door.y,a:0},{t:'ring',x:door.x,y:door.y,a:0});door=null}
   else sayOnce('THE DOOR IS LOCKED')}}
 if(tp===TL.STAIRS&&dist(P,stairs)<8){
  if(stairsOpen){S.stairs();nextFloor()}
  else sayOnce('DEFEAT THE GARGOYLE FIRST')}}

// Every N gems the slime grows: max HP, then hop speed, then goo power.
function collectDrop(d){
 if(ITEM[d.t]){if(addItem(d.t)){S.item();fx.push({t:'text',s:ITEM[d.t].name,x:P.x,y:P.y-8,a:0,life:1,c:'#bff'})}return}
 S.pick();
 if(d.t==='coin'){score+=5;P.gold+=CFG.coinValue;questEvent('coin',1)}
 else if(d.t==='bone')score+=2;
 else if(d.t==='potion'){P.hp=Math.min(P.maxHP,P.hp+1);fx.push({t:'text',s:'+1 HP',x:P.x,y:P.y-8,a:0,life:.9,c:'#f99'})}
 else if(d.t==='key'){P.key=1;say('GOT THE KEY!');fx.push({t:'text',s:'KEY',x:P.x,y:P.y-8,a:0,life:.9,c:'#fd3'})}
 else{score+=20;gems++;questEvent('gem',1);fx.push({t:'text',s:'+20',x:P.x,y:P.y-8,a:0,life:.9,c:'#f6c'});
  if(gems%CFG.gemsPerUpgrade===0)upgrade()}}

function upgrade(){
 const u=(gems/CFG.gemsPerUpgrade-1)%3;let m;
 if(u===0){P.maxHP++;P.hp++;m='MAX HP UP!'}
 else if(u===1){P.spdUp+=CFG.hopSpeedPerUpgrade;m='HOP SPEED UP!'}
 else{P.gooUp+=CFG.gooPerUpgrade;m='GOO POWER UP!'}
 S.up();say(m);fx.push({t:'ring',x:P.x,y:P.y,a:0})}
