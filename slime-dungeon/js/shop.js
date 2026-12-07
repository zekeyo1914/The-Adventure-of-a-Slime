// ===== SHOP: the travelling merchant (waits in the start room on every 2nd floor) =====
// Walk up to him and press E (gamepad LB) to talk. Coins picked up in the dungeon are your wallet (P.gold);
// score is separate and is never spent. Stock is random per visit; prices and frequency live in CFG.

// ---------- art (12x14 pixel sprite, drawn in code like the item icons) ----------
const MERCH={p:{H:'#7a52a0',h:'#5a3a6e',f:'#1a1226',e:'#fd3',r:'#6b4425',R:'#8a5a2a',b:'#3a2a18',g:'#fd3',s:'#c9a35a'},d:[
 '....HHHH....','...HhhhhH...','..HhhhhhhH..','..hhffffhh..','..hfeffefh..','..hhffffhh..','..hhhhhhhh..',
 '.ssrRRRRrrs.','.ssrRggRrrs.','.ssrRRRRrrs.','..rrRRRRrr..','..rrbbbbrr..','..rrRRRRrr..','..bbb..bbb..']};
ICONS.heart={p:{r:'#e33',R:'#fbb'},d:['.rr..rr.','rRRrrrrr','rRrrrrrr','rrrrrrrr','.rrrrrr.','..rrrr..','...rr...','........']};

const SHOP={x:50,y:22,w:380,h:226,ry:80,rh:22};
const LINES={
 hi:['Psst, little slime!|Coins for goods. Deal?','Dungeon deals, no refunds!|Have a look.','Fresh off a fallen hero.|Cheap, cheap, cheap!'],
 buy:['Pleasure doing business!','A wise choice, slime.','Sold! Mind the dungeon.'],
 poor:['Not enough coins.|Come back richer!','Ha! Pockets empty?|Find more coins.'],
 full:['Your bag is full!|Use something first.'],
 sold:['Sold out, sorry!'],
 heart:['A bigger heart!|May it never break.']};
const pickLine=k=>LINES[k][ri(0,LINES[k].length-1)].split('|');
let shopSel=0,shopCur=null,shopMsg=[''],shopTyped=0,shopShake=0;

function mkMerchant(x,y){
 const ids=Object.keys(ITEM).sort(()=>Math.random()-.5).slice(0,CFG.shopItems);
 const stock=ids.map(id=>({id,price:CFG.price[id],left:ri(1,3)}));
 stock.push({id:'heart',price:CFG.price.heart,left:1,special:1});
 return{x,y,stock,r:7}}

const entryInfo=e=>e.special?{name:'HEART CRYSTAL',desc:'+1 max heart and heals 1.'}:ITEM[e.id];
const nearMerchant=()=>!!merchant&&dist(P,merchant)<26;
function shopSay(k){shopMsg=pickLine(k);shopTyped=0}
function openShop(){if(state!=='play'||!nearMerchant())return;state='shop';shopSel=0;shopCur=null;shopSay('hi');S.pick()}
function closeShop(){if(state==='shop')state='play'}

function shopBuy(i){const e=merchant.stock[i];if(!e)return;
 if(e.left<=0){shopSay('sold');S.hit();return}
 if(P.gold<e.price){shopSay('poor');shopShake=.3;S.hit();return}
 if(!e.special&&!canAdd(e.id)){shopSay('full');S.hit();return}
 P.gold-=e.price;e.left--;
 if(e.special){P.maxHP++;P.hp=Math.min(P.maxHP,P.hp+1);S.up();shopSay('heart')}
 else{addItem(e.id);S.item();shopSay('buy')}}

const shopRowAt=(x,y)=>{if(x<SHOP.x+8||x>SHOP.x+SHOP.w-8)return -1;const i=Math.floor((y-SHOP.y-SHOP.ry)/SHOP.rh);return i>=0&&i<merchant.stock.length?i:-1};
function shopKey(e){const c=e.code,n=merchant.stock.length;
 if(c==='Escape'||c==='KeyQ'||c==='Tab'||c==='Backspace'){if(!e.repeat)closeShop()}
 else if(c==='ArrowUp'||c==='KeyW')shopSel=(shopSel+n-1)%n;
 else if(c==='ArrowDown'||c==='KeyS')shopSel=(shopSel+1)%n;
 else if(c==='Enter'||c==='Space'||c==='KeyE'){if(!e.repeat)shopBuy(shopSel)}
 return true}
function shopClick(x,y){const i=shopRowAt(x,y);
 if(i>=0){if(shopSel===i)shopBuy(i);else shopSel=i}
 else if(x<SHOP.x||x>SHOP.x+SHOP.w||y<SHOP.y||y>SHOP.y+SHOP.h)closeShop()}

// ---------- in the world ----------
function drawMerchant(){const m=merchant,bob=Math.round(Math.sin(t*2)*.8);
 shadow(m.x,m.y+7,7);drawPix(MERCH,m.x-6,m.y-7+bob,1);
 if(Math.floor(t*4)%2)R('#fd3',m.x-6,m.y-1+bob,1,1); // lantern-glint on his pack
 if(state==='play'&&nearMerchant()){R('#000',m.x-27,m.y-24+bob,54,11);txt('E - TALK',m.x,m.y-16+bob,'#ff6',6,'center')}}

// ---------- the shop screen ----------
function drawShop(){
 const sh=shopShake>0?Math.round(Math.sin(performance.now()/25)*3*shopShake/.3):0;shopShake=Math.max(0,shopShake-uiDt);
 g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,W,H);
 g.save();g.translate(sh,0);
 const X=SHOP.x,Y=SHOP.y,Wd=SHOP.w;
 R('#000',X-1,Y-1,Wd+2,SHOP.h+2);R('#fd3',X,Y,Wd,SHOP.h);R('#141828',X+1,Y+1,Wd-2,SHOP.h-2);
 txt('MERCHANT',X+10,Y+17,'#fd3',10);
 R('#a80',X+Wd-82,Y+8,9,9);R('#fd3',X+Wd-81,Y+9,7,7);R('#fff8',X+Wd-80,Y+10,2,2);
 txt(''+P.gold,X+Wd-10,Y+17,'#fd3',9,'right');
 // portrait + typed dialogue
 R('#0d0f19',X+8,Y+26,Wd-16,50);drawPix(MERCH,X+14,Y+30,3);
 shopTyped+=uiDt*45;const full=shopMsg.join('\n'),shown=full.slice(0,Math.floor(shopTyped)).split('\n');
 shown.forEach((l,i)=>txt(l,X+62,Y+46+i*14,'#dfe',7));
 // stock rows
 merchant.stock.forEach((e,i)=>{const y=Y+SHOP.ry+i*SHOP.rh,info=entryInfo(e),out=e.left<=0,can=P.gold>=e.price;
  R('#000',X+8,y,Wd-16,SHOP.rh-2);R(out?'#10131f':'#232a40',X+9,y+1,Wd-18,SHOP.rh-4);
  g.globalAlpha=out?.35:1;drawIcon(e.special?'heart':e.id,X+14,y+3,2);
  txt(info.name,X+38,y+14,'#fff',7);if(!e.special&&!out)txt('x'+e.left,X+176,y+14,'#789',6);
  g.globalAlpha=1;
  if(out)txt('SOLD OUT',X+Wd-14,y+14,'#678',7,'right');
  else{txt(''+e.price,X+Wd-14,y+14,can?'#fd3':'#a55',8,'right');R('#a80',X+Wd-14-(String(e.price).length*8)-12,y+5,8,8);R('#fd3',X+Wd-14-(String(e.price).length*8)-11,y+6,6,6)}});
 // eased selection frame
 const ty=Y+SHOP.ry+shopSel*SHOP.rh;if(shopCur===null)shopCur=ty;shopCur+=(ty-shopCur)*Math.min(1,uiDt*18);
 R('#ff6',X+8,shopCur,Wd-16,1);R('#ff6',X+8,shopCur+SHOP.rh-3,Wd-16,1);R('#ff6',X+8,shopCur,1,SHOP.rh-2);R('#ff6',X+Wd-9,shopCur,1,SHOP.rh-2);
 const sel=merchant.stock[shopSel],fy=Y+SHOP.ry+merchant.stock.length*SHOP.rh+10;
 txt(entryInfo(sel).desc,W/2,fy,'#bcd',6,'center');
 txt('ENTER BUY   ESC LEAVE',W/2,fy+14,'#678',6,'center');
 g.restore()}
