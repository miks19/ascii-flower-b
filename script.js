// Ever in Bloom · self-contained software 3D renderer
(() => {
'use strict';
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', {alpha:false});
const {sin,cos,abs,sqrt,pow,max,min,floor,ceil,PI} = Math, TAU=PI*2;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
let seed=5319;
function rand() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
const range=(a,b)=>mix(a,b,rand());
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const blend=(a,b,t)=>add(a,mul(sub(b,a),clamp(t)));
const origin=[0,0,0], up=[0,1,0], front=[0,0,1];
const polar=(r,a,h)=>[r*sin(a),h,r*cos(a)];
const basis=(dir,ref=up)=>{
  const n=unit(dir), x=unit(cross(ref,n)), y=cross(n,x);
  return (i,j,k)=>add(mul(x,i),add(mul(y,j),mul(n,k)));
};
const colors={};
function rgb(hex) {
  return colors[hex] ||= [hex>>16,(hex>>8)&255,hex&255];
}
const words=['rose','lily','bloom','leaf','stem','paper','love','morpho','fly'];
const groups=[];
let current;
function group(center=origin, motion=0, delay=0, wing=0) {
  current={center,motion,delay,wing,phase:range(0,TAU),points:[],indices:[]};
  groups.push(current);
  return current;
}
// Uniformly sample a parametric patch. Each vertex stores its open and bud
// positions, three color channels and the word used to typeset this surface.
function patch(word,nu,nv,sample) {
  const id=words.indexOf(word), p=current.points, f=current.indices;
  for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){
    const [v,c,b=v]=sample(i/nu,j/nv);
    const k=p.length/10;
    p.push(...v,...b,...c,id);
    if(i*j) f.push(k-nu-2,k-1,k, k-nu-2,k,k-nu-1);
  }
}
function tube(a,b,r0,r1,word,color,n=6,bend=origin) {
  const axes=basis(sub(b,a),abs(unit(sub(b,a))[1])>.93?front:up);
  patch(word,n,4,(s,t)=>{
    const a0=s*TAU,r=mix(r0,r1,t);
    const pos=add(blend(a,b,t),mul(bend,4*t*(1-t)));
    return [add(pos,axes(r*cos(a0),r*sin(a0),0)),mul(color,.78+.29*cos(a0+1))];
  });
}
function bead(o,r,word,color,axis=front,stretch=1) {
  const frame=basis(axis,abs(unit(axis)[1])>.94?front:up);
  patch(word,6,4,(u,v)=>{
    const l=PI*(v-.5),a=u*TAU;
    const p=frame(cos(a)*cos(l),sin(a)*cos(l),stretch*sin(l));
    return [add(o,mul(p,r)),mul(color,.93+.27*p[1]-.15*p[0])];
  });
}
function leaf(base,tip,w,normal) {
  const dir=sub(tip,base), side=unit(cross(normal,dir)), n=unit(cross(dir,side));
  const twist=range(-.65,.65), arch=range(.25,.65), tone=rand();
  const green=blend(rgb(0x439061),rgb(0x94bd55),tone);
  patch('leaf',6,11,(s,t)=>{
    const u=2*s-1, bw=pow(max(0,sin(PI*t)),.8)*(1.17-.34*t);
    const x=u*w*bw*(1+.045*cos(14*PI*t));
    const z=w*(arch*sin(PI*t)+bw*(.38*abs(u)+twist*u*(2*t-1)));
    const pos=add(blend(base,tip,t),add(mul(side,x),mul(n,z)));
    let c=blend(rgb(0x083932),green,.21+.47*t+.23*u+.18*abs(u));
    if(s===.5) c=blend(c,rgb(0xd1ec89),.53);
    if(abs(u)===1) c=mul(c,1.35);
    return [pos,mul(c,.68+.36*t+.1*cos(29*t-4*abs(u)))];
  });
}

// Roses unfurl from a compact spiral into successively broader, rolled lips.
const roseColors=[
  [0x320016,0x900024,0xff2354,0xffc4b5],
  [0x73092e,0xe84475,0xff96ab,0xffe0d4],
  [0x892443,0xfa778b,0xffbcae,0xfff1d3],
  [0x380420,0x95002d,0xeb1246,0xff6384]
].map(p=>p.map(rgb));
function rose(place,palette) {
  const [shade,low,mid,high]=roseColors[palette];
  // A cupped inner whorl closes the gaps between curled petals.
  patch('rose',22,7,(u,v)=>{
    const r=.72*v, x=r*cos(TAU*u),y=r*sin(TAU*u);
    return [place(x,y,-.06-.27*v*v),blend(shade,low,.25*v),place(x*.5,y*.5,-.12)];
  });
  const start=range(0,TAU);
  for(let i=0;i<19;i++){
    const f=i/18, angle=start+i*2.4;
    const radius=(.085+.94*pow(f,1.18))*range(.96,1.04);
    const breadth=mix(1.68,.92,sqrt(f)), twist=range(.09,.24);
    const level=.44-.54*f*f+range(-.045,.045);
    patch('rose',15,9,(s,v)=>{
      const u=2*s-1, e=abs(u), fold=pow(v,5), scallop=.027*sin(7*u+angle)+.014*sin(12*u-1);
      const theta=angle+u*breadth*(.63+.37*sqrt(v))+(1-v)*.46;
      const roll=(.04+.14*f)*fold*(1-u*u);
      const r=radius*(.31+.59*pow(v,.83)+twist*u-.21*u*u+scallop*fold)+roll;
      const h=mix(-.68,level,sin(v*1.42))-.22*u*u*v-.14*f*fold+scallop*v;
      const p=place(r*cos(theta),r*sin(theta),h);
      const closed=place(.47*r*cos(theta),.47*r*sin(theta),h+.49*f*v);
      const k=clamp(.015+.7*v**3+.18*(1-e)+.12*u+.055*sin(theta+1));
      let c=k<.54?blend(shade,low,k/.54):blend(low,mid,(k-.54)/.46);
      c=blend(c,high,pow(v,10)*(.92-.45*e));
      return [p,mul(c,.84+.18*sin(theta+.1)+.14*v),closed];
    });
  }
}
function lily(place,white) {
  const base=range(0,TAU);
  for(let i=0;i<6;i++){
    const angle=base+i*PI/3+range(-.085,.085), len=range(.9,1.09);
    const width=(i%2?.282:.37)*range(.94,1.1), curl=range(.48,.85);
    patch(i%2?'bloom':'lily',14,22,(s,v)=>{
      const u=2*s-1,e=abs(u),a=angle+.095*sin(4*v+i);
      const w=width*pow(max(0,sin(PI*v)),.79)*(.85+.32*v);
      const lateral=u*w*(1+.055*cos(19*v+i));
      const r=len*(.04+.97*v**1.26);
      const z=-.34+1.55*v-.58*v*v-curl*pow(v,4)+.16*e*e*sin(v*PI)
        +.046*sin(v*17+i)*e*e+.065*(i%2)-.07*(1-e)**4;
      const x=r*cos(a)-lateral*sin(a),y=r*sin(a)+lateral*cos(a);
      let c=white ? blend(rgb(0xff9bad),rgb(0xfff6e6),.22+v+.63*e)
                  : blend(rgb(0xc70652),rgb(0xff7ca9),.18+.64*e+.42*v);
      c=blend(c,rgb(0xfffaee),max(pow(e,3),smooth((v-.74)*4)));
      c=blend(rgb(0xe8dd81),c,smooth(v*5));
      if(v>.2 && v<.62 && e<.75 && rand()<.17) c=mul(rgb(0xb40a43),.67);
      c=mul(c,.49+.31*v+.24*e+.11*sin(a)+.09*cos(12*u));
      return [place(x,y,z),c,place(x*.23,y*.23,-.34+1.36*v)];
    });
  }
  for(let i=0;i<7;i++){
    const a=i*TAU/6, r=i===6?0:range(.22,.32);
    const tip=place(r*cos(a),r*sin(a),range(.49,.76));
    const dir=unit(sub(place(-sin(a),cos(a),.3),place(0,0,0)));
    tube(place(0,0,-.34),tip,.023,.012,'lily',rgb(0xffeb93));
    bead(tip,.055,'bloom',rgb(i===6?0xfff5be:0xffac32),dir,1.78);
  }
}
const heads=[];
function flower(o,dir,size,type) {
  const frame=basis(dir),place=(x,y,z)=>add(o,mul(frame(x,y,z),size));
  const root=place(0,0,-.48);
  group();
  const knot=polar(.21,heads.length*2.4,-3.02);
  tube(polar(.34,heads.length*2.4,-4.83),knot,.068,.065,'stem',rgb(0x618c4a));
  tube(knot,root,.065,.1,'stem',rgb(0x618c4a),7,mul(unit([o[0],0,o[2]]),-.16));
  group(o,.045,range(.1,.95));
  for(let i=0;i<5;i++){
    const a=TAU*i/5;
    leaf(root,place(.67*cos(a),.67*sin(a),-.39),.15,dir);
  }
  if(type<4) rose(place,type);
  else lily(place,type===5);
  heads.push(place(0,.33,.57));
}

// The front trio sits forward of two staggered rings of blossoms.
function arrange() {
  flower([-.24,2.21,2.68],[-.12,.34,1],1.44,0);
  flower([-1.99,1.19,2.21],[-.34,.16,1],1.47,4);
  flower([1.78,1.23,2.41],[.33,.17,1],1.44,5);
  flower([-.09,.47,2.88],[.08,-.03,1],.78,1);
  flower([-2.57,2.69,.94],[-.63,.52,.8],1.06,1);
  flower([1.99,2.89,1.76],[.39,.47,.87],1.23,1);
  flower([-1.24,3.6,1.08],[-.26,.68,.76],1.34,5);
  flower([.71,3.79,.46],[.18,.85,.66],1.09,3);
  for(let i=0;i<6;i++){
    const a=1.37+i*.704;
    flower(polar(3.06,a,1.72+.24*cos(i*4)),polar(1,a,.23),i===1||i===4?1.33:1.08,[0,4,2,0,5,3][i]);
  }
  for(let i=0;i<4;i++) {
    const a=1.93+i*.805;
    flower(polar(1.94,a,2.95+.22*sin(i*4)),polar(1,a,.84),1.18,[5,1,4,0][i]);
  }
  flower([-.32,3.65,-.93],[-.35,1,-.52],1.08,2);

  // Outer lance-shaped leaves, then branching sprays of baby's breath.
  for(let i=0;i<42;i++){
    const a=i*2.4,h=range(.37,2.76),r=range(3.83,4.56)-.24*h;
    const base=polar(2.04,a,-.26), tip=polar(r,a+range(-.29,.29),h);
    if(tip[2]>2.65 || tip[1]<1.2) {tip[2]*=.72;tip[0]*=.86;tip[1]*=.6;}
    group(base,.087);
    leaf(base,tip,range(.25,.47),polar(1,a+range(-.94,.94),range(.15,.62)));
  }
  for(let i=0;i<18;i++){
    const a=i*2.4,h=range(2.95,4.05);
    const base=polar(1.72,a,1.48), tip=polar(2.61-(h-3)*.96,a+.3,h);
    group(base,.066);
    leaf(base,tip,.32,polar(1,a,.4));
  }
  for(let i=0;i<18;i++){
    const a=i*2.4+.41, h=i%3===0?range(3.55,4.32):range(.86,2.87);
    const r=h>3?range(2.2,2.75):range(3.44,3.92);
    const base=polar(r*.44,a,h-1.79);
    if(cos(a)>.78 || h<1.49) continue;
    group(base,.092);
    const core=polar(r-.39,a,h-.38);
    tube(base,core,.031,.018,'stem',rgb(0x81964e),4);
    for(let j=0;j<7;j++){
      const q=add(core,polar(range(.16,.53),j*2.4,range(.03,.7)));
      tube(core,q,.018,.01,'stem',rgb(0x93ae62),4);
      const b=range(.058,.106);
      bead(q,b,'bloom',rgb(j%3?0xfff7db:0xffcfbf));
    }
  }
}

const waist=-3.02;
function paper() {
  group();
  // Fluted skirt below the knot.
  patch('paper',115,12,(u,v)=>{
    const a=TAU*u, t=a+.12*v, fold=.5+.32*sin(13*t)+.18*sin(21*t+.6);
    const r=.51+v*(.7+.56*fold),h=waist-v*(1.67+.18*sin(7*a)+.1*cos(15*a));
    let c=blend(rgb(0x8d3452),rgb(0xffb8c2),fold);
    c=mul(c,.48+.58*sqrt(v));
    return [polar(r,a,h),v===1?rgb(0xffdad0):c];
  });
  // Shingled, pleated sheets. The two nearest lapels cross at the waist.
  for(let layer=0;layer<2;layer++) for(let j=0;j<8;j++) {
    const angle=(j+.5+layer*.5)*PI/4;
    const side=sin(angle)>=0?1:-1;
    const isFront=cos(angle)>.7;
    const height=.04-.48*cos(angle)+range(-.22,.23)+.32*layer;
    patch('paper',32,23,(s,t)=>{
      const u=(s*2-1)*side;
      const a=angle+(s*2-1)*.60+side*(.4*(t-1)+.1*sin(t*PI));
      const corner=1-abs(u-.47);
      const y=height+(isFront?.86:.93)*corner+.11*u-.36;
      const phase=3.25*u+.86*t+j*.64;
      const pleat=.14*cos(phase)+.064*sin(7*u+3*t)+.057*cos(11*u-2*t);
      const edge=.35*pow(abs(u),5)+.15*corner;
      const r=.52+(.13*sin(PI*t))+(3.18-.21*layer+pleat+edge)*t**1.29;
      const h=mix(waist,y,t);
      const luminosity=.46+.24*sin(phase)+.1*sin(7*u+3*t)+.07*sin(11*u-2*t)+.1*u;
      let c=blend(rgb(layer?0xb04766:0xa8375c),rgb(layer?0xffebda:0xffbcc9),luminosity);
      c=mul(c,(.54+.32*t)*(.82+.13*cos(a+.6)));
      if(s===0 || s===1 || t===1) c=rgb(0xffdec5);
      else if(t>.96) c=rgb(0xffacb7);
      return [polar(r,a,h),c];
    });
  }
}
function bow() {
  group();
  const silk=(s,t,shine)=>{
    let c=blend(rgb(0x950029),rgb(0xff6386),.48+.35*sin(PI*s)+.2*cos(9*t));
    c=blend(c,rgb(0xffc1bc),shine*1.10+.16*cos(12*s));
    return s===0||s===1?rgb(0xffcaa5):c;
  };
  patch('love',52,10,(s,t)=>[polar(.68+.05*sin(t*PI),TAU*s,waist+.35*(t-.5)+.07*sin(s*12.56)),
    silk(t,s,.17+.2*sin(13*s))]);
  for(const side of [-1,1]){
    // Fold the satin back on itself to form a hollow loop.
    patch('love',14,48,(s,t)=>{
      const u=2*s-1, a=t*TAU, w=(1-cos(a))*.5;
      const x=side*(.08+1.54*w+.14*u*sin(a));
      const y=waist+.58*w+.31*sin(a)+(.16+.23*w)*u+.095*side*w;
      const z=.9+.39*sin(a)-.4*w+.12*u*u-.06*u*cos(2*a);
      return [[x,y,z],mul(silk(s,t,.15+.62*pow(max(0,cos(2*a-3.6)),4)),.77+.23*sin(a))];
    });
    patch('love',14,36,(s,t)=>{
      const u=s*2-1;
      const x=side*(.04+.76*t+.21*sin(5*t)+(.16+.15*t)*u);
      const y=waist-(side>0?1.83:1.42)*t+.24*abs(u)*t**8+.09*u*sin(t*8);
      const z=.79+.83*t+.11*sin(9*t)+.11*u*cos(7*t);
      return [[x,y,z],silk(s,t,.24+.46*cos(11*t))];
    });
  }
  bead([0,waist+.02,1.08],.285,'love',rgb(0xff627f),[.22,1,0],1.07);
}

// Blue morpho. Both pairs of wings rotate about the thorax, independently
// of the flight path. The dark borders and radial veins are also lettering.
function morpho() {
  for(const side of [-1,1]){
    group(origin,0,0,side);
    for(let top=0;top<2;top++){
      patch(top?'morpho':'fly',23,17,(s,v)=>{
        const a=top?mix(-.14,1.26,s):mix(-1.37,.04,s);
        const r=(top?.83:.62)*(.45+.55*pow(sin(PI*s),.55))*(1+.035*sin(s*24));
        const x=side*(.028+v*r*cos(a)),y=v*r*sin(a)+(top?.08:-.04);
        let c=blend(rgb(0x2751ea),rgb(0x54faff),.52+.46*sin(PI*(s+v*.55)));
        if(v>.84 || s===1 || s===0) c=rgb(0x102468);
        if(v>.91 && floor(s*23)%4===1) c=rgb(0xbbfaff);
        if(floor(s*23)%5===0 && v<.86) c=mul(c,.44);
        return [[x,y,.09*sin(PI*v)+.09*top],mul(c,1.24)];
      });
    }
  }
  group(origin,0,0,2);
  bead(origin,.061,'fly',rgb(0x5cc7eb),up,4.8);
  for(const side of [-1,1]) tube([0,.2,0],[side*.17,.47,0],.018,.008,'fly',rgb(0xb4f5ff));
}

// Flight coordinates are in bouquet space, so the feet stay on the petal
// through camera turns. Hold at each perch before tracing another arc.
function flight(time) {
  const route=[heads[5],[3.39,3.72,2.2],[1.76,3.55,3.09],[-2.6,3.74,3.26],
    heads[1],[-4.4,3.4,1.96],[-3.28,4.38,-1.7],[1.6,4.57,-2.53],
    [4.35,2.03,-1.3],[3.64,1.96,2.98]];
  let t=(time+.05)%25, i=0;
  const spans=[3.6,1.7,2.2,2.7,3.8,2.4,1.8,2.2,2.1,2.5];
  while(t>spans[i]) t-=spans[i++];
  const v=t/spans[i],perch=i===0||i===4;
  const q=perch?smooth((v-.67)/.33):smooth(v);
  const p=blend(route[i],route[(i+1)%route.length],q);
  p[1]+=.25+.20*sin(q*PI)+.063*sin(4*time);
  p[0]+=.12*sin(3*time)*sin(PI*q);
  const flap=perch&&v<.67?.36+.27*sin(4*time):.58+.50*sin(17*time);
  return {p,angle:-.29+.23*sin(time*1.8),flap};
}

let width,height,scale,cols,rows,nx,ny,dx,dy,gx,gy;
let depth,red,green,blue,material,frame,pixels,atlas;
const camera={yaw:0,pitch:0,vx:0,vy:0,zoom:1,target:1,x:0,y:0,tx:0,ty:0};
const distance=23;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastInput=0,paused=false,age=0,clock=0,resetting=false;
const sprites=[], pointers=new Map();
const letterSet=[...new Set(words.join(''))];
const dictionary=words.map(w=>Array.from(w,l=>letterSet.indexOf(l)));

// Cache high resolution glyph coverage. Tight leading and a common baseline
// preserve the ascenders and descenders even at a small viewing scale.
function typeset(cw,ch) {
  const glyph=document.createElement('canvas');
  glyph.width=cw*3; glyph.height=ch*3;
  const g=glyph.getContext('2d',{willReadFrequently:true});
  g.font='bold '+(ch*3.28)+'px Consolas, "Liberation Mono", monospace';
  g.fillStyle='#fff';
  g.textAlign='center';
  return letterSet.map(l=>{
    g.clearRect(0,0,cw*3,ch*3);
    g.fillText(l,cw*1.5,ch*2.36,cw*2.93);
    const data=g.getImageData(0,0,cw*3,ch*3).data;
    const mask=new Uint8Array(cw*ch);
    for(let i=0;i<mask.length;i++){
      const start=(floor(i/cw)*cw*9+(i%cw)*3)*4;
      let a=0;
      for(let y=0;y<3;y++) for(let x=0;x<3;x++) a+=data[start+(y*cw*3+x)*4+3];
      mask[i]=min(255,Math.round(255*pow(a/2295,.62)));
    }
    // Convolve the glyph itself to give the fine strokes a luminous halo.
    // This runs only when the glyph raster size changes.
    const halo=new Uint8Array(mask.length);
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
      let sum=0;
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)
        sum+=mask[((y+j+ch)%ch)*cw+(x+i+cw)%cw];
      halo[y*cw+x]=min(255,mask[y*cw+x]*1.07+sum*.057);
    }
    return {mask,halo};
  });
}
function resize() {
  width=canvas.clientWidth; height=canvas.clientHeight;
  scale=min(width/10.85,height/11.65);
  const ratio=min(devicePixelRatio||1,2,1950/max(width,height));
  canvas.width=Math.round(width*ratio); canvas.height=Math.round(height*ratio);
  rows=0;
}
function lattice(){
  // Keep the sampling grid fixed to the object scale as the camera zooms.
  const h=max(4.6/min(1.53,devicePixelRatio),scale*.071)*camera.zoom;
  const w=h*.655;
  dx=w;dy=h;
  const c=ceil(min(width/w,scale*12*camera.zoom/w)*.5)*2+4;
  const r=ceil(min(height/h,scale*12*camera.zoom/h)*.5)*2+4;
  if(c===cols&&r===rows) return;
  cols=c;rows=r; nx=c*2;ny=r*2;
  const n=nx*ny;
  if(!depth||depth.length<n){
    const capacity=ceil(n*1.12);
    [depth,red,green,blue]=Array.from({length:4},()=>new Float32Array(capacity));
    material=new Uint8Array(capacity);
  }
  const gh=max(9,Math.round(h*canvas.height/height));
  const gw=max(6,Math.round(w*canvas.width/width));
  if(gh!==gy||gw!==gx){
    gy=gh;gx=gw;
    atlas=typeset(gx,gy);
  }
  frame=ctx.createImageData(c*gx,r*gy);
  pixels=new Uint32Array(frame.data.buffer);
}

// Scan-convert the projected mesh into a 2x2 multisampled depth buffer.
// Perspective division is done per vertex. Interpolate reciprocal depth.
function raster(p,f) {
  for(let k=0;k<f.length;k+=3){
    const a=f[k]*7,b=f[k+1]*7,c=f[k+2]*7;
    const x=p[a],y=p[a+1],x1=p[b],y1=p[b+1],x2=p[c],y2=p[c+1];
    const x0=max(0,ceil(min(x,x1,x2))),x3=min(nx-1,floor(max(x,x1,x2)));
    if(x0>x3)continue;
    const y0=max(0,ceil(min(y,y1,y2))),y3=min(ny-1,floor(max(y,y1,y2)));
    if(y0>y3)continue;
    const ax=x1-x,ay=y1-y,bx=x2-x,by=y2-y,det=ax*by-ay*bx;
    if(abs(det)<.00001)continue;
    const du=by/det,dv=-ay/det;
    for(let j=y0;j<=y3;j++){
      let u=(x0-x)*du-(j-y)*bx/det, v=(x0-x)*dv+(j-y)*ax/det;
      for(let i=x0;i<=x3;i++,u+=du,v+=dv){
        if(u<0||v<0||u+v>1) continue;
        const q=j*nx+i,w=1-u-v;
        const d=w*p[a+2]+u*p[b+2]+v*p[c+2];
        if(d<depth[q]) continue;
        depth[q]=d;
        red[q]=w*p[a+3]+u*p[b+3]+v*p[c+3];
        green[q]=w*p[a+4]+u*p[b+4]+v*p[c+4];
        blue[q]=w*p[a+5]+u*p[b+5]+v*p[c+5];
        material[q]=p[a+6];
      }
    }
  }
}
function project() {
  depth.fill(0,0,nx*ny);
  const {yaw,pitch,zoom,x:panX,y:panY}=camera;
  const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
  const sx=scale*zoom*2/dx, syy=scale*zoom*2/dy, ox=cols-.5+panX*sx, oy=rows-.5+panY*syy;
  const butterfly=flight(clock);
  for(const g of groups) {
    const {points:v,projected:p,indices,wing,motion,phase}=g;
    const t=motion?smooth((age-1.34-g.delay)*.52):1;
    const sway=motion*sin(1.29*clock+phase), bend=motion*.57*cos(1.69*clock+phase);
    const flap=wing===2?0:butterfly.flap*wing;
    const cf=cos(flap),sf=sin(flap),ca=cos(butterfly.angle),sa=sin(butterfly.angle);
    for(let j=0,i=0;j<v.length;j+=10,i+=7){
      let x=v[j],y=v[j+1],z=v[j+2];
      if(wing){
        const a=x*cf-z*sf;
        z=butterfly.p[2]+x*sf+z*cf;
        x=butterfly.p[0]+ca*a-sa*y;
        y=butterfly.p[1]+sa*a+ca*y;
      } else if(motion){
        x=mix(v[j+3],x,t)+sway*(.67+y-g.center[1]);
        y=mix(v[j+4],y,t)+bend*(x-g.center[0]);
        z=mix(v[j+5],z,t)+bend;
      }
      const xx=cy*x+sy*z,zz=cy*z-sy*x,yy=cp*y-sp*zz,d=distance/(distance-sp*y-cp*zz);
      const light=wing?1.22:clamp(.98+(d-1)*1.12-.023*xx+.016*yy,.58,1.24);
      p[i]=ox+xx*d*sx; p[i+1]=oy-yy*d*syy; p[i+2]=d;
      p[i+3]=v[j+6]*light;p[i+4]=v[j+7]*light;p[i+5]=v[j+8]*light;
      p[i+6]=v[j+9];
    }
    raster(p,indices);
  }
}

const ink=document.createElement('canvas'),pen=ink.getContext('2d');
function hash(n) {
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
function lettering() {
  const iw=cols*gx,ih=rows*gy;
  if(ink.width!==iw||ink.height!==ih){ ink.width=iw;ink.height=ih; }
  pixels.fill(0xff000000);
  const intro=age<3.2;
  const glow=(1-smooth((camera.zoom-1)/2.6))*(intro?smooth((age-1.3)/1.8):1);
  for(let j=0;j<rows;j++) {
    const offset=floor(hash(j-rows/2+198)*100);
    for(let i=0;i<cols;i++){
      const start=2*(j*nx+i);
      let n=0,r=0,g=0,b=0,id=0,nearest=0;
      for(let k=0;k<4;k++){
        const q=start+(k&1)+(k>>1)*nx;
        if(!depth[q])continue;
        if(depth[q]>nearest){id=material[q];nearest=depth[q];}
        r+=red[q];g+=green[q];b+=blue[q];n++;
      }
      if(!n) continue;
      const word=dictionary[id], {mask,halo}=atlas[word[(i-cols/2+10000+offset)%word.length]];
      let x=i*gx,y=j*gy;
      let brightness=(n===4?.25:n===3?.304:n===2?.40:.57);
      if(intro){
        const h=hash(start+17),a=hash(start+511);
        const progress=smooth((age-.91*h-.57*(1-j/rows))/1.56);
        if(progress<1){
          const drift=(1-progress)*(reduced?.21:1);
          if(h<.78*drift) continue;
          x+=Math.round(drift*((a-.5)*iw*1.32+iw*.1*sin(h*TAU+age)));
          y+=Math.round(drift*((hash(start+2)-.5)*ih*1.23+ih*.09*cos(a*TAU+age)));
          if(x<0||y<0||x+gx>iw||y+gy>ih)continue;
          brightness*=.55+.45*progress;
        }
      }
      // Keep bright rims luminous without losing the hue of the petals.
      r=min(255,r*brightness*1.07);g=min(255,g*brightness*1.07);b=min(255,b*brightness*1.07);
      for(let l=0,index=y*iw+x;l<gy;l++,index+=iw) for(let k=0;k<gx;k++) {
        const idx=l*gx+k,alpha=mix(mask[idx],halo[idx],glow);
        if(alpha) pixels[index+k]=0xff000000|((b*alpha>>8)<<16)|((g*alpha>>8)<<8)|(r*alpha>>8);
      }
    }
  }
  pen.putImageData(frame,0,0);
  const left=(width-cols*dx)/2,top=(height-rows*dy)/2;
  ctx.drawImage(ink,left,top,cols*dx,rows*dy);
}

const motes=Array.from({length:140},()=>[rand(),rand(),range(.33,1),range(0,TAU)]);
function sparkle(){
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  for(const [a,b,s,phase] of motes){
    const y=((b+2-clock*.012*s)%1+1)%1;
    const x=a*width+sin(clock*.41+phase)*18;
    const k=pow(.5+.5*sin(1.29*clock+phase),2);
    ctx.globalAlpha=(.29+.71*k)*s*sin(y*PI);
    ctx.fillStyle=a<.42?'#ff95b0':'#ffe2b9';
    ctx.font=(s*min(17,max(11,scale*.19)))+'px monospace';
    if(s>.86){ctx.shadowBlur=6;ctx.shadowColor=ctx.fillStyle;}
    ctx.fillText(s>.95?'+':s>.78?'*':'.',x,y*height);
    ctx.shadowBlur=0;
  }
  ctx.globalAlpha=1;
}
function burst(x,y){
  for(let i=0;i<21;i++){
    sprites.push({x,y,vx:range(-1.7,1.7),vy:range(.6,2.7),life:range(1.3,2.6),t:0,
      size:range(11,21),color:['#ff3f73','#ffb7ce','#fff2dc'][i%3]});
  }
}
function hearts(dt) {
  for(let i=sprites.length-1;i>=0;i--){
    const heart=sprites[i],{x,y,vx,vy,life,size,color}=heart;
    const t=heart.t+=dt;
    if(t>life){sprites.splice(i,1);continue;}
    ctx.globalAlpha=smooth(4*(1-t/life));
    ctx.fillStyle=ctx.shadowColor=color;
    ctx.shadowBlur=7;
    ctx.font='bold '+size+'px monospace';
    ctx.fillText('<3',x+scale*(vx*(1-Math.exp(-2*t))+.15*sin(5*t+i)),y-scale*vy*t);
  }
  ctx.globalAlpha=1;ctx.shadowBlur=0;
}
function input(){
  lastInput=performance.now();
  resetting=false;
  camera.vx=camera.vy=0;
}
function reset(){
  input();resetting=true;
  camera.target=1;camera.tx=camera.ty=0;
  camera.yaw=Math.atan2(sin(camera.yaw),cos(camera.yaw));
  camera.pitch=Math.atan2(sin(camera.pitch),cos(camera.pitch));
}
function zoomAt(factor,x,y){
  input();
  const c=camera,z=clamp(c.target*factor,.62,8);
  c.tx+=(x-width/2)/scale*(1/z-1/c.target);
  c.ty+=(y-height/2)/scale*(1/z-1/c.target);
  c.target=z;
  const bound=5.25*max(0,1-1/z);
  c.tx=clamp(c.tx,-bound,bound);c.ty=clamp(c.ty,-bound,bound);
}
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  zoomAt(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1)*.0015,-.55,.55)),e.clientX,e.clientY);
},{passive:false});
let lastTap=0,lastX=0,lastY=0;
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  input();
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,time:e.timeStamp,travel:0});
  if(pointers.size>1) for(const p of pointers.values()) p.travel=100;
});
canvas.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId);
  if(!p) return;
  const x=e.clientX,y=e.clientY,mx=x-p.x,my=y-p.y;
  p.travel+=Math.hypot(mx,my);
  lastInput=performance.now();
  if(pointers.size===2){
    const other=[...pointers.values()].find(q=>q!==p);
    const len=Math.hypot(other.x-p.x,other.y-p.y);
    if(len>4) zoomAt(Math.hypot(other.x-x,other.y-y)/len,(other.x+x)/2,(other.y+y)/2);
  }else if(pointers.size===1){
    const speed=3.9/min(width,height)/sqrt(camera.zoom),dt=max(12,e.timeStamp-p.time)*.001;
    camera.yaw+=mx*speed;
    camera.pitch+=my*speed;
    camera.vx=clamp(mx*speed/dt,-5,5);
    camera.vy=clamp(my*speed/dt,-5,5);
  }
  p.x=x;p.y=y;p.time=e.timeStamp;
});
function release(e){
  const p=pointers.get(e.pointerId);
  if(!p)return;
  pointers.delete(e.pointerId);
  if(e.timeStamp-p.time>90)camera.vx=camera.vy=0;
  if(e.type!=='pointerup'||p.travel>6||!depth)return;
  if(e.pointerType!=='mouse' && e.timeStamp-lastTap<335 && Math.hypot(lastX-p.x,lastY-p.y)<36){
    reset();lastTap=0;return;
  }
  lastTap=e.timeStamp;lastX=p.x;lastY=p.y;
  const i=floor(cols+(p.x-width/2)*2/dx),j=floor(rows+(p.y-height/2)*2/dy);
  if(i>=0&&i<nx&&j>=0&&j<ny&&depth[i+j*nx])burst(p.x,p.y);
}
for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,release);
canvas.addEventListener('dblclick',reset);
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  switch(e.key){
    case 'Home':case '0':reset();break;
    case 'ArrowRight':case 'ArrowLeft':input();camera.yaw+=e.key==='ArrowRight'?.18:-.18;break;
    case 'ArrowDown':case 'ArrowUp':input();camera.pitch+=e.key==='ArrowDown'?.18:-.18;break;
    case '=':case '+':case '-':zoomAt(e.key==='-'?.8:1.25,width/2,height/2);break;
    case ' ':paused=!paused;break;
    default:return;
  }
  e.preventDefault();
});
function update(dt,now) {
  const c=camera,ease=1-Math.exp(-11*dt);
  c.zoom=mix(c.zoom,c.target,ease);c.x=mix(c.x,c.tx,ease);c.y=mix(c.y,c.ty,ease);
  if(abs(c.zoom-c.target)<.0005)c.zoom=c.target;
  if(resetting){
    c.yaw*=1-ease;c.pitch*=1-ease;
    if(abs(c.yaw)+abs(c.pitch)<.0006){c.yaw=c.pitch=0;resetting=false;}
  }else if(!pointers.size){
    c.yaw+=c.vx*dt;c.pitch+=c.vy*dt;
    c.vx*=Math.exp(-4.6*dt);c.vy*=Math.exp(-4.6*dt);
    if(!paused&&age>5&&c.target<=1.12&&now-lastInput>4300)c.yaw+=(reduced?.028:.062)*dt;
  }
  if(!paused){
    age+=dt;
    clock+=dt;
  }
}
let previous=0;
function render(now) {
  const dt=previous?min(.1,(now-previous)*.001):0;
  previous=now;
  update(dt,now);
  if(width>0&&height>0){
    lattice();project();
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
    lettering();sparkle();hearts(dt);
  }
  requestAnimationFrame(render);
}
arrange();paper();bow();morpho();
for(const g of groups){
  g.points=new Float32Array(g.points);
  g.projected=new Float32Array(g.points.length/10*7);
  g.indices=new Uint32Array(g.indices);
}
window.addEventListener('resize',resize);
resize();
requestAnimationFrame(render);
})();
