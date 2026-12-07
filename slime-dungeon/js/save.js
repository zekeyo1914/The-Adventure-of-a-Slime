// ===== SAVE / LOAD: three slots in localStorage ('slimeSlots') =====
// Saved: slime name, bag, stash, quest + story progress and best records. Open it from the JOURNAL lectern in the lobby (E),
// or from LOAD GAME on the title screen. (The stash and quests also autosave to the normal 'slimeDungeon' key.)
let slots=[null,null,null],saveFrom='menu',saveSel=0,savePend=null,saveMsg='';
function readSlots(){try{const a=JSON.parse(localStorage.getItem('slimeSlots')||'[]');slots=[0,1,2].map(i=>a[i]||null)}catch(e){slots=[null,null,null]}}
function writeSlots(){try{localStorage.setItem('slimeSlots',JSON.stringify(slots))}catch(e){}}
const clone=o=>JSON.parse(JSON.stringify(o));
const snapshot=()=>({name:NAME,stash:clone(STASH),bag:clone(P.bag),meta:clone(META),best:clone(BEST),t:new Date().toISOString().slice(0,16).replace('T',' ')});
function openSave(from){readSlots();saveFrom=from;state='save';saveSel=0;savePend=null;saveMsg='';S.pick()}
function closeSave(){if(state!=='save')return;if(saveFrom==='menu'){state='menu';sel=1}else state='play'}
function doSave(i){if(saveFrom==='menu'){S.hit();return}
 if(slots[i]&&!(savePend&&savePend.k==='s'&&savePend.i===i)){savePend={k:'s',i};saveMsg='PRESS AGAIN TO OVERWRITE';S.hit();return}
 slots[i]=snapshot();writeSlots();save();savePend=null;saveMsg='SAVED TO SLOT '+(i+1);S.up()}
function doLoad(i){const d=slots[i];if(!d){S.hit();return}
 NAME=d.name||'Slimey';STASH=clone(d.stash||[]);META=Object.assign({done:{},active:{},story:{}},clone(d.meta||{}));BEST=Object.assign({floor:0,score:0},d.best);
 save();startLobby();P.bag=clone(d.bag||[]);say('GAME LOADED - SLOT '+(i+1));S.up()}
function doDelete(i){if(!slots[i]){S.hit();return}
 if(!(savePend&&savePend.k==='d'&&savePend.i===i)){savePend={k:'d',i};saveMsg='PRESS AGAIN TO DELETE';S.hit();return}
 slots[i]=null;writeSlots();savePend=null;saveMsg='SLOT '+(i+1)+' DELETED';S.crate()}
function saveKey(e){const c=e.code;
 if(c==='Escape'){if(!e.repeat)closeSave()}
 else if(c==='ArrowUp'||c==='KeyW'){saveSel=(saveSel+2)%3;savePend=null;saveMsg='';S.hop()}
 else if(c==='ArrowDown'||c==='KeyS'){saveSel=(saveSel+1)%3;savePend=null;saveMsg='';S.hop()}
 else if(c==='Enter'||c==='Space'){if(!e.repeat)saveFrom==='menu'?doLoad(saveSel):doSave(saveSel)}
 else if(c==='KeyL'){if(!e.repeat)doLoad(saveSel)}
 else if(c==='KeyX'||c==='Delete'){if(!e.repeat)doDelete(saveSel)}
 return true}

const SV={x:52,y:24,w:376,h:222};
const slotRect=i=>({x:SV.x+10,y:SV.y+34+i*50,w:SV.w-20,h:46});
const BTNS=['SAVE','LOAD','DELETE'],btnRect=k=>({x:SV.x+12+k*98,y:SV.y+SV.h-30,w:90,h:18});
const inR=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
function saveHover(x,y){for(let i=0;i<3;i++)if(inR(slotRect(i),x,y)&&saveSel!==i){saveSel=i;savePend=null}}
function saveClick(x,y){
 for(let i=0;i<3;i++)if(inR(slotRect(i),x,y)){saveSel=i;savePend=null;return}
 for(let k=0;k<3;k++)if(inR(btnRect(k),x,y)){[doSave,doLoad,doDelete][k](saveSel);return}
 if(!inR(SV,x,y))closeSave()}
function drawSavePanel(){
 g.fillStyle='rgba(0,0,0,.7)';g.fillRect(0,0,W,H);
 R('#000',SV.x-1,SV.y-1,SV.w+2,SV.h+2);R('#6cf',SV.x,SV.y,SV.w,SV.h);R('#141828',SV.x+1,SV.y+1,SV.w-2,SV.h-2);
 txt(saveFrom==='menu'?'LOAD GAME':'JOURNAL - SAVE / LOAD',SV.x+10,SV.y+18,'#6cf',9);
 slots.forEach((d,i)=>{const r=slotRect(i),on=saveSel===i;
  R('#000',r.x,r.y,r.w,r.h);R(on?'#2a3252':'#1b2036',r.x+1,r.y+1,r.w-2,r.h-2);
  if(on){R('#ff6',r.x,r.y,r.w,1);R('#ff6',r.x,r.y+r.h-1,r.w,1);R('#ff6',r.x,r.y,1,r.h);R('#ff6',r.x+r.w-1,r.y,1,r.h)}
  txt('SLOT '+(i+1),r.x+8,r.y+14,'#9ab',7);
  if(!d){txt('- EMPTY -',r.x+8,r.y+34,'#567',7);return}
  txt(d.name,r.x+76,r.y+14,'#cfc',8);txt(d.t,r.x+r.w-8,r.y+14,'#678',6,'right');
  const q=Object.keys((d.meta&&d.meta.done)||{}).length,si=(d.stash||[]).reduce((a,s)=>a+s.n,0);
  txt('BEST FLOOR '+((d.best&&d.best.floor)||0)+'   QUESTS '+q+'/'+QUESTS.length+'   STASH '+si+' ITEMS',r.x+8,r.y+35,'#bcd',6)});
 BTNS.forEach((b,k)=>{const r=btnRect(k),dis=b==='SAVE'?saveFrom==='menu':!slots[saveSel];
  R('#000',r.x,r.y,r.w,r.h);R(dis?'#12141f':'#2a3a5a',r.x+1,r.y+1,r.w-2,r.h-2);txt(b,r.x+r.w/2,r.y+13,dis?'#456':'#fff',7,'center')});
 txt(saveMsg||(saveFrom==='menu'?'ENTER LOAD   X DELETE   ESC BACK':'ENTER SAVE   L LOAD   X DELETE   ESC BACK'),SV.x+SV.w/2,SV.y+SV.h-5,saveMsg?'#ff6':'#678',6,'center')}
