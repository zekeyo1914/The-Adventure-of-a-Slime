// ===== AUDIO: everything is synthesized with WebAudio, no files needed =====
const ST={music:.7,sfx:.8};
let A;
function snd(f,d=.1,type='square',s=0,v=.05,m=0){if(!A)return;v*=m?ST.music:ST.sfx;if(v<.0005)return;
 const o=A.createOscillator(),n=A.createGain(),q=A.currentTime;o.type=type;o.frequency.setValueAtTime(f,q);
 if(s)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+s),q+d);
 n.gain.setValueAtTime(v,q);n.gain.exponentialRampToValueAtTime(.001,q+d);o.connect(n).connect(A.destination);o.start();o.stop(q+d)}
const S={
 hop:()=>snd(300,.06,'sine',200,.03),
 slam:()=>snd(120,.2,'sawtooth',-80,.07),
 goo:()=>snd(500,.12,'sine',-250),
 hit:()=>snd(200,.1,'square',-120,.06),
 die:()=>snd(300,.3,'sawtooth',-250,.06),
 chest:()=>{snd(500,.1);setTimeout(()=>snd(750,.2),90)},
 pick:()=>snd(900,.07,'square',300,.04),
 stairs:()=>snd(400,.4,'triangle',400,.07),
 door:()=>{snd(200,.1);setTimeout(()=>snd(320,.18),90)},
 crate:()=>snd(160,.08,'square',-60,.05),
 boss:()=>snd(90,.6,'sawtooth',-40,.08),
 bolt:()=>snd(700,.15,'sine',-400,.03),
 boom:()=>{snd(90,.5,'sawtooth',-60,.12);snd(60,.4,'square',-30,.08)},
 fuse:()=>snd(800,.15,'sawtooth',-300,.03),
 drink:()=>{snd(350,.08,'sine',250,.05);setTimeout(()=>snd(550,.12,'sine',200,.05),80)},
 item:()=>{snd(700,.06,'triangle',400,.05);setTimeout(()=>snd(1100,.1,'triangle',0,.04),60)},
 up:()=>{snd(500,.08);setTimeout(()=>snd(700,.08),70);setTimeout(()=>snd(1000,.16),140)}
};
// Two looping chiptune tracks: a cute title theme and a spookier dungeon theme.
let mi=0,trk='';
const mel=[220,0,262,0,330,262,0,247,196,0,233,0,294,233,0,220],
 mel2=[262,330,392,523,392,330,262,330,294,349,440,523,440,349,294,349],
 bass2=[131,0,0,0,98,0,0,0,110,0,0,0,87,0,0,0];
function startAudio(){if(A){if(A.state==='suspended')A.resume();return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;A=new AC();if(A.resume)A.resume();
 setInterval(()=>{if(state==='pause')return;const m=MS.includes(state)?'m':'g';if(m!==trk){trk=m;mi=0}const i=mi++;
  if(m==='m'){snd(mel2[i%16],.35,'sine',0,.05,1);if(bass2[i%16])snd(bass2[i%16],.9,'triangle',0,.06,1)}
  else{const n=mel[i%16];if(n)snd(n,.2,'triangle',0,.035,1);if(i%4==0)snd(70,.15,'sine',0,.05,1)}},240)}
