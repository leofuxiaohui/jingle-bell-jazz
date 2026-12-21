// Window art is painted behind the original mullions, instruments and garland.
const back = $('landscape').getContext('2d');
const places = ['Snowy town','Northern lights','Fireworks'];
const sounds = ['wind','aurora','firework'];
const windowTaps = [];
const fireColors = ['#ffe479','#ffccbe','#a7fff2','#ffd698'];
const surpriseKinds = new Set(['paper','boing','chime','plant','stool','star','bulbs','cat','cup','santaHat']);
const counts = new Map();
let viewIndex = 0, glass, panes, changedAt = 0;

function maskGlass(ctx) {
  ctx.clip(glass);
  ctx.clip(panes);
}

function fitWindow() {
  windowTaps.length=0;
  const tall = art===vertical;
  // Trace the actual glass rather than covering the wall with a rectangular image.
  glass = new Path2D(tall ?
    'M269 793V345C269 238 346 164 441 151L458 156L468 178L476 151C590 151 679 241 679 350V793H666Q702 714 629 730Q585 734 540 775Q525 788 536 793H439Q424 753 349 738Q263 728 273 782L278 793Z' :
    'M542 440V231Q540 134 668 81L714 68L720 85L739 66C950 22 1093 112 1093 234V439H1064L1057 416L1044 440H997V397Q1071 378 1071 348Q1066 316 975 342Q894 369 903 400Q919 426 983 401V440H930Q894 409 844 440H804Q758 411 716 440H643Q729 448 732 409Q722 339 588 339Q531 342 543 384Q568 414 620 424L616 440Z');
  const cols = tall ? [[269,381],[392,476],[487,577],[588,678]] :
    [[542,679],[690,830],[842,968],[981,1093]];
  const rows = tall ? [[148,334],[346,455],[468,617],[632,794]] :
    [[54,171],[185,308],[323,441]];
  panes = new Path2D();
  for (const [x,x2] of cols) for (const [y,y2] of rows) panes.rect(x,y,x2-x,y2-y);
  if(back.canvas.width!==W || back.canvas.height!==H) {
    back.canvas.width=W;
    back.canvas.height=H;
  }
  paintView();
}

function paintView() {
  const sheet=$('skies');
  back.clearRect(0,0,W,H);
  if(!viewIndex || !sheet.naturalWidth)return;
  const [left,top,right,bottom]=art.sky;
  const tall=art===vertical;
  const sw=tall?514:1080;
  // Select the cabin or the lighthouse for the narrower portrait window.
  const sx=tall ? (viewIndex===1?247:43) : 3;
  back.save();
  maskGlass(back);
  back.drawImage(sheet,sx,viewIndex===1?3:724,sw,714,left-1,top-2,right-left+3,bottom-top+5);
  back.restore();
}
$('skies').addEventListener('load',()=>{if(glass)paintView();});

function changeView() {
  windowTaps.length=0;
  viewIndex=(viewIndex+1)%places.length;
  changedAt=snow=now();
  room.dataset.view=viewIndex;
  paintView();
  if(motion && viewIndex) back.canvas.animate([{opacity:.1},{opacity:1}],{duration:450,easing:'ease-out'});
  $('outlook').textContent=places[viewIndex];
  const next='Next view · '+places[(viewIndex+1)%places.length];
  $('weather').title=next;
  $('weather').setAttribute('aria-label',places[viewIndex]+'. '+next);
  $('windowPad').setAttribute('aria-label',[labels.window,'Send a shooting star','Launch a firework'][viewIndex]);
  tone(sounds[viewIndex],note(1),.85);
  draw(now());
}
$('weather').onclick=()=>{joined();changeView();};
$('band').addEventListener('input',()=>{$('band').style.setProperty('--fill',($('band').value*100)+'%');});
$('band').style.setProperty('--fill',($('band').value*100)+'%');

function tapGlass(pos) {
  const [x,y]=pos||center('window');
  const t=now(), i=counts.get('window')||0;
  counts.set('window',i+1);
  if(viewIndex===0) snow=t;
  windowTaps.push({x,y,t,i});
  if(windowTaps.length>8)windowTaps.shift();
  tone(sounds[viewIndex],note(i%4),.85);
  if(viewIndex===0)tone('bell',note(i%4,72),.55);
  draw(t);
}

// Draw every tap behind the window frame. A still scene gets one fixed pose.
function drawTap({x,y,i},age) {
  const p=age/1.65;
  fx.save();
  fx.globalAlpha=Math.min(1,3*(1-p));
  // Keep small marks legible on the taller, more tightly scaled phone artwork.
  const size=art===vertical ? 1.45 : 1;
  if(viewIndex===0) {
    glow(fx,x,y,72,.72*(1-p));
    for(let j=0;j<20;j++) {
      const a=j*2.4+i+p*1.5, d=6+(14+4.7*j)*(1-(1-p)**3);
      sparkle(fx,x+d*Math.cos(a),y+d*Math.sin(a)+95*p*p,size*(1-p)*(4+j%6),'#ecfbff');
    }
  } else if(viewIndex===1) {
    const [l,u,r,b]=art.sky;
    const travel=x>(l+r)/2?-1:1;
    const q=1-(1-p)**2;
    const headX=x+travel*Math.min(235,(r-l)*.45)*q;
    const headY=y+(u+(b-u)*(.15+.09*(i%3))-y)*q;
    const trail=fx.createLinearGradient(x,y,headX+1,headY);
    trail.addColorStop(0,'#aefaff00');
    trail.addColorStop(.7,'#c7fbffd0');
    trail.addColorStop(1,'#fffede');
    fx.lineWidth=3.2*size;
    fx.strokeStyle=trail;
    fx.beginPath();fx.moveTo(x,y);fx.lineTo(headX,headY);fx.stroke();
    for(let j=16;j>=0;j--) {
      const a=1-j/17;
      sparkle(fx,x+(headX-x)*a,y+(headY-y)*a+14*Math.sin(a*19)*q,6*size*a,j%2?'#a7fff2':'#e6cfff');
    }
    glow(fx,headX,headY,58,.72);
    sparkle(fx,headX,headY,(18-7*p)*size,'#fffde7');
  } else {
    if(age<.36)glow(fx,x,y,55,.6);
    firework(x,y,age,i,1.2,size*1.4);
  }
  fx.restore();
}

function drawWeather(t) {
  while(windowTaps.length && t-windowTaps[0].t>(motion?1.65:.6))windowTaps.shift();
  for(const tap of windowTaps)drawTap(tap,motion?t-tap.t:.66);
  if(!viewIndex)return;
  const [l,u,r,b]=art.sky;
  const w=r-l, h=b-u;
  const seconds=motion ? t-changedAt : .62;
  if(viewIndex===1) {
    // Luminous, translucent ribbons following the painted aurora.
    fx.save();
    fx.globalCompositeOperation='screen';
    for(let i=0;i<7;i++) {
      const a=seconds*.68+i*.47;
      const x=l+w*(.2+i*.105+.035*Math.sin(a));
      const y=u+h*(.37+.105*Math.cos(a*.81));
      const g=fx.createLinearGradient(x,u,x,y);
      g.addColorStop(0,'#866dff00');g.addColorStop(.79,'#60ffce32');g.addColorStop(1,'#6cffe400');
      fx.fillStyle=g;fx.beginPath();fx.moveTo(x+50,u);
      fx.bezierCurveTo(x+100,u+20,x-70,y-20,x,y);
      fx.quadraticCurveTo(x-32,y-12,x+103,u);fx.fill();
    }
    for(let i=0;i<12;i++) {
      const x=l+w*((i*73+17)%101)/101, y=u+h*(.09+((i*37)%43)/180);
      sparkle(fx,x,y,1.8+1.65*Math.sin(i+seconds*2));
    }
    fx.restore();
    return;
  }
  // Rockets launch in turn. The trails fall away as their sparks go dark.
  const bursts=[[.51,.26,1],[.78,.38,.68],[.32,.34,.77],[.6,.2,.73]];
  for(let i=0;i<bursts.length;i++){
    const age=(seconds+.32-i*1.16)%4.64;
    if(age<0||age>1.65)continue;
    const [dx,dy,scale]=bursts[i];
    firework(l+w*dx+21,u+h*dy,age,i,scale);
  }
}

function firework(x,y,age,i,scale,weight=1) {
    const [l,u,r,b]=art.sky, w=r-l,h=b-u;
    const color=fireColors[i%fireColors.length];
    if(age<.36) {
      const sy=y+(1-age/.36)*h*.39;
      sparkle(fx,x,sy,5*weight,color);
      return;
    }
    const a=(age-.36)/1.29;
    const distance=Math.min(w,h)*.234*scale*(1-(1-a)**3);
    fx.save();fx.globalAlpha=1-a*a;fx.lineCap='round';
    glow(fx,x,y,79,(1-a)**3);
    for(let j=0;j<32;j++) {
      const theta=tau*j/32+i, d=distance*(.55+(j*41%23)/46);
      const vx=Math.cos(theta)*d, vy=Math.sin(theta)*d;
      const drop=a*a*57;
      fx.strokeStyle=j%3?color:'#fffea9';fx.lineWidth=1.8*weight;
      fx.beginPath();fx.moveTo(x+vx*.78,y+vy*.78+drop*.69);
      fx.lineTo(x+vx,y+vy+drop);fx.stroke();
      if(j%3===0)sparkle(fx,x+vx,y+vy+drop,3.2*weight,color);
    }
    fx.restore();
}

// Let a single character dance to repeated hits, even during a held shaker.
function giftPulse(name,i) {
  const t=now();
  const puppet=effects.findLast(e=>e.kind===name);
  if(puppet) {
    puppet.t=Math.max(puppet.t,t-.55);
    puppet.hit=t;
  } else {
    add(name,...center(name),i,true);
  }
}

let lastPet=-Infinity, lastMeow=-Infinity, pets=0;
function petCat(x,y) {
  const t=now();
  pets=t-lastPet<.7 ? pets+1 : 1;
  lastPet=t;
  if(pets>=3 && t-lastMeow>.84) {
    tone('meow');
    lastMeow=t;
    pets=0;
  } else if(pets===1 && t-lastMeow>.84)tone('purr');
  // Show the fish dream only while the cat is meowing.
  effects=effects.filter(e=>e.kind!=='cat');
  add('cat',x,y,t-lastMeow<.84?1:0,true);
}
function playObject(name,index,pos) {
  if(name==='window'){tapGlass(pos);return true;}
  if(!surpriseKinds.has(name)&&!['lamp','tree'].includes(name))return false;
  const i=counts.get(name)||0;
  counts.set(name,i+1);
  let [x,y]=pos||center(name);
  let kind={stool:'block',paper:'clap',boing:'snap',chime:'shaker'}[name]||name, pitch=note(i%4,60);
  if(name==='cat'){petCat(x,y);return true;}
  if(name==='lamp'){
    if(room.classList.toggle('dark'))tone('fire',60,.84);
    kind='switch';
  }
  if(name==='santaHat'){
    kind='santa';
    [x,y]=center(name);
    effects=effects.filter(e=>e.kind!==name);
  }
  if(name==='tree'){kind='bell';pitch=note(index,68);twinkle=now();}
  if(name==='star'){
    kind='twinkle';pitch=note(0,60);twinkle=now();
    [x,y]=center(name);
  }
  if(name==='plant')kind='rustle';
  if(name==='bulbs') {
    kind='sleigh';
    [x,y]=art.bulbs.reduce((a,b)=>Math.abs(b[0]-x)<Math.abs(a[0]-x)?b:a);
  }
  tone(kind,pitch);
  if(['paper','boing','chime'].includes(name))giftPulse(name,i);
  else add(name,x,y,i,true);
  return true;
}
