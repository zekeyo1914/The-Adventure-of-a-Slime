// ===== INPUT: keyboard, mouse and (optional) gamepad =====
const K={};let mouse=null,clicked=false;

addEventListener('keydown',e=>{startAudio();K[e.code]=1;
 if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 if((state==='play'||state==='bag')&&/^Digit[1-9]$/.test(e.code)){if(!e.repeat&&+e.code[5]<=CFG.bagSlots)useSlot(+e.code[5]-1);return}
 if(menuKey(e))return;
 if(state==='play'&&(e.code==='Tab'||e.code==='KeyI')){openBag();return}
 if(state==='play'&&e.code==='KeyE'&&!e.repeat){interact();return}
 if(e.code==='KeyP'||e.code==='Escape'){if(state==='play')pauseGame();else if(state==='pause')state='play'}});
addEventListener('keyup',e=>K[e.code]=0);
addEventListener('blur',()=>{for(const k in K)K[k]=0}); // never leave a key stuck when the tab loses focus
C.addEventListener('mousemove',e=>{const r=C.getBoundingClientRect();menuHover((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H)});
C.addEventListener('mousedown',e=>{startAudio();const r=C.getBoundingClientRect();
 mouse={x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};
 if(state!=='play'){menuClick(mouse.x,mouse.y);return}
 clicked=true});

// ---- gamepad (standard mapping): stick/dpad move, A slam, X or RT goo, B/RB/LT dodge, Start pause ----
const PAD={prev:{}};
function padRead(){
 const list=(navigator.getGamepads?navigator.getGamepads():[])||[];let p=null;
 for(const x of list)if(x&&x.connected){p=x;break}
 const o={on:!!p,mx:0,my:0,ax:0,ay:0,slam:false,goo:false,dodge:false,edge:{}};
 if(!p)return o;
 const b=i=>!!(p.buttons[i]&&p.buttons[i].pressed),dz=.3,sx=p.axes[0]||0,sy=p.axes[1]||0;
 if(Math.abs(sx)>dz)o.mx=sx;if(Math.abs(sy)>dz)o.my=sy;
 if(b(14))o.mx=-1;if(b(15))o.mx=1;if(b(12))o.my=-1;if(b(13))o.my=1;
 o.ax=p.axes[2]||0;o.ay=p.axes[3]||0;
 o.slam=b(0);o.goo=b(2)||b(7);o.dodge=b(1)||b(5)||b(6);
 const now={talk:b(4),bag:b(3),start:b(9),ok:b(0),back:b(1),up:b(12)||sy<-.6,down:b(13)||sy>.6,left:b(14)||sx<-.6,right:b(15)||sx>.6};
 for(const k in now)o.edge[k]=now[k]&&!PAD.prev[k];
 PAD.prev=now;return o}

// Pad presses drive the menus by feeding the same handler the keyboard uses.
function padMenus(pd){if(!pd.on)return;const e=pd.edge;
 if(e.talk&&state==='play'){interact();return}
 if(e.bag){if(state==='play')openBag();else closeBag();return}
 if(e.start){if(state==='play')pauseGame();else if(state==='pause')state='play';return}
 if(state==='play')return;
 const send=code=>menuKey({code,key:code,repeat:false});
 if(e.up)send('ArrowUp');if(e.down)send('ArrowDown');if(e.left)send('ArrowLeft');if(e.right)send('ArrowRight');
 if(e.ok)send('Enter');if(e.back)send('Escape')}

// Merge keyboard + pad into one movement/action description.
function getInput(pd){
 let mx=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0),my=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0);
 if(pd.on){if(!mx)mx=pd.mx;if(!my)my=pd.my}
 return{mx,my,slam:!!(K.Space||pd.slam),goo:!!(K.KeyJ||pd.goo),dodge:!!(K.ShiftLeft||K.ShiftRight||pd.dodge),
  aim:pd.on&&Math.hypot(pd.ax,pd.ay)>.4?{x:pd.ax,y:pd.ay}:null}}
