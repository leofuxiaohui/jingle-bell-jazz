// Tiny ink drawings. Positions and colours are deterministic for any given tap.
// Keep the same pose throughout a reduced-motion response.
const surprisePaths = new Map();
function drawSurprise(ctx, {kind,x,y,i=0}, p, still) {
  const t = still ? .37 : Math.max(0,Math.min(1,p));
  const ink='#201c32', paper='#fff4cf', red='#ef3826', gold='#ffbe2c', mint='#60ddd1';
  const palette=[red,gold,mint,paper];
  const {sin,cos,PI,exp}=Math;
  const flip=i%2 ? -1 : 1;
  const rise=1-(1-t)**3;
  const bounce=1-exp(-8*t)*cos(19*t);
  const edge=ctx.canvas.width/ctx.getTransform().a;
  const size=edge<1000 ? 1.24 : 1;
  const inset=Math.min(edge-54*size,Math.max(54*size,x));
  const offset=(inset-x)/size;
  ctx.save();
  ctx.globalAlpha=still ? 1 : Math.min(1,(1-t)*4);
  ctx.translate(x,y);
  ctx.scale(size,size);
  ctx.lineCap=ctx.lineJoin='round';

  function at(dx,dy,angle,scale,render) {
    ctx.save();ctx.translate(dx,dy);ctx.rotate(angle);ctx.scale(scale,scale);
    render();ctx.restore();
  }
  function pen(d,fill,stroke=ink,width=2.6) {
    if(!surprisePaths.has(d)) surprisePaths.set(d,new Path2D(d));
    const shape=surprisePaths.get(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(shape);}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(shape);}
  }
  function dot(dx,dy,r,fill,stroke) {
    ctx.beginPath();ctx.arc(dx,dy,r,0,2*PI);
    ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
  }
  function heart(dx,dy,s,a) {
    at(dx,dy,a,s,()=>{
      pen('M0 15C-35-5-11-26 0-11C11-25 31-5 0 15Z',red);
      pen('M-11-5Q-11-10-6-10',null,paper,2.6);
    });
  }
  function glint(dx,dy,s,a) {
    at(dx,dy,a,s,()=>{
      pen('M0-18Q2-3 14 0Q2 2 0 17Q-3 2-14 0Q-2-3 0-18Z',gold,'#6b3627',1.8);
      dot(0,0,3,paper);
    });
  }
  function snowman() {
    const h=15+80*bounce;
    const sway=flip*9*sin(t*14)*exp(-2*t);
    ctx.beginPath();ctx.moveTo(0,0);
    for(let k=1;k<=8;k++)ctx.quadraticCurveTo((k%2?30:-30)+sway*k/8,-h*(k-.5)/8,sway*k/8,-h*k/8);
    ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle='#ffdc83';ctx.lineWidth=2;ctx.stroke();
    at(sway,-h,sway*.025,Math.min(1,.33+bounce),()=>{
      pen('M-12 4L-33-12M-26-6L-35-5M15 4L30-10M26-6L26-14',null,ink,3.4);
      dot(0,7,20,paper,ink);dot(0,-14,17,paper,ink);
      pen('M-15-2Q0 2 15-3L16 4L10 5L19 19L10 22L4 6Q-4 8-16 5Z',red);
      pen('M-20-24L-13-25L-14-42L8-45L12-28L19-29L20-24L-20-19Z','#264361');
      pen('M-12-29L10-32',null,gold,3);
      dot(-6,-14,2,ink);dot(5,-15,2,ink);dot(-2,12,2,ink);dot(-2,20,2,ink);
      pen('M-1-13L13-11L0-8Z','#ff7827',ink,1.5);
      pen('M-5-8Q-2-4 2-6',null,ink,1.8);
    });
  }

  if(kind==='boing') snowman();
  if(kind==='paper') {
    for(let j=0;j<15;j++) {
      const dir=sin(8*j+i), h=132+38*cos(j*4);
      at(offset*rise+dir*(58+24*sin(j))*rise, t*(210*t-2*h),j+t*11,1,()=>{
        pen(j%2?'M-4-7L6-6L4 6L-5 7Z':'M-6-6L6 0L-6 6Z',palette[(j+i)%4],ink,1.5);
      });
    }
    at(offset*rise,-78*rise-9,flip*.4*sin(9*t),.5+.5*rise,()=>{
      pen('M-5-2L-26 25L-14 21L-9 30L2 1L16 28L19 17L30 21L5-4Z',red);
      pen('M0 0Q-36-34-32-4Q-32 16 0 0Q36 19 32-7Q30-32 0 0Z',red);
      pen('M-21-8L-3-1L19-9',null,paper,2.4);dot(0,0,6,gold,ink);
    });
  }
  if(kind==='chime') {
    for(let j=0;j<6;j++){
      const a=j*PI/3+t*3*flip;
      glint(offset+49*cos(a)*rise,-74*rise+36*sin(a),.65+.25*sin(13*t+j),a);
    }
    at(offset,-74*rise,-.25+.2*sin(t*12),Math.max(.4,bounce),()=>{
      pen('M-14 6V-22L20-29V6C17 21-6 16 1 5Q5 0 13 1V-17L-7-13V12C-9 24-35 27-29 13Q-26 7-14 6Z',mint);
      pen('M-8-19L14-24',null,paper,2.4);
    });
  }
  if(kind==='cat' && i%2) {
    const dx=offset+18, dy=-40-58*rise;
    dot(dx-12,dy+41,4,paper,ink);dot(dx-5,dy+32,6,paper,ink);
    at(dx,dy,.05*sin(8*t),.7+.3*rise,()=>{
      pen('M-29 13C-49 6-44-18-27-17Q-22-32-5-23Q15-36 24-19C44-21 49 10 32 14Q27 28 12 21Q-3 30-13 21Q-27 26-29 13Z',paper);
      pen('M-25 0Q-9-21 14-3L25-11L23 11L14 3Q-11 21-25 0Z','#50cbb9');
      pen('M-6-9Q-1 0-6 9M4-6L10-6M4 0L10 0',null,ink,2);
      dot(-14,-2,2.3,ink);
    });
  } else if(kind==='cat'||kind==='cup') {
    const cup=kind==='cup';
    if(cup) {
      for(let j=-1;j<=1;j++)at(12*j,-18-25*t,.13*sin(t*8+j),1,()=>{
        pen('M0 0C23-19-21-25 0-46',null,'#fff4d8d9',3.8);
      });
    }
    for(let j=0;j<3;j++) {
      const dx=offset+(j-1)*25*rise+sin(7*t+j)*7;
      const dy=-30-rise*(j===1?109:79)+9*sin(j*6+6*t);
      if(cup && (j!==1 || i%2)) {
        dot(dx,dy,8+j,mint,ink);dot(dx-3,dy-3,2.8,paper);
      } else heart(dx,dy,j===1?1:.68,(j-1)*.28+.12*sin(7*t));
    }
  }
  if(kind==='plant') {
    for(let j=0;j<6;j++) {
      const dx=offset+(j-2)*23*rise+10*sin(j+12*t);
      at(dx,190*t*t-(235+45*sin(2*j))*t,j*2+flip*t*5,.84+.16*cos(j),()=>{
        pen('M-17 7Q-11-12 15-10Q13 15-17 7Z',j%2?'#4caf69':'#c0db52');
        pen('M-21 10L8-5M-5 2L-4-4',null,ink,1.8);
      });
    }
  }
  if(kind==='stool') {
    for(let j=0;j<7;j++) {
      const a=(j-3)*.44+.12*flip;
      const d=(j%2?53:64)*(.6+.55*bounce);
      at(d*sin(a),-d*cos(a),a,1,()=>{
        pen('M-2 4L-5-18L6-16L2 4Z',j%2?mint:gold);
      });
    }
    glint(0,-18-19*bounce,1.24,t*flip);
  }
  if(kind==='star'||kind==='bulbs') {
    const star=kind==='star';
    for(let j=0;j<(star?15:7);j++) {
      const u=(t+j*.135)%1;
      const dx=star ? offset*rise+sin(j*9+i+u*2)*(25+56*u) : (x>edge/2?-1:1)*u*106;
      const dy=star ? u*u*204-22 : u*42+sin(u*8)*13;
      glint(dx,dy,.32+.65*sin(PI*u),t*flip+j*.25);
    }
    glint(0,0,1.5+.7*sin(t*12),t);
  }
  ctx.restore();
}
