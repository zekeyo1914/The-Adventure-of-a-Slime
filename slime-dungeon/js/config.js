// ===== CONFIG: every tuning knob and asset path lives in this file =====
// Internal render resolution, tile size, and map size in tiles.
// The canvas is rendered at W x H and scaled up with nearest-neighbour filtering.
const W=480,H=270,T=16,MW=48,MH=36;

const CFG={
 title:'THE ADVENTURE OF A SLIME',
 // --- player ---
 speed:62,            // base move speed (px/s)
 accel:480,friction:620, // how fast the slime speeds up / glides to a stop (px/s^2). Lower = floatier.
 stride:40,           // pixels travelled per walk-cycle (animation speed follows real movement)
 camLerp:8,           // camera follow smoothness (higher = snappier)
 slamAnimTime:.34,    // length of the jump animation played on a slam
 dodgeSpeed:190,dodgeTime:.22,dodgeCost:15,
 slamCD:.5,slamDmg:2,slamR:24,
 gooCD:.4,gooCost:10,gooDmg:1,gooSpeed:170,
 energyRegen:14,maxHP:5,
 gemsPerUpgrade:5,        // every N gems: +max HP, then +hop speed, then +goo power (cycles)
 hopSpeedPerUpgrade:.08,  // +8% speed per speed upgrade
 gooPerUpgrade:.5,        // +0.5 goo damage per goo upgrade
 // --- enemies. Count = enemyBase + floor*enemyPerFloor. HP and speed grow every floor. ---
 skelHP:3,batHP:1,skelSpeed:34,batSpeed:95,
 enemyBase:3,enemyPerFloor:2,hpPerFloor:.25,speedPerFloor:.03,
 // --- gargoyle mini-boss (every Nth floor; its floor has no key door, the boss guards the stairs) ---
 bossEvery:5,bossHP:18,bossSpeed:26,bossBoltSpeed:70,
 // --- breakable crates ---
 sarcHP:3,coffinHP:2,
 // --- bag + dungeon items (see js/items.js) ---
 bagSlots:8,bagStack:9,
 bombFuse:1.5,bombRadius:40,bombDmg:5,   // bomb: seconds, blast radius (px), damage to enemies
 flaskHeal:3,wardTime:6,hasteTime:12,hasteMult:1.5,lanternTime:45,
 coinValue:5,floorGold:10,   // a coin is worth this many gold; bonus gold for each floor cleared
 shopEvery:2,shopItems:4,    // a merchant waits in the start room every Nth floor, selling this many bag items (+ a heart crystal)
 price:{bomb:15,flask:25,elixir:18,ward:35,tonic:28,oil:22,scroll:30,heart:60},
 itemChest:.7,itemEnemy:.12,itemSarc:.25,itemCoffin:.15,itemRoom:.4  // drop chances (0..1)
};

// ===== ASSETS =====
// These PNGs were cut from your three reference sheets by tools/build_characters.py and tools/build_tileset.py
// (checkerboard removed, frames lined up on one ground baseline, shadows baked in, scaled to the game's 16px tile).
// url:null  -> built-in PLACEHOLDER art drawn in code (render.js) is used for that sheet instead.
// Swap in your own sheet by changing url + the layout; the code needs nothing else.
//
// Character sheets: every animation is ONE ROW: {row, n (frame count), col (first column, default 0)}.
//   fw/fh = frame size.  ax/ay = the pixel in a frame that sits on the ground (feet or shadow).
//   flash = optional white-silhouette sheet (same layout) for hit flashes; without it the whole frame is tinted.
//   Facing keys: front (down), back (up), left, right.
const ASSETS={
 // Slime (tools/build_player2.py): one row per animation, shared by all directions. Left is the right-facing art mirrored in code.
 //   idle 7, walk 7, run 6 (used when hasted / upgraded), attack 7 (the dodge slide), jump 7 (the slam).
 slime:{url:'assets/slime.png',flash:'assets/slime_flash.png',fw:40,fh:40,ax:20,ay:31,fps:11,
  anims:{idle:{row:0,n:7},walk:{row:1,n:7},run:{row:2,n:6},attack:{row:3,n:7},jump:{row:4,n:7}}},
 // Enemies: bat_* 6 frames each, skel_* 8 frames each (skeleton left/right swapped like the slime).
 enemies:{url:'assets/enemies.png',flash:'assets/enemies_flash.png',fw:40,fh:40,ax:20,ay:31,fps:10,
  anims:{bat_front:{row:0,n:6},bat_back:{row:1,n:6},bat_left:{row:2,n:6},bat_right:{row:3,n:6},
         skel_front:{row:4,n:8},skel_back:{row:5,n:8},skel_left:{row:6,n:8},skel_right:{row:7,n:8}}},
 // Tileset atlas (16px tiles). Each entry is [col,row] or [col,row,widthInTiles,heightInTiles]; a list of entries is a
 // set of variants (floor patterns, water frames, torch flicker...). Taller pieces grow upward from the tile's bottom
 // edge and are centred horizontally. wallTop = dark void, wallFace = cobble with ledge, wallFaceUp = upper cobble row.
 tileset:{url:'assets/tileset.png',tile:16,
  map:{floor:[[0,0],[1,0],[2,0]],wallTop:[3,0],wallFaceUp:[4,0],wallFace:[5,0],water:[[6,0],[7,0]],stairs:[8,0],
       doorLocked:[9,0,1,2],gate:[10,0,1,2],spikesDown:[11,0],spikesUp:[12,0],chestClosed:[13,0,2,2],chestOpen:[15,0,2,2],
       statue:[[17,0,2,3],[19,0,1,3],[20,0,1,3]],sarcophagus:[[21,0,2,2],[0,3,2,2]],coffin:[[2,3,2,2],[4,3,2,2]],
       torch:[[6,3,1,2],[7,3,1,2]],key:[8,3],boss:[9,3,3,4],skullPile:[12,3,2,2],skull:[14,3],bones:[15,3,2,1]}}
};
