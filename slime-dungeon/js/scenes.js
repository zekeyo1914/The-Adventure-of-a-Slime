// ===== SCENES: the game-state machine (menu / name / settings / play / pause / over) and world update =====
function newGame(){startLobby()} // every run now begins in the lobby; the cave starts floor 1
function nextFloor(){floor++;score+=50;P.gold+=CFG.floorGold;gen();questEvent('floor',floor)}
function pauseGame(){state='pause';sel=0}
function gameOver(){
 state='over';sel=0;overAt=performance.now();S.die();
 if(floor>BEST.floor)BEST.floor=floor;if(score>BEST.score)BEST.score=score;save()}

function updateWorld(dt,pd){
 t+=dt;
 updatePlayer(dt,fade.dir?{mx:0,my:0}:getInput(pd));
 playerTileEffects();if(inLobby)lobbyTick();
 // chests burst into loot when the slime touches them; the key chest also holds the key
 chests.forEach(c=>{if(!c.open&&dist(c,P)<12){c.open=1;S.chest();score+=30;
  for(let i=0;i<3;i++)addDrop(['coin','gem','potion'][ri(0,2)],c.x+rnd(-8,8),c.y+10+rnd(0,6));
  if(Math.random()<CFG.itemChest)addDrop(rollItem(),c.x+rnd(-8,8),c.y+10+rnd(0,6));
  if(c.key){addDrop('key',c.x,c.y+12);say('A KEY! OPEN THE STAIRWELL DOOR')}}});
 updateShots(dt);updateBombs(dt);updateEnemies(dt);updateEShots(dt);
 // absorb: loot drifts toward the slime and is soaked up on contact
 drops=drops.filter(d=>{const dd=dist(d,P);
  if(ITEM[d.t]&&!canAdd(d.t)){if(dd<10)sayOnce('BAG FULL');return true} // stays on the floor until there is room
  if(dd<10){collectDrop(d);return false}
  if(dd<30){const k=Math.min(1,dt*8);d.x+=(P.x-d.x)*k;d.y+=(P.y-d.y)*k}
  return true});
 fx.forEach(f=>f.a+=dt);fx=fx.filter(f=>f.a<(f.life||.4));
 // fog of war for the minimap
 const px=P.x/T|0,py=P.y/T|0;
 for(let y=-4;y<=4;y++)for(let x=-6;x<=6;x++){const tx=px+x,ty=py+y;if(tx>=0&&ty>=0&&tx<MW&&ty<MH)seen[ty*MW+tx]=1}
 {const k=1-Math.exp(-dt*CFG.camLerp);
  cam.x+=(clamp(P.x+P.vx*.2-W/2,0,WBW-W)-cam.x)*k;cam.y+=(clamp(P.y+P.vy*.2-H/2,0,WBH-H)-cam.y)*k}
 notice.t=Math.max(0,notice.t-dt);shake=Math.max(0,shake-dt*10)}
