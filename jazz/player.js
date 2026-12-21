// The player, the transcription and the scored ending share one clock.
// Keep concurrent parts separate. A chord and a guitar lick can overlap.
const opening = {
  beats:window.jazzScore.beats, chords:window.jazzScore.chords,
  ...window.bandCues, ...window.rhythmCues
};
const score = {};
for(const [part,events] of Object.entries(opening)) {
  score[part]=events.concat(window.finaleCues[part]);
}
const jam=window.jam, guide=$('guide');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const seek=$('seek'), play=$('play');
if (!window.AudioContext && !window.webkitAudioContext) {
  // The Windows WebKit media backend without Web Audio needs a file URL.
  if (music.src.startsWith('data:')) music.src='jazz-finale.m4a';
  $('fx').checked=false;
  $('fx').disabled=true;
  $('fx').parentElement.lastChild.textContent=' This browser supports listening only';
}
let interacted=false, tipTimer, inviteTimer, firstPlay=true;
motion=$('motion').checked=!reduce.matches;
document.body.classList.toggle('still',!motion);

function tip(label,x,y,delay=1300) {
  const el=$('tooltip');
  clearTimeout(tipTimer);
  el.textContent=label;
  el.style.left=limit(x-el.offsetWidth/2,6,cw-el.offsetWidth-6)+'px';
  el.style.top=limit(y-el.offsetHeight-19,9,ch-70)+'px';
  el.classList.add('show');
  tipTimer=setTimeout(hideTip,delay);
}
function hideTip() { $('tooltip').classList.remove('show'); }
function invite(text,ms) {
  clearTimeout(inviteTimer);
  $('invite').textContent=text;
  $('invite').classList.remove('hide');
  if(ms) inviteTimer=setTimeout(()=>$('invite').classList.add('hide'),ms);
}
function hideInvite() {
  clearTimeout(inviteTimer);
  $('invite').classList.add('hide');
}
function joined() {
  interacted=true;
  hideInvite();
  hideTip();
}

// The take and the newly scored ending share one uninterrupted cue clock.
function scoreTime(t) {
  return t + 3.780;
}
$('motion').onchange=()=>{
  motion=$('motion').checked;
  document.body.classList.toggle('still',!motion);
  if(!motion)effects.length=0;
  draw(now());
};
reduce.addEventListener('change',()=>{
  if(!reduce.matches)return;
  $('motion').checked=false;
  $('motion').onchange();
});

function tone(kind,midi,velocity=1,...options) {
  if($('fx').checked) jam.play(kind,midi,velocity,...options);
}
// Shift the chord into the instrument's range, retaining its current harmony.
function note(i,low=60,t=scoreTime(music.currentTime)) {
  const chord=score.chords.findLast(c=>c[0]<=t)[1];
  const scale=chord.map(p=>low+((p-low+36)%12)).sort((a,b)=>a-b);
  return scale[i%4]+Math.floor(i/4)*12;
}
// Map the transcription to the same pitch layout as touch input. Reserve
// one distinct light for each key in a chord, including passing notes.
function keyMap(events,low,count) {
  const keys=[];
  for(let i=0;i<events.length;) {
    const at=events[i][0];
    let end=i+1;
    while(end<events.length && events[end][0]===at)end++;
    let next=0;
    for(;i<end;i++) {
      let best=next, distance=Infinity;
      for(let j=next;j<=count-(end-i);j++) {
        const delta=Math.abs(note(j,low,at)-events[i][1]);
        if(delta<distance){best=j;distance=delta;}
      }
      keys.push(best);
      next=best+1;
    }
  }
  return keys;
}
const pianoKeys=keyMap(score.piano,45,16);
const guitarStrings=keyMap(score.guitar,54,6);
function scratch(amount=0,angle=0) {
  joined();
  tone('scratch',amount,.85);
  moveRecord(angle);
  // Keep the record visible during fast back-and-forth drags.
  const recent=effects.findLast(e=>e.kind==='poster');
  if(!recent || now()-recent.t>.19)add('poster',...center('poster'),amount<0?1:0,true);
}
// Frets from the low E to the high E in standard tuning. Use the score's
// actual changes, with the same fingering for both octaves of A7.
const tuning=[40,45,50,55,59,64];
const voicings={
  '57,61,64,67':'002020', '69,73,76,79':'002020',
  '60,64,67,69':'332210', '60,64,67,70':'332310',
  '61,65,68,71':'443421', '62,65,69,72':'100211',
  '62,66,69,72':'200212', '64,67,71,74':'020000',
  '65,69,72,74':'130211', '65,69,72,75':'131211',
  '66,69,72,75':'231212', '66,70,74,76':'210330',
  '67,71,74,77':'320001', '68,71,75,78':'421102',
  '68,72,75,79':'431013', '69,72,76,79':'002010'
};
function fingering() {
  const t=scoreTime(music.currentTime);
  return voicings[score.chords.findLast(c=>c[0]<=t)[1].join(',')];
}
function pickGuitarString(frets,i,velocity,delay=0,soft=false) {
  tone('guitar',tuning[i]+Number(frets[i]),velocity,i,delay,soft);
  if(delay) setTimeout(()=>roomPluck(i,true),delay*1000);
  else roomPluck(i,true);
}
function strum(direction=1) {
  joined();
  const frets=fingering(), up=direction<0;
  // A downstroke starts at the bass. On the return, brush only the
  // upper strings with a lighter attack, like a jazz offbeat.
  const strings=up ? [5,4,3,2] : [0,1,2,3,4,5];
  const strength=up ? [.66,.58,.52,.44] : [.66,.62,.61,.54,.5,.47];
  const delays=up ? [0,.016,.029,.040] : [0,.022,.041,.057,.071,.083];
  const sweep=.93+Math.random()*.14;
  strings.forEach((i,n)=>pickGuitarString(frets,i,strength[n],delays[n]*sweep,up));
}

// Hold the first pick for at most 40 ms to distinguish a vertical stroke
// from a tap. A quick release or a move across strings plays it sooner.
function firstPick(hand) {
  clearTimeout(hand.timer);
  if(hand.pending)perform('roomGuitar',hand.key);
  hand.pending=false;
}
function guitarMove(hand,e,key,height) {
  const dx=e.clientX-hand.x, dy=e.clientY-hand.y;
  if(!hand.axis) {
    if(Math.hypot(dx,dy)<(e.pointerType==='touch'?5:2.5))return;
    if(Math.abs(dy)>Math.abs(dx)) {
      if(Math.abs(dy)<Math.max(6,height*.035))return;
      hand.axis='vertical';
      hand.pending=false;
      clearTimeout(hand.timer);
      hand.direction=Math.sign(dy);
      hand.y=e.clientY;
      strum(hand.direction);
      return;
    }
    hand.axis='across';
    firstPick(hand);
  }
  if(hand.axis==='vertical') {
    if(dy*hand.direction>=0)hand.y=e.clientY;
    else if(Math.abs(dy)>Math.max(10,height*.075)) {
      hand.y=e.clientY;
      hand.direction*=-1;
      strum(hand.direction);
    }
    return;
  }
  const delta=key-hand.key;
  if(!delta)return;
  // Fill in skipped strings when a fast swipe spans multiple strings in
  // a single pointer event. Do not replay the string at a reversal.
  const frets=fingering(), step=Math.sign(delta);
  for(let n=1;n<=Math.abs(delta);n++){
    pickGuitarString(frets,hand.key+n*step,step<0 ? .63 : .78,(n-1)*.012,step<0);
  }
  hand.key=key;
}
let tapCount=0;
function perform(name,index=0,pos,velocity=1) {
  joined();
  if(playObject(name,index,pos))return;
  const n=tapCount++;
  if(name==='poster') {scratch();return;}
  if(name==='roomGuitar') {
    pickGuitarString(fingering(),index,velocity);
    return;
  }
  let [x,y]=pos||center(name);
  if(name==='piano')tone('piano',note(index,45),velocity);
  else if(name==='bass')tone('bass',note(index,35));
  else {
    tone(name==='crash'?'cymbal':name,47+index*5,velocity);
    if(name==='tom')[x,y]=center(name);
  }
  if(name==='tambourine')[x,y]=center(name);
  add(name,x,y,['piano','tom','bass'].includes(name)?index:n,true);
}
function point(e) {
  const r=room.getBoundingClientRect();
  return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];
}
function nearestString(x,y,[topX,topY,bottomX,bottomY],topGap,bottomGap,count) {
  const t=limit((y-topY)/(bottomY-topY),0,1);
  const mid=topX+(bottomX-topX)*t;
  const gap=topGap+(bottomGap-topGap)*t;
  return limit(Math.round((x-mid)/gap+(count-1)/2),0,count-1);
}
function roomKey(name,[x,y]) {
  if(name==='piano') {
    const [a,b,c,d]=art.keys;
    // Outside the drawing, project onto the nearer long edge of the keyboard.
    for(const [p,q,side] of [[a,b,1],[d,c,-1]]) {
      const dx=q[0]-p[0],dy=q[1]-p[1],u=x-p[0],v=y-p[1];
      if(side*(dx*v-dy*u)<0)return limit(Math.floor(16*(dx*u+dy*v)/(dx*dx+dy*dy)),0,15);
    }
    // Match the slanted boundaries painted by pianoKey, including in portrait.
    for(let i=1;i<16;i++) {
      const t=i/16;
      const left=a[0]+(b[0]-a[0])*t,top=a[1]+(b[1]-a[1])*t;
      const dx=d[0]+(c[0]-d[0])*t-left,dy=d[1]+(c[1]-d[1])*t-top;
      if((x-left)*dy<(y-top)*dx)return i-1;
    }
    return 15;
  }
  if(name==='tom')return +(x>center(name)[0]);
  if(name==='bass')return nearestString(x,y,art.strings,5,8,4);
  if(name==='tree')return limit(Math.floor((art.zones.tree[1]+art.zones.tree[3]-y)/92),0,6);
  return 0;
}
function readInput(e,name) {
  if(name==='roomGuitar') {
    const instrument=$('roomGuitar');
    const inverse=instrument.getScreenCTM().inverse();
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(inverse);
    // The nut and bridge are centred at x=180 in guitar coordinates.
    return [name,nearestString(p.x,p.y,[180,126,180,745],7.4,10.4,6)];
  }
  const pos=point(e);
  return [name,roomKey(name,pos),pos];
}
const active=new Map();
// Green present. Hold to follow the band's swing, including tempo changes.
const shakerHolds=new Set();
const shakerGrid=score.beats.flatMap((beat,i,beats)=>{
  const gap=beats[i+1]-beat;
  return gap>0 && gap<.8 ? [[beat,.85],[beat+.64*gap,.54]] : [[beat,.85]];
});
let shakeAfter=0;
function holdShaker(id) {
  shakerHolds.add(id);
  shakeAfter=now()+.14;
}
addEventListener('blur',()=>{
  for(const hand of active.values())clearTimeout(hand.timer);
  active.clear();
  shakerHolds.clear();
});
function wire(el,name,label) {
  el.setAttribute('aria-label',label);
  const guitar=name==='roomGuitar';
  const count=guitar?6:name==='bass'?4:name==='piano'?16:0;
  let selected=name==='piano'?6:0;
  if(count)el.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(guitar && ['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      strum(e.key==='ArrowUp'?-1:1);
      return;
    }
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    selected=(selected+(e.key==='ArrowRight'?1:-1)+count)%count;
    perform(name,selected);
  });
  let hand;
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(name==='poster' && hand)return;
    el.setPointerCapture(e.pointerId);
    if(name==='poster'){
      hand={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp,axis:'',sign:0};
      // The first push is immediate on touch and mouse, even with playback paused.
      scratch();
      return;
    }
    const args=readInput(e,name);
    selected=args[1];
    if(guitar) {
      joined();
      if($('fx').checked)jam.unlock();
      const pick={x:e.clientX,y:e.clientY,key:selected,pending:true};
      active.set(e.pointerId,pick);
      pick.timer=setTimeout(()=>firstPick(pick),40);
      return;
    }
    if(name==='chime')holdShaker(e.pointerId);
    active.set(e.pointerId,selected);
    perform(...args);
  });
  el.addEventListener('pointermove',e=>{
    if(name==='poster' && hand && hand.id===e.pointerId) {
      const dx=e.clientX-hand.x,dy=e.clientY-hand.y;
      if(Math.hypot(dx,dy)<3)return;
      hand.axis ||= Math.abs(dx)>=Math.abs(dy)?'x':'y';
      const shift=hand.axis==='x'?dx:dy;
      const dt=Math.max(6,e.timeStamp-hand.stamp);
      hand.x=e.clientX;hand.y=e.clientY;hand.stamp=e.timeStamp;
      if(!shift)return;
      const degrees=shift*280/Math.max(1,el.clientWidth);
      const direction=Math.sign(degrees);
      if(direction!==hand.sign || e.timeStamp-hand.last>105){
        const speed=limit(.65+Math.abs(degrees)/dt*.36,.7,2.2);
        scratch(direction*speed,degrees);
        hand.last=e.timeStamp;
        hand.sign=direction;
      } else moveRecord(degrees);
      return;
    }
    if(!active.has(e.pointerId)||!['piano','bass','tree','roomGuitar','tom'].includes(name))return;
    const args=readInput(e,name);
    const previous=active.get(e.pointerId);
    if(guitar) {
      selected=args[1];
      guitarMove(previous,e,selected,el.clientHeight);
      return;
    }
    if(previous===args[1])return;
    // Roll the strings on a fast sweep instead of striking them all in one frame.
    const delta=args[1]-previous;
    if(count && Math.abs(delta)>1) {
      for(let j=1;j<=Math.abs(delta);j++) {
        const key=previous+j*Math.sign(delta);
        setTimeout(()=>perform(name,key,undefined,.76), (j-1)*5);
      }
    } else perform(...args);
    active.set(e.pointerId,args[1]);
    selected=args[1];
  });
  for(const type of ['lostpointercapture','pointerup','pointercancel'])el.addEventListener(type,e=>{
    if(hand?.id===e.pointerId)hand=undefined;
    const pick=active.get(e.pointerId);
    if(guitar && pick) {
      if(type==='pointerup')firstPick(pick);
      else clearTimeout(pick.timer);
    }
    active.delete(e.pointerId);
    shakerHolds.delete(e.pointerId);
  });
  el.addEventListener('click',e=>{
    if(e.detail!==0)return;
    perform(name,count?selected:1);
  });
  el.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse'&&!e.buttons)
      tip(el.getAttribute('aria-label'),e.clientX,e.clientY);
  });
  el.addEventListener('pointerleave',hideTip);
  el.addEventListener('focusin',()=>{
    if(el.matches(':focus-visible')){
      const r=el.getBoundingClientRect();
      tip(el.getAttribute('aria-label'),r.left+r.width/2,r.top+20,2400);
    }
  });
  el.addEventListener('focusout',hideTip);
}
for(const key of Object.keys(landscape.zones)){
  const el=document.createElement('button');
  el.id=key+'Pad';
  $('targets').append(el);
  wire(el,key,labels[key]);
}
$('posterPad').setAttribute('aria-keyshortcuts','R');
$('roomGuitarPad').setAttribute('aria-keyshortcuts','G Shift+G');
const percussionKeys={a:'kick',s:'snare',d:'hat',f:'cymbal',b:'floorTom',z:'paper',x:'boing',c:'chime',v:'stool'};
for(const [key,name] of Object.entries(percussionKeys))$(name+'Pad').setAttribute('aria-keyshortcuts',key.toUpperCase());

function button(el,label,icon) {
  el.setAttribute('aria-label',label);
  el.title=label;
  el.querySelector('use').setAttribute('href','#'+icon+'Icon');
}
function updateSound() {
  const value=+$('volume').value;
  music.volume=value*Number($('band').value);
  const gain=music.muted?0:value;
  jam.volume($('fx').checked?gain:0);
  $('volume').style.setProperty('--fill',gain*100+'%');
  button($('mute'),gain?'Mute':'Unmute',gain?'sound':'mute');
}
$('volume').oninput=()=>{music.muted=false;updateSound();};
$('band').oninput=updateSound;
$('mute').onclick=()=>{
  if(+$('volume').value===0){$('volume').value=.8;music.muted=false;}
  else music.muted=!music.muted;
  updateSound();
};
$('fx').onchange=updateSound;
$('repeat').onclick=()=>{
  music.loop=!music.loop;
  $('repeat').setAttribute('aria-pressed',String(music.loop));
};
async function toggle() {
  if(!music.paused){music.pause();return;}
  try {await music.play();}
  catch(error){if(error.name!=='AbortError')tip('Couldn’t play this audio',cw/2,ch-85,4000);}
}
play.onclick=toggle;
play.setAttribute('aria-keyshortcuts','Space');
music.onplay=()=>{
  button(play,'Pause Jingle Bell Jazz','pause');
  hideInvite();
  if(firstPlay&&!interacted)invite('Drag the record to scratch along',4200);
  firstPlay=false;
};
music.onpause=()=>button(play,'Play Jingle Bell Jazz','play');
music.onerror=()=>invite('Open the original folder in Chrome to play the music');
music.onended=()=>{
  invite('Play again or make your own music',5500);
};
function clock(t) { return Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0'); }
function progress(t) {
  seek.value=t;
  seek.style.setProperty('--fill',100*t/seek.max+'%');
  $('time').textContent=clock(music.ended?Math.round(t):t);
  seek.setAttribute('aria-valuetext',clock(t));
}
function duration() {
  if(!Number.isFinite(music.duration))return;
  seek.max=music.duration;
  $('length').textContent=clock(Math.round(music.duration));
}
music.ondurationchange=duration;
music.onloadedmetadata=duration;
duration();
seek.oninput=()=>{
  // The final slider step can be a few milliseconds short of the AAC duration.
  const t=+seek.value;
  music.currentTime=+seek.max-t<+seek.step ? +seek.max : t;
  progress(music.currentTime);
};
seek.onkeydown=e=>{
  const delta={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
  if (!delta) return;
  e.preventDefault();
  music.currentTime=limit(music.currentTime+delta*(e.shiftKey?5:1),0,+seek.max);
  progress(music.currentTime);
};
music.onseeking=()=>{last=scoreTime(music.currentTime)-.025;effects=[];progress(music.currentTime);};
music.onseeked=()=>progress(music.currentTime);
music.ontimeupdate=()=>progress(music.currentTime);
$('help').onclick=()=>{hideTip();guide.showModal();};
$('help').setAttribute('aria-keyshortcuts','?');
$('close').onclick=$('done').onclick=()=>guide.close();
guide.onclick=e=>{
  const r=guide.getBoundingClientRect();
  if(e.target===guide && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))guide.close();
};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async ()=>{
  try {await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen());}
  catch {tip('Full screen unavailable',cw-120,100);}
};
document.onfullscreenchange=()=>button($('full'),document.fullscreenElement?'Exit full screen':'Full screen',document.fullscreenElement?'shrink':'expand');

document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.repeat)return;
  const key=e.key.toLowerCase();
  if(key==='?'){guide.open?guide.close():$('help').click();return;}
  if(guide.open)return;
  if(key==='g')strum(e.shiftKey?-1:1);
  else if(key==='r')scratch();
  else if(key===' ' && (!e.target.closest('button,a')||e.target===play||room.contains(e.target))){
    e.preventDefault();toggle();
  } else if(/^[1-8]$/.test(key))perform('piano',Number(key)+2);
  else if(Object.hasOwn(percussionKeys,key)) {
    perform(percussionKeys[key]);
    if(key==='c')holdShaker('keyboard');
  }
});
document.addEventListener('keyup',e=>{
  if(e.key.toLowerCase()==='c')shakerHolds.delete('keyboard');
});
// Sorted events let us find the next attack after a seek in either direction.
function visit(list,from,to,fn) {
  let low=0,high=list.length;
  while(low<high) {
    const i=(low+high)>>1;
    const row=list[i];
    if((Array.isArray(row)?row[0]:row)<=from)low=i+1;
    else high=i;
  }
  for(let i=low;i<list.length;i++) {
    const row=list[i];
    if((Array.isArray(row)?row[0]:row)>to)break;
    fn(row[1],i);
  }
}
let last=scoreTime(0)-.01, lastFrame=-1, lastProgress=-1;
// A delayed frame still plays every visible attack. Only skip past notes
// when returning from a background tab or explicitly seeking.
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)last=scoreTime(music.currentTime)-.025;
});
function frame(ms) {
  requestAnimationFrame(frame);
  if(ms-lastFrame<1000/48)return;
  lastFrame=ms;
  const t=scoreTime(music.currentTime);
  if(!music.paused && !music.seeking) {
    if(ms-lastProgress>80){progress(music.currentTime);lastProgress=ms;}
    if(last>t)last=scoreTime(0)-.01;
    if(shakerHolds.size && now()>=shakeAfter && t-last<.15) {
      visit(shakerGrid,last,t,(volume,i)=>{
        tone('shaker',60,volume);
        if(motion && volume>.7)giftPulse('chime',i);
      });
    }
    if(motion) {
      visit(score.beats,last,t,()=>pulse=ms/1000);
      visit(score.drums,last,t,(kind,i)=>accent(kind,i));
      visit(score.bass,last,t,p=>accent('bass',limit(Math.floor((p-28)/5),0,3)));
      visit(score.guitar,last,t,(_,i)=>roomPluck(guitarStrings[i],false));
      visit(score.piano,last,t,(_,i)=>accent('piano',pianoKeys[i]));
    }
    last=t;
  }
  if(motion||effects.length||ms-lastStill>500){draw(performance.now()/1000);lastStill=ms;}
}
let lastStill=-1000;
addEventListener('resize',fit);
view.addEventListener('change',fit);
updateSound();
fit();
requestAnimationFrame(frame);
