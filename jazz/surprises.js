// Tiny ink drawings. Positions and colours are deterministic for any given tap.
// Keep the same pose throughout a reduced-motion response.
const surprisePaths = new Map();
function drawSurprise(ctx, {kind,x,y,i=0,hit=-10}, p, still) {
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
  // Repeated drum hits give the same toy a little extra kick.
  const kick=still ? 0 : Math.max(0,1-(now()-hit)/.22);
  function popToy(redBox,render) {
    const lift=still ? 1 : Math.min(1,(1-t)/.19);
    const jump=(1-.96*exp(-11*t)*cos(20*t))*lift;
    // Fan the three springs apart so fast rhythms still show all three faces.
    const dx=(redBox ? (edge<1000?-54:-32) : Math.min(-4,offset+5))*jump;
    const dy=-15-(redBox?112:99)*jump-13*kick;
    const sway=still ? 0 : flip*(6*sin(t*15)+kick*4);
    const headX=dx+sway;
    const stem=dy+20;
    ctx.beginPath();ctx.moveTo(0,0);
    for(let k=1;k<=7;k++){
      const f=k/7;
      ctx.quadraticCurveTo(headX*f+(k%2?-22:22),stem*(f-.07),headX*f,stem*f);
    }
    ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle='#ffe190';ctx.lineWidth=2.5;ctx.stroke();
    at(headX,dy,sway*.023,Math.min(edge<1000 ? .89:1,.24+.85*jump),render);
  }
  function santa() {
    const white='#fffaf0', pink='#ff9571';
    // Red coat, belt and waving mitten.
    pen('M-27 46Q-37 24-22 13Q0 2 22 13Q36 26 27 46Q1 54-27 46Z',red);
    pen('M-29 32Q0 37 30 32L29 41Q2 46-29 41Z',ink);
    pen('M-6 34H7V43H-6Z',gold);pen('M-2 37H3V40H-2Z',ink,null);
    at(-24,30,-.55+.42*sin(t*33),1,()=>{
      pen('M-8 4Q-14-13-10-25L7-24L9 0Q1 11-8 4Z',red);
      pen('M-9-24C-25-50-2-55 1-39Q12-47 8-32L6-24Z','#14766c');
      pen('M-12-29L10-28L10-20L-12-21Z',white);
    });
    pen('M-27-17Q-36-9-28 1Q-36 14-22 18Q-23 27-11 26Q0 40 10 26Q25 29 25 16Q38 12 30 1Q36-9 27-17Z',white);
    pen('M-24-19Q-26 4-12 5L15 4Q27 3 24-19Z','#ffbd88',ink,1.8);
    dot(-18,-2,4,pink);dot(18,-2,4,pink);
    pen('M-14-7Q-11-12-7-7M7-7Q11-12 14-7',null,ink,3);
    dot(0,10,6,ink);
    pen('M-4 13Q0 8 4 13Q0 17-4 13Z',red,null);
    pen('M0 1Q-6-3-14 4L-21 5Q-13 15 0 8Q12 15 21 5L14 4Q5-3 0 1Z',white,ink,1.7);
    dot(0,0,5.4,pink,ink);dot(-1.5,-2,1.5,white);
    pen('M-25-20Q-23-53 7-52Q30-53 39-30L21-37L24-19Z',red);
    pen('M-16-34Q-10-43 2-44',null,'#ff9866',3);
    pen('M-28-23Q-7-33 27-23Q33-19 28-12Q0-19-27-12Q-34-18-28-23Z',white);
    dot(38,-28,8.4,white,ink);
  }
  function reindeer() {
    const caramel='#d77c37', tan='#ffd398';
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      for(const [color,width] of [[ink,10],['#fab859',5]]){
        pen('M14-16Q36-38 25-50M29-34Q38-34 38-45M28-40Q17-40 17-47',null,color,width);
      }
      pen('M17-11Q23-30 42-23Q39-3 22-4Z',caramel);
      pen('M24-11Q24-18 35-19Q31-11 24-11Z','#ffb39e',null);
      ctx.restore();
    }
    pen('M-18 18L-22 40Q0 47 22 40L18 18Z',caramel);
    pen('M-16 19Q-31 28-34 34L-25 42L-12 34M16 19Q31 28 34 34L25 42L12 34',caramel);
    pen('M-34 34L-25 42L-31 46L-39 39ZM34 34L25 42L31 46L39 39Z',ink);
    pen('M-21 13L21 13L23 24Q0 34-23 24Z','#1b917f');
    dot(0,30,7,gold,ink);
    pen('M-3 32H3M0 32V36',null,ink,2);
    pen('M-26-4C-26-36 26-36 26-4C28 28-28 28-26-4Z',caramel);
    pen('M-5-23L-10-30Q0-30 5-24L10-28L8-19',caramel);
    dot(-11,-7,3.4,ink);dot(11,-7,3.4,ink);
    dot(-12,-8,1,paper);dot(10,-8,1,paper);
    pen('M-19 9Q-16-2 0-2Q16-2 19 9Q19 23 0 23Q-19 22-19 9Z',tan,ink,1.6);
    pen('M-7 13Q0 20 8 13',null,ink,2.2);
    dot(0,4,9+kick,red,ink);dot(-3,1,2.7,paper);
    glint(7,-2,.26+.12*sin(t*16),t);
  }
  function snowman() {
    const h=15+80*bounce+14*kick;
    const sway=flip*9*sin(t*14)*exp(-2*t)-(edge<1000?37:43)*rise;
    ctx.beginPath();ctx.moveTo(0,0);
    for(let k=1;k<=8;k++)ctx.quadraticCurveTo((k%2?30:-30)+sway*k/8,-h*(k-.5)/8,sway*k/8,-h*k/8);
    ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle='#ffdc83';ctx.lineWidth=2;ctx.stroke();
    at(sway,-h,.16*sin(14*t)*flip,Math.min(edge<1000 ? .84:1,.33+bounce),()=>{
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
    popToy(true,santa);
  }
  if(kind==='chime') {
    for(let j=0;j<6;j++){
      const a=j*PI/3+t*3*flip;
      glint(offset+56*cos(a)*rise,-97*rise+58*sin(a),.48+.18*sin(13*t+j),a);
    }
    popToy(false,reindeer);
  }
  if(kind==='santaHat') {
    // Let each "Ho" fly out to the left, clear of the top controls.
    for(let j=0;j<3;j++) {
      const u=still ? .38 : Math.min(1,(t-.16*j)*1.46);
      if(u<=0)continue;
      const dx=-(57+38*j)*(1-(1-u)**5);
      at(dx,-12-29*sin(PI*u)+j*22,-.23+.1*j,Math.min(1,u*7),()=>{
        ctx.globalAlpha*=Math.min(1,(1-u)*5);
        ctx.textAlign='center';ctx.font='bold 38px Hand, cursive';
        ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.strokeText('Ho!',0,0);
        ctx.fillStyle=j%2 ? gold : paper;ctx.fillText('Ho!',0,0);
      });
    }
    glint(40,39,.87+.37*sin(19*t),t);
    glint(-31,-28,.54+.24*cos(19*t),-t);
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
