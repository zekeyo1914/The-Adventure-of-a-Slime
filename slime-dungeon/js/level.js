// ===== PROCEDURAL FLOOR GENERATION =====
// Rooms + corridors, moats, spikes, breakable crates, statues, chests, torches, a locked stairwell
// vault with a key chest (normal floors) or a gargoyle guarding the stairs (every Nth floor).
const setT=(x,y,v)=>{if(x>=0&&y>=0&&x<MW&&y<MH)map[y*MW+x]=v};

// A random plain-floor tile inside room r (never the room centre), or null.
function freeTile(r){
 for(let k=0;k<30;k++){const x=ri(r.x,r.x+r.w-1),y=ri(r.y,r.y+r.h-1);
  if(map[y*MW+x]===TL.FLOOR&&!(x===r.cx&&y===r.cy))return{x,y}}
 return null}

// Flood fill over tiles the player can actually walk on (locked doors, water, crates and statues block).
function floodFill(sx,sy){
 const seenR=new Uint8Array(MW*MH),q=[sy*MW+sx];seenR[q[0]]=1;
 const walk=v=>v===TL.FLOOR||v===TL.SPIKE||v===TL.STAIRS;
 for(let h=0;h<q.length;h++){const x=q[h]%MW,y=q[h]/MW|0;
  for(const d of DIRS){const nx=x+d[0],ny=y+d[1];if(nx<0||ny<0||nx>=MW||ny>=MH)continue;
   const j=ny*MW+nx;if(!seenR[j]&&walk(map[j])){seenR[j]=1;q.push(j)}}}
 return seenR}

// Build until a floor passes the reachability check (the last attempt is accepted regardless).
function gen(){inLobby=false;WBW=MW*T;WBH=MH*T;let ok=false;for(let a=0;a<80&&!ok;a++)ok=buildFloor(a===79)}

function buildFloor(force){
 const boss=floor%CFG.bossEvery===0;
 map=new Uint8Array(MW*MH).fill(TL.WALL);seen=new Uint8Array(MW*MH);
 rooms=[];torches=[];chests=[];ents=[];drops=[];bombs=[];merchant=null;npcs=[];shots=[];eshots=[];fx=[];decor=[];tileHP={};door=null;stairsOpen=!boss;

 // 1) rooms (rejection sampled so they never touch)
 for(let i=0;i<200&&rooms.length<9;i++){
  const w=ri(6,10),h=ri(5,8),x=ri(2,MW-w-2),y=ri(2,MH-h-2);
  if(rooms.some(r=>x<r.x+r.w+2&&x+w+2>r.x&&y<r.y+r.h+2&&y+h+2>r.y))continue;
  rooms.push({x,y,w,h,cx:x+(w>>1),cy:y+(h>>1)})}
 if(rooms.length<4&&!force)return false;
 rooms.forEach(r=>{for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)setT(x,y,TL.FLOOR)});

 // 2) L-shaped 2-wide corridors chaining room i-1 -> i
 for(let i=1;i<rooms.length;i++){const a=rooms[i-1],b=rooms[i];let x=a.cx,y=a.cy;
  while(x!==b.cx){setT(x,y,0);setT(x,y+1,0);x+=Math.sign(b.cx-x)}
  while(y!==b.cy){setT(x,y,0);setT(x+1,y,0);y+=Math.sign(b.cy-y)}}

 const first=rooms[0],last=rooms[rooms.length-1],mids=rooms.slice(1,-1);
 const corners=r=>[[r.x,r.y],[r.x+r.w-1,r.y],[r.x,r.y+r.h-1],[r.x+r.w-1,r.y+r.h-1]];
 const statueAt=(x,y)=>{if(map[y*MW+x]===TL.FLOOR)map[y*MW+x]=TL.STATUE};

 // 3) start room: just a couple of corner statues for flavour
 corners(first).forEach(c=>{if(Math.random()<.4)statueAt(c[0],c[1])});

 // 4) middle rooms: moat, spikes, crates, statues, chests
 mids.forEach(r=>{
  if(r.w>7&&Math.random()<.6){const wx=r.x+2,wy=r.y+2,ww=r.w-4,wh=Math.max(1,r.h-4);
   for(let y=wy;y<wy+wh;y++)for(let x=wx;x<wx+ww;x++)
    if(!(x===r.cx&&y===r.cy)&&(x===wx||x===wx+ww-1||y===wy||y===wy+wh-1)&&Math.random()<.5)setT(x,y,TL.WATER)}
  for(let k=0,n=ri(1,3);k<n;k++){const p=freeTile(r);if(p)setT(p.x,p.y,TL.SPIKE)}
  for(let k=0,n=ri(0,2);k<n;k++){const p=freeTile(r);if(p)setT(p.x,p.y,TL.SARC)}
  for(let k=0,n=ri(0,2);k<n;k++){const p=freeTile(r);if(p)setT(p.x,p.y,TL.COFFIN)}
  corners(r).forEach(c=>{if(Math.random()<.15)statueAt(c[0],c[1])});
  if(Math.random()<.5){const x=ri(r.x+1,r.x+r.w-2),y=r.y+1;if(map[y*MW+x]===TL.FLOOR)chests.push({x:x*T+8,y:y*T+8,open:0})}});

 // 5) last room: boss arena OR the locked stairwell vault
 let bossSpot=null,gate=null;
 if(boss){
  const sx=last.cx,sy=last.y+last.h-2;
  setT(sx,sy,TL.STAIRS);stairs={x:sx*T+8,y:sy*T+8};gate={x:sx,y:sy};
  corners(last).forEach(c=>statueAt(c[0],c[1]));
  bossSpot={x:last.cx*T+8,y:(last.y+1)*T+8}}
 else{
  const cx=last.cx,cy=last.cy;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)setT(cx+dx,cy+dy,TL.WALL);
  setT(cx,cy,TL.STAIRS);stairs={x:cx*T+8,y:cy*T+8};
  const d=DIRS[ri(0,3)];setT(cx+d[0],cy+d[1],TL.DOOR);
  door={tx:cx+d[0],ty:cy+d[1],x:(cx+d[0])*T+8,y:(cy+d[1])*T+8,ox:cx+2*d[0],oy:cy+2*d[1]};
  gate={x:door.ox,y:door.oy};
  // the key lives in a chest somewhere in the middle of the dungeon
  const kr=mids.length?mids[ri(0,mids.length-1)]:first,p=freeTile(kr);
  if(p)chests.push({x:p.x*T+8,y:p.y*T+8,open:0,key:1});
  else if(!force)return false}

 // 6) everything the player needs must be reachable from the start room
 if(!force){
  const reach=floodFill(first.cx,first.cy);
  if(!reach[gate.y*MW+gate.x])return false;
  if(!boss&&!chests.some(c=>c.key&&reach[(c.y/T|0)*MW+(c.x/T|0)]))return false}

 // 7) torches on wall faces
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++)
  if(map[y*MW+x]===TL.WALL&&map[(y+1)*MW+x]===TL.FLOOR&&Math.random()<.07)torches.push({x:x*T+8,y:y*T+13,p:rnd(0,6)});

 // 7b) floor decoration (skulls and bones; drawn only when the tileset is loaded, never blocks movement)
 rooms.slice(1).forEach(r=>{for(let k=0,n=ri(0,2);k<n;k++){const p=freeTile(r);
  if(p)decor.push({t:['skullPile','skull','bones'][ri(0,2)],x:p.x*T+8,y:p.y*T+12+ri(-2,2),v:ri(0,9)})}});

 // 7c) dungeon items lying around the middle rooms (and sometimes the start room, as a head start)
 mids.concat(Math.random()<.3?[first]:[]).forEach(r=>{if(Math.random()<CFG.itemRoom){const p=freeTile(r);
  if(p)drops.push({x:p.x*T+8,y:p.y*T+8,t:rollItem(),b:rnd(0,6)})}});

 // 7d) the travelling merchant waits in the start room on every Nth floor
 if(floor%CFG.shopEvery===0){const p=freeTile(first);if(p)merchant=mkMerchant(p.x*T+8,p.y*T+8)}

 // 7e) wandering dungeon NPCs (Wick, Ilsa)
 spawnNpcs(first,mids,boss);

 // 8) player
 Object.assign(P,{x:first.cx*T+8,y:first.cy*T+8,vx:0,vy:0,face:0,ph:0,dodge:0,inv:0,slamCD:0,gooCD:0,hurt:0,moving:0,key:0,r:5,aspd:0,slamAnim:0});
 cam.x=clamp(P.x-W/2,0,MW*T-W);cam.y=clamp(P.y-H/2,0,MH*T-H);

 // 9) enemies (fewer on boss floors; they spawn on free floor tiles, never in the start room)
 const pool=boss?mids:rooms.slice(1),n=Math.round((CFG.enemyBase+floor*CFG.enemyPerFloor)*(boss?.5:1));
 const spawn=pool.length?pool:[first];
 for(let i=0;i<n;i++){const p=freeTile(spawn[ri(0,spawn.length-1)]);if(!p)continue;
  ents.push(mkEnemy(Math.random()<.35?'bat':'skel',p.x*T+8,p.y*T+8))}
 if(boss)ents.push(mkBoss(bossSpot.x,bossSpot.y));

 say((boss?'FLOOR '+floor+' - A GARGOYLE GUARDS THE STAIRS':'FLOOR '+floor+' - FIND THE KEY')+(merchant?' + MERCHANT':''));
 return true}
