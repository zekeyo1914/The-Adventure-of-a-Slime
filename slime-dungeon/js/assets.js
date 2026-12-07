// ===== ASSET LOADER + SHEET SLICING =====
// Point a url in ASSETS (config.js) at your PNG and the game slices it using the layout there.
// Any sheet that is missing or fails to load silently falls back to the placeholder art in render.js.
// Images are only ever drawn, never read back, so this works when index.html is opened straight from disk.
const IMG={};

function loadAssets(done){
 const jobs=[];
 Object.keys(ASSETS).forEach(k=>{if(ASSETS[k].url)jobs.push([k,ASSETS[k].url]);if(ASSETS[k].url&&ASSETS[k].flash)jobs.push([k+'_flash',ASSETS[k].flash])});
 let left=jobs.length;if(!left){done();return}
 jobs.forEach(([k,url])=>{const im=new Image();
  im.onload=()=>{IMG[k]=im;if(!--left)done()};
  im.onerror=()=>{console.warn('[assets] could not load',url,'- using placeholder art for',k);if(!--left)done()};
  im.src=url})}

// Offscreen buffer used to tint a frame solid white when there is no *_flash silhouette sheet.
const FC=document.createElement('canvas');FC.width=FC.height=128;
const fcg=FC.getContext('2d');fcg.imageSmoothingEnabled=false;

// Draw one animation frame with its anchor (feet/shadow point) placed at world (x,y).
// sx/sy scale around the anchor (used for squash and stretch). Returns false if the sheet isn't loaded.
function blitFrame(name,anim,fi,x,y,sx=1,sy=1,flash=false,flip=false){
 const im=IMG[name],SP=ASSETS[name];if(!im)return false;
 const a=SP.anims[anim];if(!a)return false;
 const f=(((fi|0)%a.n)+a.n)%a.n,col=(a.col||0)+f,sxp=col*SP.fw,syp=a.row*SP.fh;
 const dw=Math.round(SP.fw*sx),dh=Math.round(SP.fh*sy),dy=Math.round(y-SP.ay*sy);let dx=Math.round(x-SP.ax*sx);
 if(flip){g.save();g.translate(Math.round(x),0);g.scale(-1,1);dx=-Math.round(SP.ax*sx)} // mirrored around the anchor (sheets are centred on it)
 g.drawImage(im,sxp,syp,SP.fw,SP.fh,dx,dy,dw,dh);
 if(flash){
  const fm=IMG[name+'_flash'];
  if(fm){const ga=g.globalAlpha;g.globalAlpha=ga*.92;g.drawImage(fm,sxp,syp,SP.fw,SP.fh,dx,dy,dw,dh);g.globalAlpha=ga} // body only, shadow stays
  else{
   fcg.clearRect(0,0,128,128);fcg.globalCompositeOperation='source-over';
   fcg.drawImage(im,sxp,syp,SP.fw,SP.fh,0,0,SP.fw,SP.fh);
   fcg.globalCompositeOperation='source-atop';fcg.fillStyle='#fff';fcg.fillRect(0,0,SP.fw,SP.fh);
   fcg.globalCompositeOperation='source-over';
   g.drawImage(FC,0,0,SP.fw,SP.fh,dx,dy,dw,dh)}}
 if(flip)g.restore();
 return true}

// Draw a named tile from the tileset; (px,py) is the tile's top-left in world space.
// Pieces wider than one tile are centred on it; taller pieces grow upward from the tile's bottom edge.
function blitTile(name,px,py,variant){
 const im=IMG.tileset;if(!im)return false;
 let m=ASSETS.tileset.map[name];if(!m)return false;
 if(Array.isArray(m[0]))m=m[(variant||0)%m.length];
 const ts=ASSETS.tileset.tile,dw=(m[2]||1)*ts,dh=(m[3]||1)*ts;
 g.drawImage(im,m[0]*ts,m[1]*ts,dw,dh,px+((T-dw)>>1),py+T-dh,dw,dh);return true}
