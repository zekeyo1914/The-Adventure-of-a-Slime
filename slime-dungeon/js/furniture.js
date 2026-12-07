// ===== LOBBY FURNITURE (pixel art drawn in code; FURN_TILES are the solid tiles) =====
const box=(x,y,w,h,c,hi,lo)=>{R(c,x,y,w,h);if(hi)R(hi,x,y,w,1);if(lo)R(lo,x,y+h-1,w,1)};
function drawShelf(tx,ty){const x=tx*T,y=ty*T-14;shadow(x+16,y+30,14);
 box(x,y,32,30,'#6b4425','#85582f','#3a2a18');R('#2a1a0e',x+2,y+2,28,26);
 [0,1,2].forEach(r=>{const by=y+2+r*9;R('#85582f',x+2,by+7,28,2);let bx=x+3;
  for(let i=0;bx<x+27;i++){const w=2+((i*7+r*3)%3),h=5+((i*5+r)%3);R(['#a33','#38a','#4a4','#c93','#85c','#cc9'][(i+r*2)%6],bx,by+7-h,w,h);bx+=w+1}})}
function drawTable(){const x=21*T,y=12*T;shadow(x+24,y+15,25);
 R('#3a2a18',x+3,y+9,4,7);R('#3a2a18',x+41,y+9,4,7);
 box(x,y+1,48,10,'#8a5a2a','#a97a3a','#4a3018');R('#6b4425',x+2,y+11,44,2);
 R('#ccc',x+8,y-2,4,4);R('#a33',x+9,y-1,2,2);R('#ccc',x+31,y-1,4,4);R('#e8d8b0',x+37,y+3,8,5);R('#c9a35a',x+38,y+4,6,3);
 R('#eee',x+20,y-3,3,5);R('#fd3',x+20,y-6-Math.floor(t*8)%2,3,3)}
function drawStool(tx,ty){const x=tx*T+8,y=ty*T+8;shadow(x,y+6,6);R('#3a2a18',x-4,y+2,2,5);R('#3a2a18',x+2,y+2,2,5);box(x-5,y-1,10,4,'#8a5a2a','#a97a3a','#4a3018')}
function drawBarrel(tx,ty){const x=tx*T+8,y=ty*T+8;shadow(x,y+8,8);
 box(x-6,y-6,12,14,'#6b4425','#85582f','#3a2a18');R('#a97a3a',x-4,y-4,2,10);R('#444',x-6,y-2,12,1);R('#444',x-6,y+4,12,1)}
function drawCrate(tx,ty){const x=tx*T+8,y=ty*T+8;shadow(x,y+8,8);
 box(x-7,y-6,14,14,'#8a5a2a','#a97a3a','#4a3018');R('#4a3018',x-7,y-6,1,14);R('#4a3018',x+6,y-6,1,14);R('#6b4425',x-6,y,12,1);R('#6b4425',x-1,y-5,2,12)}
function drawBed(){const x=4*T,y=19*T;shadow(x+16,y+32,17);
 box(x,y,32,32,'#4a3018','#6b4425');R('#d8d0c0',x+2,y+3,28,27);R('#fff',x+4,y+5,11,8);R('#e8e0d0',x+4,y+5,11,1);
 R('#a33',x+2,y+16,28,14);R('#c55',x+2,y+16,28,2);R('#822',x+2,y+28,28,2);R('#6b4425',x,y+30,3,2);R('#6b4425',x+29,y+30,3,2)}
function drawArmor(){const x=26*T+8,y=12*T;shadow(x,y+15,7);
 R('#3a2a18',x-1,y-2,2,16);R('#3a2a18',x-6,y+13,12,3);
 R('#aab',x-4,y-14,8,7);R('#889',x-4,y-8,8,1);R('#222',x-3,y-11,6,1);R('#c33',x-1,y-17,2,4);
 R('#889',x-6,y-6,12,10);R('#aab',x-6,y-6,12,2);R('#667',x-1,y-5,2,9);R('#aab',x-8,y-6,3,4);R('#aab',x+5,y-6,3,4)}
function drawLectern(){const x=8*T+8,y=10*T;shadow(x,y+15,7);
 R('#4a3018',x-3,y+5,6,11);R('#3a2a18',x-6,y+14,12,2);box(x-8,y+1,16,6,'#85582f','#a97a3a','#4a3018');
 R('#eee',x-7,y-1,7,4);R('#ddd',x,y-1,7,4);R('#5ff',x-1,y-2,2,5);R('#a33',x+5,y-4,1,6);R('#fff',x+5,y-5,2,2)
 if(nearLectern()&&state==='play'){R('#000',x-42,y-26,84,11);txt('E - SAVE/LOAD',x,y-18,'#ff6',6,'center')}
 else txt('JOURNAL',x,y-8+Math.round(Math.sin(t*2)),'#9ab',6,'center')}
function drawShroom(tx,ty){const x=tx*T+8,y=ty*T+8,f=Math.sin(t*3+tx)>0?1:0;shadow(x,y+5,5);
 R('#cfc',x-1,y,2,5);R('#3fd',x-4,y-3,8,3);R('#8fe',x-3,y-3,2,1);R('#cfc',x+4,y+2,1,3);R('#3fd',x+3,y,4,2+f)}
const nearLectern=()=>inLobby&&dist(P,{x:8*T+8,y:10*T+14})<26;

const FURN_TILES=[[8,7],[9,7],[24,7],[25,7],[8,10],[21,12],[22,12],[23,12],[2,14],[3,14],[2,15],[4,19],[5,19],[4,20],[5,20],[26,12]];
const FURN=[
 {y:8*T,fn:()=>drawShelf(8,7)},{y:8*T,fn:()=>drawShelf(24,7)},
 {y:11*T,fn:drawLectern},{y:13*T,fn:drawTable},{y:14*T+14,fn:()=>drawStool(21,13)},{y:14*T+14,fn:()=>drawStool(23,13)},{y:12*T+10,fn:()=>drawStool(22,11)},
 {y:15*T,fn:()=>drawBarrel(2,14)},{y:15*T,fn:()=>drawBarrel(3,14)},{y:16*T,fn:()=>drawCrate(2,15)},
 {y:21*T,fn:drawBed},{y:13*T,fn:drawArmor},
 {y:19*T,fn:()=>drawShroom(2,18)},{y:17*T,fn:()=>drawShroom(27,16)},{y:20*T,fn:()=>drawShroom(26,20)}];
function drawBanners(){[5,24].forEach(tx=>{const x=tx*T+2;R('#6b4425',x-2,70,16,2);R('#7a2a3c',x,72,12,26);R('#5a1f2b',x,72,2,26);R('#c9a35a',x,96,12,2);
 R('#4fcf4f',x+3,82,6,5);R('#8f8',x+4,81,3,1);R('#111',x+4,83,1,2);R('#111',x+7,83,1,2)})}
