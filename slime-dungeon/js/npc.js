// ===== NPCS: dialogue, quests and stories =====
// Lobby: BRIN (quest giver) and ELDER MOSS (storyteller). Dungeon (non-boss floors 2+, random): WICK (quest) and ILSA (ghost, story).
// Quest/story progress lives in META and is saved with the game. Tune text and rewards in QUESTS / STORY below.
let npcs=[],META={done:{},active:{},story:{}};

const NPC_DEF={moss:{name:'ELDER MOSS',kind:'story'},brin:{name:'BRIN',kind:'quest'},wick:{name:'WICK',kind:'quest'},ilsa:{name:'ILSA',kind:'story'}};
const NPC_PAL={ // same hooded sprite as the merchant, recoloured
 moss:{H:'#c8d2e0',h:'#9fb0c8',f:'#1a1226',e:'#fff',r:'#2f6a45',R:'#4b8a62',b:'#2a2a20',g:'#fd3',s:'#e8e8f0'},
 brin:{H:'#c0622a',h:'#8a4519',f:'#2a1a12',e:'#fd3',r:'#2f4f8a',R:'#4468b0',b:'#3a2a18',g:'#fd3',s:'#d9b27a'},
 wick:{H:'#6a6a70',h:'#48484e',f:'#14141a',e:'#f84',r:'#5e4e30',R:'#7d6a42',b:'#2a2014',g:'#a96',s:'#8a8a90'},
 ilsa:{H:'#a8ffff',h:'#5fd0d0',f:'#0c2a2a',e:'#fff',r:'#3a9a9a',R:'#7ddede',b:'#3a9a9a',g:'#cff',s:'#9ee'}};
const mkNpc=(id,tx,ty)=>({id,x:tx*T+8,y:ty*T+8,r:7,ic:{p:NPC_PAL[id],d:MERCH.d}});

// reward: {items:[[id,count]...],gold:n}. kind: kill | coin | gem | floor | boss | deliver (hand over `item` x n from the bag)
const QUESTS=[
 {id:'b1',by:'brin',name:'PEST CONTROL',kind:'kill',n:8,reward:{items:[['flask',2]]},hint:'Smash skeletons and bats in the dungeon.',
  intro:['Name is Brin, quartermaster of this hall. Business is slow: skeletons keep eating my supply runs.','Smash 8 of those rattling pests and I will make it worth your while.'],
  done:['Eight! Ha! You are a natural.','Take these flasks as thanks.']},
 {id:'b2',by:'brin',name:'LOOSE CHANGE',kind:'coin',n:15,reward:{items:[['bomb',3]]},hint:'Pick up coins down in the dungeon.',
  intro:['Coins, little slime. The merchants never stop asking for them.','Scoop up 15 coins down there and I will pay you in something that goes bang.'],
  done:['That jingles nicely.','Here, bombs. Do not light them indoors.']},
 {id:'b3',by:'brin',name:'DEEPER DOWN',kind:'floor',n:4,reward:{items:[['ward',2],['elixir',1]]},hint:'Reach floor 4.',
  intro:['They say the fourth floor has the best view. Nobody has come back to confirm it.','Reach floor 4 and report. Charms for the brave.'],
  done:['You went all the way down and came back!','Wear these wards well.']},
 {id:'b4',by:'brin',name:'SHINY ORDER',kind:'gem',n:5,reward:{items:[['tonic',2],['oil',2]]},hint:'Collect gems.',
  intro:['A client wants five gems. Pretty ones. Do not ask who.','Bring them by absorbing them, you know how it works.'],
  done:['Lovely. My client will be thrilled.','Some tonics and lantern oil for you.']},
 {id:'b5',by:'brin',name:'STONE BREAKER',kind:'boss',n:1,reward:{items:[['flask',3],['scroll',2]]},hint:'Defeat a gargoyle (every 5th floor).',
  intro:['Brume the gargoyle ruins my trade routes every fifth floor.','Crack that statue and you will be a legend in this hall.'],
  done:['Brume is rubble! I do not believe it!','Take the good stuff, you earned it.']},
 {id:'w1',by:'wick',name:'LOST SUPPLIES',kind:'deliver',item:'flask',n:1,reward:{gold:40,items:[['elixir',1]]},hint:'Bring Wick a health flask.',
  intro:['Hrrm. A traveller. Name is Wick. My old bones ache.','Spare a health flask? I will make it worth your while.'],
  done:['Ahh, much better. Bless you.','A little gold and an elixir for the road.']},
 {id:'w2',by:'wick',name:'BLOCKED ROAD',kind:'deliver',item:'bomb',n:2,reward:{gold:60,items:[['ward',1]]},hint:'Bring Wick 2 bombs.',
  intro:['Rubble blocks my way home. Two bombs would clear it.','Find me two and I will pay you.'],
  done:['Boom! The road is open.','Coins and a ward charm, as promised.']},
 {id:'w3',by:'wick',name:'QUIET HALLS',kind:'kill',n:6,reward:{gold:50,items:[['scroll',1],['flask',2]]},hint:'Defeat monsters.',
  intro:['The skeletons rattle all night. I cannot sleep.','Silence six of them, would you?'],
  done:['Blessed quiet. I can finally rest.','This is for you.']}];
const qById=id=>QUESTS.find(q=>q.id===id);
const bagCount=id=>P.bag.reduce((a,s)=>a+(s.id===id?s.n:0),0);
const progress=q=>q.kind==='deliver'?Math.min(q.n,bagCount(q.item)):(META.active[q.id]||0);

const NPC_IDLE={brin:['You cleared my whole list, little slime.','Keep diving. I will think of more work.'],wick:['Thank you for everything. These old bones rest easy now.']};
const STORY={
 moss:[
  {req:0,t:['Ah, a little slime! Few of your kind wander up here.','Long ago this hall was the cellar of Castle Gloam. The castle is gone. Only the dungeon below remembers it.']},
  {req:2,t:['The skeletons? Castle guards, my dear. They never stopped their watch.','Their lord, Count Vael, sealed the stairs and swore nothing would leave. Nothing came back, either.']},
  {req:3,t:['The Count kept a pet gargoyle named Brume. It sleeps as stone until someone nears the stairs.','Every fifth floor Brume wakes, guarding the way down because Vael ordered it, long after he was gone.']},
  {req:5,t:['Why do slimes matter? You are made of everything the dungeon sheds: dew, dust, forgotten magic.','The dungeon cannot hold you the way it holds men. That is why the stairs let you pass.']},
  {req:8,t:['At the very bottom lies the Count\'s heart, still beating in a jar of teal flame.','The ghost-flames on the walls are its beats. Quiet them, little slime. Or end them.']}],
 ilsa:[
  {req:0,t:['...You can see me? Few can. I am Ilsa, once of the castle kitchens.','The night the stairs were sealed I carried soup to the guards. I never found my way back up.']},
  {req:2,t:['The skeletons know me. They bow, in their way. They remember kindness, even without hearts.','Count Vael was not cruel at first. Grief made him so.']},
  {req:4,t:['His daughter, Lyra, turned to stone the day the plague came. He carved every statue down here in her memory.','Break nothing sacred, little one. Some statues are only sad.']}]};
const STORY_END={moss:['I have told you all I know. The rest is yours to write, little slime.'],ilsa:['Go gently. If you reach the bottom, say hello to Lyra for me.']};

// ---------- quest logic ----------
function questEvent(kind,amt){QUESTS.forEach(q=>{if(q.kind!==kind||META.active[q.id]===undefined)return;
 const was=META.active[q.id],v=kind==='floor'?Math.max(was,amt):Math.min(q.n,was+amt);META.active[q.id]=v;
 if(v>=q.n&&was<q.n){say('QUEST DONE: '+q.name+' - SEE '+NPC_DEF[q.by].name);S.up();save()}})}

function giveReward(r){
 const toStash=id=>putStack(STASH,{id,n:1},STASH_CAP)===0,toBag=id=>addItem(id);
 (r.items||[]).forEach(([id,n])=>{for(let k=0;k<n;k++)(inLobby?toStash(id)||toBag(id):toBag(id)||toStash(id))});
 if(r.gold){P.gold+=r.gold;fx.push({t:'text',s:'+'+r.gold+' GOLD',x:P.x,y:P.y-8,a:0,life:1,c:'#fd3'})}}
function turnIn(q){
 if(q.kind==='deliver'){let need=q.n;for(let i=P.bag.length-1;i>=0&&need>0;i--){const s=P.bag[i];if(s.id!==q.item)continue;const k=Math.min(need,s.n);s.n-=k;need-=k;if(s.n<=0)P.bag.splice(i,1)}}
 giveReward(q.reward);META.done[q.id]=1;delete META.active[q.id];S.up();
 say('QUEST COMPLETE! REWARD IN '+(inLobby?'STASH':'BAG'));save()}

// ---------- talking ----------
const nearNpc=()=>{let b=null,bd=26;npcs.forEach(n=>{const d=dist(P,n);if(d<bd){bd=d;b=n}});return b};
function wrap(s,n){const out=[];let l='';s.split(' ').forEach(w=>{if((l+' '+w).trim().length>n){out.push(l);l=w}else l=(l+' '+w).trim()});out.push(l);return out}
let dlg=null;
function openDlg(n,pages,opt={}){dlg={n,pages:pages.map(p=>wrap(p,50)),i:0,typed:0,choices:opt.choices||null,cs:0,end:opt.end||null};state='talk';S.pick()}
function closeDlg(){const e=dlg&&dlg.end;dlg=null;if(state==='talk')state='play';if(e)e()}
function dlgAdvance(){if(!dlg)return;const full=dlg.pages[dlg.i].join('').length;
 if(dlg.typed<full){dlg.typed=full;return}
 if(dlg.i<dlg.pages.length-1){dlg.i++;dlg.typed=0;S.pick();return}
 if(dlg.choices){const c=dlg.choices[dlg.cs];dlg=null;state='play';c.fn();return}
 closeDlg()}
function talkKey(e){const c=e.code;if(!dlg)return true;
 if(c==='Escape'){if(!e.repeat)closeDlg()}
 else if(c==='Enter'||c==='Space'||c==='KeyE'){if(!e.repeat)dlgAdvance()}
 else if(dlg.choices&&(c==='ArrowLeft'||c==='KeyA'||c==='ArrowUp'||c==='KeyW')){dlg.cs=(dlg.cs+dlg.choices.length-1)%dlg.choices.length;S.hop()}
 else if(dlg.choices&&(c==='ArrowRight'||c==='KeyD'||c==='ArrowDown'||c==='KeyS')){dlg.cs=(dlg.cs+1)%dlg.choices.length;S.hop()}
 return true}
const talkClick=()=>dlgAdvance();

function talkTo(n){NPC_DEF[n.id].kind==='quest'?talkQuest(n):talkStory(n)}
function talkQuest(n){
 const list=QUESTS.filter(q=>q.by===n.id),act=list.find(q=>META.active[q.id]!==undefined);
 if(act){const p=progress(act);
  if(p>=act.n)return openDlg(n,act.done,{end:()=>turnIn(act)});
  return openDlg(n,['Still on "'+act.name+'": '+p+' of '+act.n+'.',act.hint])}
 const nx=list.find(q=>!META.done[q.id]);
 if(!nx)return openDlg(n,NPC_IDLE[n.id]);
 openDlg(n,nx.intro,{choices:[{l:'ACCEPT',fn:()=>{META.active[nx.id]=0;S.up();say('QUEST: '+nx.name);save()}},{l:'NOT NOW',fn:()=>{}}]})}
function talkStory(n){
 const ch=STORY[n.id],k=META.story[n.id]||0,deep=Math.max(BEST.floor,inLobby?0:floor);
 if(k>=ch.length)return openDlg(n,STORY_END[n.id]);
 const c=ch[k];
 if(c.req>deep)return openDlg(n,['There is more to tell, but you have not seen enough yet.','Reach floor '+c.req+' of the dungeon, then come back to me.']);
 openDlg(n,c.t,{end:()=>{META.story[n.id]=k+1;S.up();save()}})}

function npcMark(n){
 if(NPC_DEF[n.id].kind==='story'){const k=META.story[n.id]||0,c=STORY[n.id][k];return c&&c.req<=Math.max(BEST.floor,inLobby?0:floor)?'!':''}
 const list=QUESTS.filter(q=>q.by===n.id),act=list.find(q=>META.active[q.id]!==undefined);
 if(act)return progress(act)>=act.n?'?':'';
 return list.some(q=>!META.done[q.id])?'!':''}

// Dungeon visitors: Wick and Ilsa wander the middle rooms of ordinary floors from floor 2 on.
function spawnNpcs(first,mids,boss){npcs=[];if(boss||floor<2)return;
 const pool=mids.length?mids:[first],place=id=>{const p=freeTile(pool[ri(0,pool.length-1)]);if(p)npcs.push(mkNpc(id,p.x,p.y))};
 if(QUESTS.some(q=>q.by==='wick'&&!META.done[q.id])&&Math.random()<.5)place('wick');
 if((META.story.ilsa||0)<STORY.ilsa.length&&Math.random()<.45)place('ilsa')}

// ---------- drawing ----------
function drawNpc(n){const gh=n.id==='ilsa',bob=Math.round(Math.sin(t*2+n.x)*(gh?2:.8));
 if(gh)g.globalAlpha=.65+.2*Math.sin(t*3);else shadow(n.x,n.y+7,7);
 drawPix(n.ic,n.x-6,n.y-7+bob-(gh?3:0),1);g.globalAlpha=1;
 const mk=npcMark(n);if(mk)txt(mk,n.x,n.y-12+bob+Math.round(Math.sin(t*5)),mk==='?'?'#6f6':'#fd3',8,'center');
 if(state==='play'&&nearNpc()===n){R('#000',n.x-27,n.y-36,54,11);txt('E - TALK',n.x,n.y-28,'#ff6',6,'center')}}
const npcObjs=list=>npcs.forEach(n=>list.push({y:n.y+7,fn:()=>drawNpc(n)}));
const npcLights=()=>npcs.forEach(n=>lamp(n.x-cam.x,n.y-cam.y,n.id==='ilsa'?46:34,.7));

function drawTalk(){if(!dlg)return;
 const n=dlg.n,x=16,y=H-96,w=448,h=88,col=NPC_DEF[n.id].kind==='quest'?'#fd3':'#6cf';
 R('#000',x-1,y-1,w+2,h+2);R(col,x,y,w,h);R('#141828',x+1,y+1,w-2,h-2);
 R('#0d0f19',x+6,y+6,56,h-12);drawPix(n.ic,x+14,y+14,3);
 txt(NPC_DEF[n.id].name,x+70,y+16,col,8);
 const lines=dlg.pages[dlg.i],full=lines.join('').length;dlg.typed=Math.min(full,dlg.typed+uiDt*50);
 let rem=Math.floor(dlg.typed);lines.forEach((l,k)=>{txt(l.slice(0,Math.max(0,rem)),x+70,y+32+k*11,'#dfe',7);rem-=l.length});
 const done=dlg.typed>=full,last=dlg.i===dlg.pages.length-1;
 if(done&&last&&dlg.choices)dlg.choices.forEach((c,k)=>txt((dlg.cs===k?'> ':'  ')+c.l,x+70+k*110,y+h-10,dlg.cs===k?'#ff6':'#789',8));
 else if(done&&Math.floor(performance.now()/400)%2)txt('E',x+w-12,y+h-8,'#ff6',7,'right')}

function questHud(){let y=inLobby?14:50;
 QUESTS.forEach(q=>{if(META.active[q.id]===undefined)return;const p=progress(q),ok=p>=q.n;
  txt(q.name,W-6,y,ok?'#6f6':'#fd3',6,'right');txt(ok?'RETURN TO '+NPC_DEF[q.by].name:p+'/'+q.n,W-6,y+9,ok?'#6f6':'#9ab',6,'right');y+=22})}
