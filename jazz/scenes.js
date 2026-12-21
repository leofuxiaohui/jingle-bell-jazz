// Positions on the two original drawings. Each target is x, y, width, height.
const $ = id => document.getElementById(id);
const room = $('room'), solo = $('solo'), music = $('music'), tau = Math.PI * 2;
const limit = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const landscape = {
  guitar:[554,836,.49,7], record:'matrix(.955 .12 0 .89 145 55)',backing:'M144 49 359 79 352 291 141 281Z',
  size:[1586,992], drum:[826,657,206], sky:[542,54,1092,440,135], cup:[520,475],
  keys:[[109,621],[443,571],[491,586],[134,645]], strings:[1275,225,1194,620],
  bulbs:[[132,25],[240,27],[345,42],[501,67],[603,62],[665,31],[942,25],[1017,55],[1088,65],[1246,61],[1321,48],[1369,25],[1553,43]],
  tree:[[1506,93],[1486,180],[1531,190],[1477,218],[1544,263],[1429,297],[1444,347],[1483,350],[1522,333],[1566,359],[1395,467],[1411,407],[1441,388],[1539,451],[1407,508],[1483,583],[1508,615],[1572,537],[1403,595],[1554,639]],
  zones:{
    window:[537,55,558,390],tree:[1342,62,244,603],piano:[27,453,481,272],bass:[1110,162,227,619],
    poster:[119,33,253,268],cat:[126,310,208,105],lamp:[387,231,148,199],cup:[480,453,91,83],
    paper:[1343,664,112,136],boing:[1455,699,78,114],chime:[1533,746,53,94],
    plant:[0,256,125,187],stool:[251,676,202,115],bulbs:[10,0,1548,87],star:[1458,54,92,92],
    kick:[707,537,237,239],tom:[693,423,253,113],snare:[942,519,101,77],
    floorTom:[626,517,85,139],cymbal:[539,335,191,98],crash:[901,327,177,91],hat:[992,418,126,79],
    tambourine:[766,315,116,99],roomGuitar:[468,387,203,445]
  }
};
const vertical = {
  guitar:[575,1395,.59,7], record:'matrix(.712 .12 .001 .953 44 332)',backing:'M43 324 202 358 202 580 44 568Z',
  size:[941,1672],drum:[495,1038,176],sky:[270,150,677,792,186],cup:[273,839],
  keys:[[45,1126],[258,1003],[305,1014],[115,1163]],strings:[755,640,730,997],
  bulbs:[[22,68],[100,126],[173,145],[243,157],[312,146],[381,112],[549,107],[627,141],[697,154],[766,138],[843,119],[919,73]],
  tree:[[864,410],[907,477],[837,523],[872,543],[925,568],[835,604],[857,646],[887,650],[927,672],[821,688],[851,709],[904,740],[817,776],[848,805],[915,862],[889,885],[856,908],[904,918],[860,965],[925,949]],
  zones:{
    window:[265,150,415,586],tree:[807,378,134,618],piano:[9,916,310,248],bass:[668,546,170,564],
    poster:[22,295,194,300],cat:[22,770,193,119],lamp:[150,589,126,188],cup:[218,786,97,123],
    paper:[773,1063,79,131],boing:[852,1087,53,124],chime:[905,1130,36,119],
    plant:[0,605,151,155],stool:[144,1161,219,147],bulbs:[8,64,925,130],star:[816,362,100,102],
    kick:[389,934,214,210],tom:[383,825,205,107],snare:[547,921,61,67],
    floorTom:[325,912,62,117],cymbal:[268,726,167,101],crash:[510,721,163,91],hat:[580,812,105,95],
    tambourine:[418,716,116,99],roomGuitar:[468,862,257,527]
  }
};
const labels = {
  piano:'Slide along the keys',bass:'Pluck the bass',poster:'Step into the guitar solo',window:'Make it snow',
  tree:'Ring the ornaments',lamp:'Switch the lamp',cat:'Pet the cat',cup:'Tap the cup',
  plant:'Shake the leaves',stool:'Tap the stool',bulbs:'Jingle the lights',star:'Light the star',
  paper:'Open the red present',boing:'Open the gold present',chime:'Open the green present',
  kick:'Kick drum',snare:'Snare',tom:'Tom-toms',floorTom:'Floor tom',cymbal:'Ride cymbal',crash:'Crash cymbal',hat:'Hi-hat',
  tambourine:'Shake the tambourine',roomGuitar:'Swipe to strum'
};
const view = matchMedia('(max-aspect-ratio: 9/10)');
let art, W, H, cw, ch, effects = [], pulse = -10, snow = -10, twinkle = -10, motion = true;
const fx = $('roomFx').getContext('2d'), sf = $('soloFx').getContext('2d');
const now = () => performance.now()/1000;
const center = name => {
  const [x,y,w,h] = art.zones[name];
  return [x+w/2,y+h/2];
};
function canvasSize(ctx, width, height, designWidth, designHeight) {
  const ratio = Math.min(2, devicePixelRatio, 2100/Math.max(width,height));
  ctx.canvas.width = width*ratio;
  ctx.canvas.height = height*ratio;
  ctx.setTransform(ctx.canvas.width/designWidth,0,0,ctx.canvas.height/designHeight,0,0);
}
function box(node,x,y,w,h) {
  Object.assign(node.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
}
function fit() {
  art = view.matches ? vertical : landscape;
  [W,H] = art.size;
  cw = document.documentElement.clientWidth;
  ch = document.documentElement.clientHeight;
  // On a small phone, reserve a row for navigation so the bulbs remain playable.
  const header=art===vertical && cw<560 ? Math.ceil($('help').getBoundingClientRect().bottom)+5 : 0;
  const ratio=W/H, width=Math.min(cw,ch*ratio*1.12), height=Math.min(ch-header,cw/ratio*1.12);
  room.style.top=header ? Math.max(header,(ch-height)/2)+'px' : '0px';
  room.style.bottom=header ? 'auto' : '0px';
  room.style.width = width+'px';
  room.style.height = height+'px';
  const place = (node,x,y,w,h) => box(node,x*width/W,y*height/H,w*width/W,h*height/H);
  const [x,y,d] = art.drum;
  place($('logo'),x-d/2,y-d/2,d,d);
  $('stage').setAttribute('viewBox','0 0 '+W+' '+H);
  $('record').setAttribute('transform',art.record);
  $('backing').setAttribute('d',art.backing);
  const [gx,gy,scale,angle]=art.guitar;
  const mount='translate('+gx+' '+gy+') scale('+scale+')';
  $('stand').setAttribute('transform',mount);
  $('roomGuitar').setAttribute('transform',mount+' rotate('+angle+') translate(-180 -935)');
  for (const [key,zone] of Object.entries(art.zones)) place($(key+'Pad'),...zone);
  canvasSize(fx,width,height,W,H);
  canvasSize(sf,cw,ch,cw,ch);
  effects = [];
  fitSolo();
  fitWindow();
}

// The ring consists of separate, focusable keys with a cut-paper edge.
$('strings').querySelector('svg').innerHTML = window.jazzGuitar;
// Keep each copy's gradients, fretboard and six playable strings independent.
$('roomGuitar').innerHTML = window.jazzGuitar.replaceAll('jg','roomJg').replaceAll('id="string','id="roomString');
function roomPluck(i,human) {
  const string=$('roomString'+i);
  flash(string);
  const point=new DOMPoint(154+10.4*i,568).matrixTransform($('roomGuitar').getScreenCTM());
  const rect=room.getBoundingClientRect();
  add('roomGuitar',(point.x-rect.left)*W/rect.width,(point.y-rect.top)*H/rect.height,i,human);
}
const ringSize = 28;
function buildDial() {
  let svg = '<svg viewBox="-500 -500 1000 1000" aria-label="Piano wheel"><circle r="492" fill="#0f2142" stroke="#ffe2a3" stroke-width="2"/>';
  for (const r of [482,464,452,436]) svg+='<circle r="'+r+'" fill="none" stroke="#feca71" opacity=".6" stroke-width="1.6"/>';
  svg += '<circle r="365" fill="#feb849"/>';
  const point = (theta,r) => [r*Math.cos(theta),r*Math.sin(theta)].join(' ');
  const arc = (a,b,inner,outer) => 'M'+point(a,inner)+'L'+point(a,outer)+'A'+outer+' '+outer+' 0 0 1 '+point(b,outer)+'L'+point(b,inner)+'A'+inner+' '+inner+' 0 0 0 '+point(a,inner)+'Z';
  for (let i=0;i<ringSize;i++) {
    const a=i*tau/ringSize-Math.PI/2, b=a+tau/ringSize;
    svg+='<path data-key="'+i+'" role="button" tabindex="'+(i===0?0:-1)+'" aria-label="Piano key '+(i+1)+'" fill="#fff0c8" stroke-width="4" d="'+arc(a,b,290,427)+'"/>';
  }
  for (let i=1;i<=ringSize;i++) if (![0,3].includes(i%7)) {
    const a=i*tau/ringSize-Math.PI/2;
    svg+='<path pointer-events="none" fill="#132446" d="'+arc(a-.046,a+.046,350,427)+'"/>';
  }
  $('dial').innerHTML = svg+'<circle r="258" fill="none" stroke="#933f21" stroke-width="2" stroke-dasharray="4 9"/><circle r="237" fill="none" stroke="#933f21" stroke-width="2"/></svg>';
}
buildDial();
let dialX, dialY, diameter;
function fitSolo() {
  const narrow = cw/ch < 1.03;
  diameter = narrow ? Math.min(cw*.86,ch*.52) : Math.min(cw*.59,ch*.82);
  dialX = narrow ? cw*.406 : cw*.37;
  dialY = narrow ? Math.max(ch*.295,diameter*.52+12) : ch*.462;
  box($('dial'),dialX-diameter/2,dialY-diameter/2,diameter,diameter);
  Object.assign($('discTitle').style,{left:dialX+'px',top:dialY+'px',fontSize:diameter*.084+'px'});
  const h = narrow ? Math.min(ch*.61,cw*1.16) : Math.min(ch*.85,cw*.565);
  const x = narrow ? cw*.696 : Math.max(cw*.69,dialX+diameter*.43+h*.258);
  const y = narrow ? ch*.567 : ch*.451;
  box($('strings'),x-h*.2,y-h*.5,h*.4,h);
}
const keys = [...$('dial').querySelectorAll('[data-key]')];
function flash(element) {
  element.classList.add('lit');
  clearTimeout(element.cool);
  element.cool = setTimeout(()=>element.classList.remove('lit'),215);
}
function soloNote(i, guitar, human) {
  const j = i%6;
  let x,y;
  if (guitar) {
    const string = $('string'+j);
    flash(string);
    const point = new DOMPoint(154+j*10,550-i%7*50).matrixTransform(string.getScreenCTM());
    x=point.x; y=point.y;
  } else {
    flash(keys[i%ringSize]);
    const theta = (i+.5)*tau/ringSize - Math.PI/2;
    x=dialX+Math.cos(theta)*diameter*.38; y=dialY+Math.sin(theta)*diameter*.38;
  }
  add('solo',x,y,i,human);
}

// All drawing uses the same coordinates as the touch regions and the music cues.
function add(kind,x,y,i=0,human=false) {
  effects.push({kind,x,y,i,human,t:now()});
  if (effects.length>55) effects.shift();
}
function accent(name,i=0,human=false) {
  const [x,y]=center(name);
  add(name,x,y,i,human);
}
function glow(ctx,x,y,r,power) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffffce'); g.addColorStop(.31,'#ffdf73a6'); g.addColorStop(1,'#ffb94800');
  ctx.save();ctx.globalAlpha*=limit(power,0,1);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
}
function sparkle(ctx,x,y,r,color='#fff8be') {
  ctx.beginPath();
  for (let i=0;i<8;i++) {
    const a=i*tau/8, d=i%2 ? r*.24 : r;
    ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d*1.24);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function drawSky(t) {
  const [l,top,r,b]=art.sky, rain=t-snow;
  fx.save();
  maskGlass(fx);
  drawWeather(t);
  const flurry = Math.max(0,1-rain/4);
  const count = motion && viewIndex!==2 ? 65+Math.floor(flurry*115) : 0;
  fx.fillStyle='#fff';
  for(let i=0;i<count;i++) {
    const y=top+(i*173+t*(28+(i%9)*6))%(b-top);
    const x=l+(i*97.3+Math.sin(t+i*50)*12+flurry*Math.sin(i+t*3)*55)%(r-l);
    fx.globalAlpha=.36+(i%10)*.058;
    fx.beginPath();fx.arc(x,y,1+i%4*.63,0,tau);fx.fill();
  }
  fx.restore();
}
function ambient(t) {
  const beat=motion?Math.max(0,1-(t-pulse)*3):0;
  for (let group of [art.bulbs,art.tree]) group.forEach(([x,y],i)=>{
    const w=motion ? Math.cos(t*2+i*12.95)*.16 : 0;
    glow(fx,x,y,group===art.bulbs?42:33,.26+w+beat*.45);
    const u=motion ? ((t-twinkle)*2-i*.074) : 0;
    if (group===art.tree && u>0 && u<1) sparkle(fx,x,y,Math.sin(u*Math.PI)*18);
  });
  if(!room.classList.contains('dark')){
    const [x,y]=center('lamp');
    glow(fx,x,y-30,149,.24+.09*beat);
  }
  if (motion) {
    const [x,y]=art.cup;
    fx.save();fx.lineWidth=3;fx.lineCap='round';
    for(let i=0;i<3;i++) {
      const a=(t*.58+i/3)%1;
      fx.strokeStyle='rgba(255,249,221,'+(Math.sin(a*Math.PI)*.83)+')';
      fx.beginPath();fx.moveTo(x+i*6-8,y-a*74);fx.bezierCurveTo(x+24,y-14-a*74,x-21,y-25-a*74,x+4,y-34-a*74);fx.stroke();
    }
    fx.restore();
  }
}
function pianoKey(index,k) {
  const [a,b,c,d]=art.keys;
  const mid=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
  const u=index/16,v=(index+1)/16;
  if (!k) return mid(a,b,(u+v)/2);
  const points=[mid(a,b,u),mid(a,b,v),mid(d,c,v),mid(d,c,u)];
  fx.beginPath();
  for(const p of points) fx.lineTo(...p);
  fx.closePath();fx.fillStyle='rgba(255,162,30,'+k+')';fx.fill();fx.lineWidth=2;fx.strokeStyle='#fff8ab';fx.stroke();
  const [x,y]=mid(a,b,(u+v)/2);
  glow(fx,x,y,43,k);
  return [x,y];
}
function pluck(index,p,k) {
  const [x,y,a,b]=art.strings, offset=index-1.5;
  fx.beginPath();fx.moveTo(x+offset*5,y);fx.quadraticCurveTo((x+a)/2+offset*9+Math.sin(p*52)*k*21,(y+b)/2,a+offset*8,b);
  fx.lineWidth=3;fx.strokeStyle='#fff8bb';fx.stroke();
  glow(fx,a+offset*9,b-80,47,.75*k);
}
function tambourine(t) {
  const [x,y]=center('tambourine');
  const last=effects.findLast(e=>e.kind==='tambourine');
  const dt=motion && last ? Math.max(0,t-last.t) : 2;
  const shake=Math.sin(dt*48)*Math.exp(-dt*8);
  fx.save();
  fx.translate(x,y);
  fx.strokeStyle='#1d2032';
  fx.fillStyle='#ead2ad';
  fx.lineWidth=2.3;
  fx.beginPath();fx.rect(-3,33,6,art===vertical?70:85);fx.fill();fx.stroke();
  fx.translate(0,31);fx.rotate(.06+shake*.36);fx.translate(0,-31);
  for (const [width,color,dy] of [[17,'#23202c',3],[12,'#93221c',3],[10,'#ed3821',-1],[2,'#ffab5e',-5]]) {
    fx.lineWidth=width;fx.strokeStyle=color;
    fx.beginPath();fx.ellipse(0,dy,45,31,0,0,tau);fx.stroke();
  }
  for (let i=0;i<8;i++) {
    const angle=(i+.38)*tau/8;
    fx.save();fx.translate(45*Math.cos(angle),31*Math.sin(angle));fx.rotate(angle+shake*.22);
    for (let j of [-1,1]) {
      fx.beginPath();fx.ellipse(j*2,1,2.7,7.2,0,0,tau);
      fx.fillStyle=j===1?'#ffebbb':'#abb3bd';fx.strokeStyle='#312336';fx.lineWidth=1.4;
      fx.fill();fx.stroke();
    }
    fx.restore();
  }
  fx.restore();
}
function stick(x,y,p,dir) {
  const a = dir*(.25+.87*(1-Math.exp(-p*11)));
  const handX = x+dir*104, handY=y+43;
  fx.save();fx.translate(handX,handY);fx.rotate(a);
  fx.lineCap='round';
  for(const [color,width] of [['#182039',9],['#e9ac61',5]]) {
    fx.strokeStyle=color;fx.lineWidth=width;fx.beginPath();
    fx.moveTo(dir*16,0);fx.lineTo(-dir*111,0);fx.stroke();
    fx.lineWidth=width+3;fx.beginPath();fx.moveTo(-dir*111,0);fx.lineTo(-dir*114,0);fx.stroke();
  }
  fx.restore();
}
function musicNote(ctx,x,y,s,angle,color,heart=false) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);
  ctx.fillStyle=color;ctx.strokeStyle='#151d36';ctx.lineWidth=2.6;ctx.lineJoin='round';
  ctx.beginPath();
  if(heart) {
    ctx.moveTo(0,10);ctx.bezierCurveTo(-38,-13,-7,-24,0,-12);ctx.bezierCurveTo(7,-24,38,-13,0,10);
  } else {
    ctx.moveTo(5,-10);ctx.lineTo(5,-31);ctx.quadraticCurveTo(25,-24,19,-11);
    ctx.quadraticCurveTo(14,-21,10,-20);ctx.lineTo(10,0);ctx.bezierCurveTo(6,14,-17,8,-9,-2);ctx.quadraticCurveTo(-4,-9,5,-7);ctx.closePath();
  }
  ctx.stroke();ctx.fill();ctx.restore();
}
const colors=['#ffcd3f','#66dac3','#f85b43','#ffefbc'];
const percussion=['hat','crash','cymbal','snare','tom','floorTom','kick'];
function paintEvent(event,p) {
  const {kind,i,human}=event;
  let {x,y}=event;
  const ctx=kind==='solo'?sf:fx;
  if ((ctx===sf)===solo.hidden) return;
  const k = Math.max(0,1-p*2.6), fly=motion ? p : 0;
  ctx.save();
  if(surpriseKinds.has(kind)) {
    drawSurprise(ctx,event,p,!motion);
    ctx.restore();
    return;
  }
  ctx.globalAlpha=Math.min(1,(1-p)*2);
  if(kind==='pianoFill')glow(ctx,x,y,52,k*.62);
  if(kind==='piano') [x,y]=pianoKey(i,k);
  if(kind==='bass' && k) pluck(i,fly,k);
  if(percussion.includes(kind) && k) {
    ctx.save();ctx.globalAlpha*=Math.min(k*3,1);
    if(kind==='tom')x+=i%2?52:-52;
    const r=kind==='kick'?art.drum[2]/2:42;
    if(motion && kind!=='kick')stick(x,y,fly,kind==='cymbal'||kind==='floorTom'?1:-1);
    ctx.save();ctx.globalAlpha*=k;ctx.strokeStyle='#fff2a1';ctx.lineWidth=4;
    for(let n=0;n<8;n++){
      ctx.beginPath();const a=tau*n/8+.2;
      const d=r+fly*66;ctx.moveTo(x+d*Math.cos(a),y+d*Math.sin(a));
      ctx.lineTo(x+(d+16)*Math.cos(a),y+(d+16)*Math.sin(a));ctx.stroke();
    }
    ctx.restore();glow(ctx,x,y,r*1.35,k*.48);ctx.restore();
  }
  if(kind==='tambourine' && k) {
    for(const side of [-1,1])sparkle(ctx,x+side*(61+fly*35),y-26,14*k);
  }
  if (kind==='solo'||kind==='roomGuitar'||kind==='present'||kind==='window'||kind==='tree'||kind==='lamp') {
    glow(ctx,x,y,ctx===fx?72:38,k);
    for(let j=0;j<5;j++) {
      const a=j*tau/5+i, d=(16+fly*78)*(ctx===fx?1:0.7);
      sparkle(ctx,x+Math.cos(a)*d,y+Math.sin(a)*d,(1-p)*(ctx===fx?16:11));
    }
  }
  if((human||i%3===0) && !['window','lamp'].includes(kind)){
    const c=kind==='cat'?'#ff6758':colors[i%4];
    const s=ctx===fx ? (human?1.28:.84) : Math.min(1,cw/590);
    musicNote(ctx,x+(fly*32+14)*(i%2?-1:1),y-24-fly*(ctx===fx?120:69),s,.32*Math.sin(fly*6+i),c,kind==='cat');
  }
  ctx.restore();
}
function draw(t) {
  const ctx=solo.hidden?fx:sf;
  ctx.clearRect(0,0,solo.hidden?W:cw,solo.hidden?H:ch);
  if(solo.hidden) {
    if(motion)$('vinyl').setAttribute('transform','rotate('+(music.currentTime*53)+')');
    drawSky(t);ambient(t);tambourine(t);
  } else {
    for(let i=0;i<40;i++) {
      const x=((i*137+.32)%41)/41*cw, y=((i*i*51+3*i+.25)%89)/89*ch;
      if(Math.hypot(x-dialX,y-dialY)>diameter*.49)
        sparkle(sf,x,y,(.76+(motion ? .24*Math.sin(t*2+i) : 0))*(i%5+1),'#f8d98c');
    }
  }
  effects=effects.filter(e=>{
    const duration=surpriseKinds.has(e.kind) ? (motion ? 1.6 : .45) : (motion ? .84 : .2);
    const p=Math.max(0,t-e.t)/duration;
    if(p>=1)return false;
    paintEvent(e,p);
    return true;
  });
}
