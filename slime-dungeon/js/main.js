// ===== BOOT + MAIN LOOP =====
let last=performance.now(),pst=state;
function frame(n){
 const dt=Math.min(.05,(n-last)/1000);last=n;
 uiDt=dt;
 if(state!==pst){pst=state;uiFade=0}uiFade=Math.min(1,uiFade+dt*5);
 bagT=state==='bag'?Math.min(1,bagT+dt*9):0;if(state!=='bag')bagCur=null;
 const pd=padRead();padMenus(pd);
 if(MS.includes(state)){t+=dt;if(!map)gen();draw();g.globalAlpha=uiFade;drawMenu();g.globalAlpha=1}
 else{
  if(state==='play'){updateFade(dt);updateWorld(dt,pd)}
  draw();
  if(state==='bag')drawBag();
  g.globalAlpha=uiFade;if(state==='shop')drawShop();if(state==='stash')drawStash();if(state==='talk')drawTalk();if(state==='save')drawSavePanel();g.globalAlpha=1;
  g.globalAlpha=uiFade;
  if(state==='pause')drawPause();
  if(state==='over')drawOver();
  g.globalAlpha=1}

 if(fade.a>0){g.fillStyle='rgba(0,0,0,'+fade.a+')';g.fillRect(0,0,W,H)}
 requestAnimationFrame(frame)}

function boot(){
 P=newPlayer();floor=1;
 try{if(document.fonts)document.fonts.load('8px "Press Start 2P"')}catch(e){}
 loadAssets(()=>{
  const ph=Object.keys(ASSETS).filter(k=>!IMG[k]);
  if(ph.length)console.info('[assets] using placeholder art for: '+ph.join(', ')+' (set urls in js/config.js)');
  last=performance.now();requestAnimationFrame(frame)})}
boot();
