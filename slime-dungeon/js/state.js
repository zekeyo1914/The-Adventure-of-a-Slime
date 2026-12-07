// ===== SHARED GAME STATE =====
// Tile ids used in `map`.
const TL={FLOOR:0,WALL:1,WATER:2,SPIKE:3,STAIRS:4,STATUE:5,SARC:6,COFFIN:7,DOOR:8,PIT:9};

// state: menu | name | settings | play | bag | shop | pause | over
let state='menu';
let map,rooms,seen,torches,chests,ents,drops,shots,eshots,fx,tileHP,door=null,stairs,stairsOpen=true,decor=[];
let merchant=null,bombs=[],bagSel=0,uiDt=0,bagT=0,bagCur=null,uiFade=1; // ui* = easing helpers for smooth menus
let inLobby=false,WBW=MW*T,WBH=MH*T,STASH=[]; // lobby flag, world pixel bounds for the camera, saved item stash
let floor=1,score=0,gems=0,P,t=0,shake=0,cam={x:0,y:0},notice={s:'',t:0};

const tile=(x,y)=>x<0||y<0||x>=MW||y>=MH?1:map[y*MW+x];
// Walls, statues, crates and locked doors always block. Water blocks everything except flyers.
const solid=(x,y,fly)=>{const v=tile(x/T|0,y/T|0);return v===1||v===5||v===6||v===7||v===8||v===9||(!fly&&v===2)||(merchant!==null&&Math.abs(x-merchant.x)<7&&Math.abs(y-merchant.y)<6)||npcs.some(n=>Math.abs(x-n.x)<7&&Math.abs(y-n.y)<6)};
const say=s=>{notice.s=s;notice.t=2.4};
const sayOnce=s=>{if(notice.s!==s||notice.t<=0)say(s)};
