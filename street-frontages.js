import * as THREE from 'three';

const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const timber=0x52554c, dark=0x354144, worn=0x737566, stone=0x80837b;

export function dressedThreshold(batch,x,z) {
  const widths=[-.63,-.43,-.24,.03,.24,.46,.63];
  const erosion=[0,.008,.023,.039,.027,.009,0];
  const p=(i,front,base)=>{
    const wear=erosion[i];
    const height=base ? .003 : (front ? .159-wear : .165);
    return v(x+widths[i],height,z+(front ? .46-wear*1.5 : .028));
  };
  for(let i=0;i<widths.length-1;i++){
    batch.quad(p(i,false,false),p(i,true,false),p(i+1,true,false),p(i+1,false,false),stone);
    batch.quad(p(i,true,false),p(i,true,true),p(i+1,true,true),p(i+1,true,false),0x626a64);
  }
  for(const i of [0,widths.length-1])batch.quad(p(i,false,false),p(i,false,true),p(i,true,true),p(i,true,false),stone);
}

function tiedReam(batch,x,y,z,w,h,d) {
  // The boards below each bundle stay straight. Twine indents the folded sheets
  // across the short axis, so it meets the same depression on top and at the lip.
  batch.box(x,y+.017,z,w+.065,.034,d+.047,0x625345);
  const bottom=y+.035, bands=[-.27,.24];
  const sections=[-.50,-.33,-.285,-.27,-.255,-.20,.16,.225,.24,.255,.32,.50];
  const fold=t=>Math.max(...bands.map(b=>Math.max(0,1-Math.abs(t-b)*16)))*.022;
  const level=t=>bottom+h-fold(t)-.009*Math.pow(Math.abs(t)*2,2);
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    batch.quad(v(x+a*w,level(a),z-d/2),v(x+a*w,level(a),z+d/2),v(x+b*w,level(b),z+d/2),v(x+b*w,level(b),z-d/2),0xab9c80);
  }
  for(let i=0;i<6;i++){
    const f=(i+.5)/6, shift=(i%3-1)*.006;
    const front=z+d/2+shift;
    batch.quad(v(x-w/2,bottom+(f-.077)*(h-.012),front),v(x+w/2,bottom+(f-.077)*(h-.012),front),
      v(x+w/2,bottom+(f+.078)*(h-.012),front),v(x-w/2,bottom+(f+.078)*(h-.012),front),i%2?0x998e79:0xb0a287);
  }
  for(const side of [-1,1])batch.box(x+side*(w/2-.007),bottom+(h-.013)/2,z,.014,h-.013,d,0xa3967c);
  for(const b of bands){
    const bx=x+b*w,top=level(b)+.003;
    batch.beam(v(bx,top,z-d/2),v(bx,top,z+d/2+.009),.0075,0x625440);
    batch.beam(v(bx,top,z+d/2+.009),v(bx,bottom,z+d/2+.009),.0075,0x625440);
  }
}

function standingPress(batch,x,y,z) {
  const post=.23, top=y+.60;
  batch.box(x,y+.033,z,.61,.066,.40,0x554b40);
  tiedReam(batch,x,y+.069,z,.41,.091,.26);
  batch.box(x,y+.229,z,.50,.071,.33,0x857159);
  for(const side of [-1,1]){
    batch.box(x+side*post,y+.32,z,.069,.57,.12,0x615844);
    batch.box(x+side*post,top+.039,z,.044,.040,.071,0x99917b);
  }
  batch.box(x,top-.018,z,.57,.087,.17,0x72664f);
  batch.beam(v(x,y+.26,z),v(x,top+.143,z),.032,0x454b49);
  for(let i=0;i<4;i++)batch.beam(v(x,y+.31+i*.047,z),v(x,y+.325+i*.047,z),.040,0x77796b);
  batch.beam(v(x-.158,top+.105,z-.050),v(x+.158,top+.105,z+.05),.020,0x857b64);
}

export function binderyShop(trim,lit,w,f) {
  const bay=w*.31, workshop=-w*.28;
  trim.beam(v(bay-.61,2.14,f+.25),v(bay+.61,2.14,f+.25),.102,0x8c8065);
  for(const dx of [-.44,.43])trim.beam(v(bay+dx-.020,2.14,f+.25),v(bay+dx+.020,2.14,f+.25),.109,dark);
  trim.box(bay,.87,f+.30,1.40,.085,.56,0x675e4d);
  for(const s of [-.47,.47])trim.beam(v(bay+s,.51,f+.10),v(bay+s,.83,f+.51),.032,timber);
  tiedReam(trim,bay-.31,.914,f+.35,.56,.115,.35);
  tiedReam(trim,bay-.30,1.064,f+.33,.50,.085,.30);
  standingPress(trim,bay+.34,.914,f+.31);
  // Toned paper screens give the roadster a quiet silhouette and the water
  // an actual shape to reflect. The surrounding sash intercepts the glow.
  trim.box(workshop,1.25,f+.13,1.43,.99,.14,dark);
  const shades=[0xa88b69,0xbf9d77,0xb79972,0xc9a47c,0x99836c,0xb79a75];
  for(let ix=0;ix<3;ix++)for(let iy=0;iy<2;iy++){
    lit.box(workshop+(ix-1)*.45,1.25+(iy-.5)*.43,f+.213,.41,.395,.019,shades[ix*2+iy]);
  }
  trim.box(workshop,1.25,f+.227,1.36,.029,.030,0x685e4e);
  for(const dx of [-.225,.225])trim.box(workshop+dx,1.25,f+.227,.031,.89,.030,0x625a4c);
  trim.box(workshop,.73,f+.26,1.52,.083,.32,worn);
}

export function paperCounter(trim,x,width,f) {
  const z=f+.14, ledge=z+.35;
  // The open bay has a dark back board, deep jambs, and a hinged board
  // serving as a counter. Its stays meet the projecting front corners.
  trim.box(x,1.28,z,width,1.94,.105,0x293b3c);
  for(const side of [-1,1]){
    const jamb=x+side*(width/2-.035);
    trim.box(jamb,1.28,z+.094,.075,1.94,.25,0x716451);
    trim.beam(v(jamb,.46,z+.105),v(jamb,.847,ledge+.115),.033,0x68614e);
  }
  trim.box(x,.52,z+.077,width-.12,.67,.08,0x454b43);
  for(let i=0;i<3;i++) {
    const middle=x+width*(i-1)*.293;
    trim.box(middle,.53,z+.123,width*.264,.47,.030,i===1?0x5d5849:0x534f42);
  }
  trim.box(x,.89,ledge-.058,width+.095,.10,.58,0x8b7b61);
  trim.box(x,.849,ledge+.216,width+.12,.053,.061,0x655b49);
  tiedReam(trim,x-width*.22,.943,ledge-.016,width*.41,.103,.33);
  tiedReam(trim,x-width*.21,1.081,ledge-.029,width*.35,.073,.30);
  tiedReam(trim,x+width*.23,.943,ledge-.063,width*.34,.133,.31);
  const shelf=1.54;
  trim.box(x,shelf,z+.164,width-.13,.062,.23,0x796c56);
  for(let i=0;i<3;i++){
    const drawerW=(width-.20)/3, cx=x+(i-1)*drawerW;
    trim.box(cx,shelf+.144,z+.128,drawerW-.012,.226,.17,i===1?0x87715a:0x73614f);
    trim.box(cx,shelf+.146,z+.216,.093,.053,.016,0xab9d7d);
  }
  // A parted cloth curtain shades only one end. Its weighted edge sags
  // slightly towards the projecting rail, leaving the counter legible.
  const side=x-width*.48, edge=x-width*.135;
  const curtain=(t,bottom)=>v(THREE.MathUtils.lerp(side,edge,t),bottom?1.57+.10*t:2.22,
    z+.30+.046*Math.cos(t*Math.PI*4)+.05*t);
  for(let i=0;i<8;i++)trim.quad(curtain(i/8,false),curtain(i/8,true),
    curtain((i+1)/8,true),curtain((i+1)/8,false),i%4<2?0x637974:0x566861);
  trim.box(x,2.235,z+.327,width+.075,.061,.073,0x79715c);
}

export function paperGallery(batch,w,f,h) {
  const width=w-.34, floor=2.86, brow=h-.32;
  batch.box(0,floor-.077,f+.43,width,.15,.87,0x555a50);
  batch.box(0,floor-.14,f+.85,width+.10,.13,.105,dark);
  for(let i=0;i<5;i++){
    const x=width*(i/4-.5);
    batch.box(x,(floor+brow)/2,f+.74,.089,brow-floor,.09,timber);
    batch.beam(v(x,floor-.49,f+.11),v(x,floor-.115,f+.76),.047,timber);
    if(i===4)continue;
    const middle=x+width/8;
    batch.box(middle,floor+.41,f+.744,width/4,.070,.074,worn);
    batch.box(middle,floor+.12,f+.744,width/4,.060,.068,timber);
    for(let j=1;j<=3;j++)batch.box(x+width*j/16,floor+.26,f+.744,.033,.235,.046,timber);
  }
  batch.box(0,brow,f+.72,width+.18,.085,.20,worn);
  const a=-width*.185,b=width*.04;
  // Only one bay has its cane shade drawn. There is air on both sides of it.
  batch.quad(v(a,brow-.03,f+.686),v(b,brow-.03,f+.686),v(b,brow-.59,f+.683),v(a,brow-.55,f+.683),0x857a63);
  batch.beam(v(a-.02,brow-.55,f+.69),v(b+.02,brow-.59,f+.69),.031,0x9a8868);
  for(let i=1;i<5;i++)batch.beam(v(a,brow-.055-i*.091,f+.692),v(b,brow-.055-i*.098,f+.692),.009,0x716c5b);
  for(const x of [a+.115,b-.11])batch.beam(v(x,brow-.02,f+.704),v(x,brow-.56,f+.704),.008,0x555445);
}

export function segmentalLintel(wall,x,y,z,width) {
  const span=width*.56;
  const point=(a,outer,front)=>{
    const radius=outer ? span+.087 : span;
    return v(x+Math.cos(a)*radius,y+Math.sin(a)*(outer?.198:.103),z+(front?.095:.018));
  };
  for(let i=0;i<9;i++){
    const a=Math.PI*(i+.034)/9,b=Math.PI*(i+.97)/9;
    const c=i%3 ? 0x96978b : 0x878d84;
    wall.quad(point(a,false,true),point(b,false,true),point(b,true,true),point(a,true,true),c);
    wall.quad(point(a,true,true),point(b,true,true),point(b,true,false),point(a,true,false),0x7f877e);
  }
}

export function awningHem(trim,w,f) {
  const count=Math.max(4,Math.round(w/.95));
  for(let i=0;i<count;i++){
    const a=w*(i/count-.5),b=w*((i+1)/count-.5),mid=(a+b)/2,z=f+1.083;
    const end=y=>v(y,2.398,z-.005),lip=y=>v(y,2.341,z+.010);
    trim.quad(end(a),lip(a),v(mid,2.309,z+.017),end(mid),0x626d61);
    trim.quad(end(mid),v(mid,2.309,z+.017),lip(b),end(b),0x626d61);
    if(i>0)trim.beam(v(a,2.783,f+.01),v(a,2.476,z-.033),.010,0x768077);
  }
}

export function openBookstall(trim,x,w,f) {
  trim.box(x,1.18,f+.127,w-.09,1.35,.11,dark);
  for(const s of [-1,1]){
    const a=v(x+s*(w/2-.08),0,f+.185),b=v(a.x+s*.19,0,a.z+.26);
    trim.quad(a.clone().setY(.57),b.clone().setY(.57),b.clone().setY(1.86),a.clone().setY(1.86),timber);
    for(const y of [.76,1.62])trim.beam(a.clone().setY(y),b.clone().setY(y),.016,0x738078);
    // The top shutter is propped out over the folded side leaves.
    trim.beam(v(x+s*(w*.5-.12),1.52,f+.19),v(x+s*(w*.5-.12),1.97,f+.62),.024,0x80745d);
  }
  const hinge=z=>v(z,2.11,f+.17), tip=z=>v(z,1.954,f+.66);
  for(let i=0;i<4;i++){
    const a=x+w*(i/4-.5)+.004,b=x+w*((i+1)/4-.5)-.004;
    trim.quad(hinge(a),tip(a),tip(b),hinge(b),i%2?0x6b6252:0x77715c);
  }
  trim.box(x,1.945,f+.66,w+.048,.053,.073,0x655d4c);
  for(const y of [.70,1.15])trim.box(x,y,f+.24,w,.065,.36,timber);
  for(let i=0;i<5;i++){
    const side=i%2 ? 1 : -1;
    const y=i<3?.77+i*.053:1.22+(i-3)*.055;
    trim.box(x+side*w*.17,y,f+.267,.40,.043,.21,i%2?0x827e68:0x526467);
  }
  // Several flat stitched volumes stand face-out on a sloping wooden rest.
  for(let i=0;i<3;i++){
    const cx=x+w*(i*.27-.27), wid=Math.min(.30,w*.24);
    const p=(dx,t,extra=0)=>v(cx+dx,1.245+t*.34,f+.40-t*.16+extra);
    trim.quad(p(-wid/2,0),p(wid/2,0),p(wid/2,1),p(-wid/2,1),[0x5b7170,0x847762,0x647777][i]);
    trim.quad(p(wid*.13,.37,.006),p(wid*.33,.37,.006),p(wid*.33,.86,.006),p(wid*.13,.86,.006),0xb1a68c);
  }
  trim.box(x,1.232,f+.394,w-.10,.043,.055,0x8d7e66);
}

// A small rain hood and hinged casement give the upstairs street elevation
// depth when the visitor rounds the corner.
export function upperCasement(trim,x,y,z,w,h,side) {
  const axis=x+side*w/2;
  const pane=(fraction,up,offset=0)=>v(axis-side*w*.37*fraction,y+up,z+.24*fraction+offset);
  trim.quad(pane(0,-h/2),pane(1,-h/2),pane(1,h/2),pane(0,h/2),0x566968);
  for(const s of [-1,1])trim.beam(pane(0,s*h/2,.007),pane(1,s*h/2,.007),.022,timber);
  trim.beam(pane(1,-h/2,.007),pane(1,h/2,.007),.022,worn);
  trim.beam(pane(0,0,.008),pane(1,0,.008),.012,timber);
}

export function roofJoinery(roof,trim,lot,width,depth,rise) {
  const {w,h}=lot;
  if(lot.far){
    if(lot.shutters){
      // One modest masonry flue breaks the skyline well behind the paper shop.
      const x=-w*.27;
      trim.box(x,h+rise+.09,-.44,.29,.78,.32,0x696d69);
      roof.box(x,h+rise+.48,-.44,.37,.088,.39,0x576262);
    }
    return;
  }
  // A hollow, scalloped edge is visible underneath the solid roof slope.
  const count=Math.round(width*2/.292),pitch=width*2/count;
  const ogee=(x,z,t)=>v(x+Math.cos(t)*pitch*.38,h-.061+Math.sin(t)*.050,z);
  for(let j=0;j<count;j++){
    const x=-width+(j+.5)*pitch;
    for(let i=0;i<4;i++){
      const a=Math.PI*i/4,b=Math.PI*(i+1)/4;
      roof.quad(ogee(x,depth+.052,a),ogee(x,depth-.19,a).add(v(0,.053,0)),ogee(x,depth-.19,b).add(v(0,.053,0)),ogee(x,depth+.052,b),j%5?0x626e6b:0x737975);
    }
  }
  if(lot.shutters){
    const x=w*.5+.014;
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const z=side*depth*(i+.5)/3, crown=h+rise*(1-i/3)+.18;
      trim.box(x,crown-.23,z,.15,.45,depth/3+.022,0x747973);
      roof.box(x,crown+.024,z,.21,.070,depth/3+.050,0x656b67);
    }
  }
}
