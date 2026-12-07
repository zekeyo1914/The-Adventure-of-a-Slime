// ===== SMALL HELPERS (canvas, random, drawing primitives) =====
const C=document.getElementById('c'),g=C.getContext('2d');g.imageSmoothingEnabled=false;
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const DIRS=[[0,1],[0,-1],[-1,0],[1,0]];     // facing index -> direction. 0 front/down, 1 back/up, 2 left, 3 right
const FACE=['front','back','left','right']; // facing index -> sheet animation suffix

const R=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
function shadow(x,y,w){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(Math.round(x),Math.round(y),w,w*.4,0,0,6.3);g.fill()}
function txt(s,x,y,c='#fff',sz=8,al='left'){g.font=sz+'px "Press Start 2P",monospace';g.textAlign=al;g.fillStyle='#000';g.fillText(s,x+1,y+1);g.fillStyle=c;g.fillText(s,x,y)}
