// The audio element is the single clock. Seeking also moves the musicians and camera.
const score=window.jazzScore, jam=window.jam, guide=$('guide');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const strings=$('strings'), dial=$('dial'), seek=$('seek'), play=$('play');
// Older media backends require a file URL. Keep the adjacent AAC track as a fallback.
if (!window.AudioContext && !window.webkitAudioContext) {
  if (music.src.startsWith('data:')) music.src='jazz-room.m4a';
  $('fx').checked=false;
  $('fx').disabled=true;
  $('fx').parentElement.lastChild.textContent=' This browser supports listening only';
}
let soloMode='', skipTour=false, interacted=false, tipTimer, inviteTimer, anim;
let restoreFocus, playingUntil=0, firstPlay=true;
motion=$('motion').checked=$('auto').checked=!reduce.matches;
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
  playingUntil=now()+1.5;
  hideInvite();
  hideTip();
}

function scene(mode) {
  if (soloMode===mode) return;
  // a jam being recorded keeps the solo's opening and closing (share.js)
  if(mode==='user')window.jamNote?.('poster');
  else if(!mode&&soloMode==='user')window.jamNote?.('room');
  const focused=document.activeElement;
  const going=!!mode;
  setSoloUI(going);
  if(going) restoreFocus=focused===document.body||focused===$('artLink')?$('posterPad'):focused;
  const moveFocus=going ? mode==='user'||room.contains(focused)||focused===$('artLink')||focused.hidden
                         : solo.contains(focused)||focused===$('return');
  soloMode=mode;
  effects.length=0;
  hideTip();
  anim?.cancel();
  $('return').hidden=!going;
  $('artLink').hidden=going;
  room.inert=going;
  solo.inert=!going;
  solo.hidden=false;
  if (going) invite('Strum the guitar or slide around the keys',4000);
  else if (interacted || !music.paused) hideInvite();
  else invite('Tap the window or play an instrument');
  if (motion && solo.animate) {
    const rect=$('posterPad').getBoundingClientRect();
    const origin=' at '+(rect.left+rect.width/2)+'px '+(rect.top+rect.height/2)+'px)';
    anim=solo.animate([{clipPath:'circle(0px'+origin},{clipPath:'circle(150vmax'+origin}],
      {duration:going?750:550,easing:'cubic-bezier(.45,.05,.23,1)',direction:going?'normal':'reverse'});
    anim.onfinish=()=>{solo.hidden=!soloMode;};
  } else solo.hidden=!going;
  if(moveFocus) {
    const instrument=focused===$('roomGuitarPad')?strings:dial.querySelector('[tabindex="0"]');
    (going?instrument:restoreFocus).focus({preventScroll:true});
  }
  draw(now());
}
// The cues use the original recording's clock. Follow the two splices in mix.py.
function scoreTime(t) {
  if(t < 65.384) return t + 3.780;
  if(t < 91.571) return t - 65.384 + 13.424;
  return Math.min(66.058, t - 91.571 + 64.424);
}
// Only the first pass has the guitar solo. The reprise goes straight to the ending.
const inBreak=()=>music.currentTime>=34.37 && music.currentTime<49.1;
function leave() {
  skipTour=inBreak();
  scene('');
}
function tour() {
  if(!inBreak()) skipTour=false;
  if(soloMode==='user')return;
  // Keep a player's instrument under their fingers between taps, including at the end of the solo.
  if($('auto').checked && (active.size || now()<playingUntil || guide.open))return;
  const open=$('auto').checked && inBreak() && !skipTour;
  if(!open && soloMode==='auto')scene('');
  else if(open && !soloMode && !music.paused)scene('auto');
}
$('return').onclick=leave;
$('auto').onchange=()=>{skipTour=false;tour();};
$('motion').onchange=()=>{
  motion=$('motion').checked;
  document.body.classList.toggle('still',!motion);
  if(!motion){anim?.finish();$('auto').checked=false;tour();}
  draw(now());
};
reduce.addEventListener('change',()=>{
  if(!reduce.matches)return;
  $('motion').checked=false;
  $('motion').onchange();
});

function tone(kind,midi,velocity=1) {
  if($('fx').checked) jam.play(kind,midi,velocity);
}
// Shift the chord into the instrument's range, retaining its current harmony.
function note(i,low=60) {
  const t=scoreTime(music.currentTime);
  const chord=score.chords.findLast(c=>c[0]<=t)[1];
  const scale=chord.map(p=>low+((p-low+36)%12)).sort((a,b)=>a-b);
  return scale[i%4]+Math.floor(i/4)*12;
}
function pianoCue(pitch) {
  // Outside the playable range prefer the closest octave, never a different pitch class.
  let key=-1, distance=Infinity;
  for(let i=0;i<16;i++) {
    const delta=Math.abs(note(i,45)-pitch);
    if(delta%12===0 && delta<distance) {key=i;distance=delta;}
    if(!delta)break;
  }
  if(key<0)add('pianoFill',...center('piano'));
  else accent('piano',key);
}
let tapCount=0;
function perform(name,index=0,pos) {
  if(name!=='poster')window.jamNote?.(name,index);  // a jam being recorded keeps it (share.js)
  joined();
  if(playObject(name,index,pos))return;
  const n=tapCount++;
  if(name==='poster') {scene('user');return;}
  if(name==='roomGuitar') {
    tone('guitar',note(index,54));
    roomPluck(index,true);
    return;
  }
  if(name==='ring' || name==='guitar') {
    const guitar=name==='guitar';
    tone(guitar?'guitar':'piano',note(guitar?index:index%14,guitar?54:45));
    soloNote(index,guitar,true);
    return;
  }
  let [x,y]=pos||center(name);
  if(name==='piano')tone('piano',note(index,45));
  else if(name==='bass')tone('bass',note(index,35));
  else {
    const voice={crash:'cymbal',floorTom:'tom'}[name]||name;
    tone(voice,name==='floorTom'?39:47+index*5);
    if(soloMode){add('solo',dialX,dialY,n,true);return;}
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
  if(name==='ring') {
    const i=document.elementFromPoint(e.clientX,e.clientY)?.dataset.key;
    return i===undefined ? null : [name,+i];
  }
  if(name==='guitar'||name==='roomGuitar') {
    const instrument=name==='guitar'?strings.querySelector('svg'):$('roomGuitar');
    const inverse=instrument.getScreenCTM().inverse();
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(inverse);
    // Both SVGs have a centre line at x=180 from nut to bridge.
    return [name,nearestString(p.x,p.y,[180,126,180,745],7.4,10.4,6)];
  }
  const pos=point(e);
  return [name,roomKey(name,pos),pos];
}
const active=new Map();
function wire(el,name,label) {
  el.setAttribute('aria-label',label);
  const guitar=name==='guitar'||name==='roomGuitar';
  const count=guitar?6:name==='bass'?4:name==='piano'?16:0;
  let selected=name==='piano'?6:0;
  if(count)el.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    selected=(selected+(e.key==='ArrowRight'?1:-1)+count)%count;
    perform(name,selected);
  });
  const start=e=>{
    if(e.button!==0)return;
    const args=readInput(e,name);
    if(!args)return;
    el.setPointerCapture(e.pointerId);
    active.set(e.pointerId,args[1]);
    selected=args[1];
    perform(...args);
  };
  el.addEventListener('pointerdown',start);
  el.addEventListener('pointermove',e=>{
    if(!active.has(e.pointerId)||!['piano','bass','tree','guitar','roomGuitar','ring','tom'].includes(name))return;
    const args=readInput(e,name);
    if(!args){active.set(e.pointerId,null);return;}
    const previous=active.get(e.pointerId);
    if(previous===args[1])return;
    // A fast swipe can cross multiple notes between two touch samples.
    if(previous!==null && (count||name==='ring')) {
      let delta=args[1]-previous;
      if(name==='ring' && Math.abs(delta)>ringSize/2)delta-=Math.sign(delta)*ringSize;
      for(let j=1;j<Math.abs(delta);j++){
        const i=previous+j*Math.sign(delta);
        perform(name,name==='ring'?(i+ringSize)%ringSize:i);
      }
    }
    active.set(e.pointerId,args[1]);
    selected=args[1];
    perform(...args);
  });
  for(const ev of ['lostpointercapture','pointerup','pointercancel'])el.addEventListener(ev,e=>{
    if(active.delete(e.pointerId))playingUntil=now()+1.5;
  });
  el.addEventListener('click',e=>{
    if(e.detail!==0)return;
    if(guitar){
      perform(name,0);
      for(let i=1;i<6;i++)setTimeout(()=>{
        if(!el.closest('[inert]'))perform(name,i);
      },i*24);
    } else perform(name,name==='ring'?Number(e.target.dataset.key||0):count?selected:1);
  });
  el.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse'&&!e.buttons && !anim?.pending && anim?.playState!=='running')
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
wire(strings,'guitar','Strum the strings');
wire(dial,'ring','Play the keys');
dial.addEventListener('keydown',e=>{
  const i=Number(e.target.dataset.key);
  if(e.key==='Enter'){e.preventDefault();perform('ring',i);}
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    const key=keys[(i+(e.key==='ArrowRight'?1:-1)+ringSize)%ringSize];
    keys[i].setAttribute('tabindex','-1');
    key.setAttribute('tabindex','0');key.focus();
    perform('ring',Number(key.dataset.key));
  }
});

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
  if(firstPlay&&!interacted&&!soloMode)invite('Tap the record above the piano for a solo',4200);
  firstPlay=false;
};
music.onpause=()=>button(play,'Play Jingle Bell Jazz','play');
music.onerror=()=>invite('Open the original folder in Chrome to play the music');
music.onended=()=>{
  if(soloMode==='auto')leave();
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
music.onseeking=()=>{last=scoreTime(music.currentTime)-.025;effects=[];tour();progress(music.currentTime);};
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
  if(key==='escape' && soloMode)leave();
  else if(key==='g'){if(soloMode)leave();else scene('user');}
  else if(key===' ' && (!e.target.closest('button,a')||e.target===play||room.contains(e.target)||e.target===strings)){
    e.preventDefault();toggle();
  } else if(/^[1-8]$/.test(key))perform(soloMode?'ring':'piano',Number(key)+2);
  else if(/^[asdf]$/.test(key))perform(['kick','snare','hat','cymbal']['asdf'.indexOf(key)]);
});
function cue(row) {return Array.isArray(row)?row[0]:row;}
function visit(list,from,to,fn) {
  for(let i=list.length-1;i>=0;i--){
    const t=cue(list[i]);
    if(t<=from)break;
    if(t<=to)fn(i,list[i][1]);
  }
}
let last=scoreTime(0)-.01, lastFrame=-1, lastProgress=-1;
function frame(ms) {
  requestAnimationFrame(frame);
  if(ms-lastFrame<1000/48)return;
  lastFrame=ms;
  const t=scoreTime(music.currentTime);
  if(!music.paused && !music.seeking) {
    tour();
    if(ms-lastProgress>80){progress(music.currentTime);lastProgress=ms;}
    if(last>t || last<t-.25)last=t-.07;
    if(motion) {
      visit(score.beats,last,t,()=>pulse=ms/1000);
      if (!soloMode) {
        visit(score.hits,last,t,i=>accent(t<7.1?'tambourine':i%4===0?'hat':i%2?'cymbal':'snare',i));
        visit(score.bass,last,t,(i,p)=>accent('bass',p%4));
        visit(score.melody,last,t,(i,p)=>{
          if(t>=39.7 && t<66.13)roomPluck(p%6,false);
          else pianoCue(p);
        });
      } else {
        visit(score.hits,last,t,i=>soloNote(i%ringSize,false,false));
        visit(score.melody,last,t,(i,p)=>soloNote(p%6,true,false));
      }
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
