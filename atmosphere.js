import * as THREE from 'three';

function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};}
function texture(draw,w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'),w,h);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;}

// The first gap in the cloud deck opens above the same quay in both views.
function openingSky(c,w,waterline) {
  const sky=c.createLinearGradient(0,0,0,waterline);
  sky.addColorStop(0,'#122039');
  sky.addColorStop(.57,'#344a62');
  sky.addColorStop(.83,'#53697a');
  sky.addColorStop(1,'#727c80');
  c.fillStyle=sky;
  c.fillRect(0,0,w,waterline+1);

  // Soft strips of residual cloud break up towards the right of the harbor.
  // Work in a stretched coordinate system to keep each wisp long and low.
  const r=random(1275);
  c.save();
  c.scale(w,waterline*.33);
  for(const bank of [.45,.65]){
    for(let i=0;i<12;i++){
      const x=i*.097-.03+r()*.04;
      const y=(bank-.10*x+.024*Math.sin(x*7)+r()*.04)/.33;
      const radius=.095+r()*.16;
      const mist=c.createRadialGradient(x,y,0,x,y,radius);
      mist.addColorStop(0,'#2032474b');
      mist.addColorStop(.52,'#23384b28');
      mist.addColorStop(1,'#283d5000');
      c.fillStyle=mist;c.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
  }
  c.restore();
}

function reflectedLantern(c,x,y,length,width) {
  const reflection=c.createLinearGradient(0,y,0,y+length);
  reflection.addColorStop(0,'#c9ac7e88');
  reflection.addColorStop(.36,'#b697674a');
  reflection.addColorStop(1,'#ad956300');
  c.fillStyle=reflection;
  c.beginPath();c.moveTo(x-width/2,y);
  c.bezierCurveTo(x-width*.74,y+length*.27,x+width*.16,y+length*.65,x-width*.24,y+length);
  c.lineTo(x+width*.23,y+length);
  c.bezierCurveTo(x+width*.46,y+length*.63,x-width*.08,y+length*.38,x+width/2,y);
  c.closePath();
  c.save();c.clip();
  // Small gaps survive between otherwise long bands of reflected light.
  for(let i=0;i<8;i++){
    const top=y+length*(i/8)**1.5;
    const bottom=y+length*((i+1)/8)**1.5;
    c.fillRect(x-width,top,width*2,bottom-top-(.38+i*.12));
  }
  c.restore();
}

// Painted with native canvas for the 3D scene; no remote images or historical weather claim.
export function createHarborBackdrop(weather='rain'){return texture((c,w,h)=>{
 const clearing=weather==='clearing';
 const r=random(931),horizon=h*.47;
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#0d1d27');sky.addColorStop(.42,'#304550');sky.addColorStop(.58,'#243a43');sky.addColorStop(1,'#0e1c24');c.fillStyle=sky;c.fillRect(0,0,w,h);
 if(clearing){
   openingSky(c,w,horizon);
   const water=c.createLinearGradient(0,horizon,0,h);
   water.addColorStop(0,'#414f59');water.addColorStop(.25,'#2b414e');water.addColorStop(1,'#101d2b');
   c.fillStyle=water;c.fillRect(0,horizon,w,h-horizon);
 }
 c.save();c.filter=clearing?'blur(.7px)':'blur(4px)';
 for(let i=0;i<25;i++){
   const x=i*w/23-40,bw=40+r()*85,bh=25+r()*75;
   c.fillStyle=i%3?'#1a2b32':'#203039';c.fillRect(x,horizon-bh,bw,bh+12);c.beginPath();c.moveTo(x-3,horizon-bh);c.lineTo(x+bw*.5,horizon-bh-14);c.lineTo(x+bw+3,horizon-bh);c.fill();
   for(let j=0;j<3;j++)if(r()>.4){
     c.fillStyle=clearing?'#b3a07892':'#b0966645';
     c.fillRect(x+10+j*20,horizon-bh+17,3,5);
   }
 }
 if(clearing) {
   const edge=c.createLinearGradient(0,horizon+4,0,horizon+27);
   edge.addColorStop(0,'#24353e');edge.addColorStop(.32,'#263740');edge.addColorStop(.36,'#132a3380');edge.addColorStop(1,'#1b313c00');
   c.fillStyle=edge;c.fillRect(0,horizon+4,w,23);
 }
 c.strokeStyle='#162832';c.lineWidth=3;
 for(const a of [.04,.16,.86,.97]){const x=w*a,y=horizon+15;c.beginPath();c.moveTo(x-65,y);c.lineTo(x+75,y);c.lineTo(x+55,y+17);c.lineTo(x-45,y+17);c.closePath();c.fillStyle='#14262f';c.fill();c.beginPath();c.moveTo(x,y);c.lineTo(x,y-140);c.moveTo(x,y-130);c.lineTo(x-80,y-20);c.moveTo(x,y-90);c.lineTo(x+66,y-28);c.stroke();}
 c.restore();
 for(let i=0;i<(clearing?48:180);i++){const x=r()*w,y=horizon+20+r()*h*.37;c.strokeStyle=i%7?'#8daca50a':'#bb9c6316';c.lineWidth=.5+r()*1.3;c.beginPath();c.moveTo(x,y);c.lineTo(x+(clearing?42:7)+r()*65,y);c.stroke();}
 for(const x of [w*.08,w*.19,w*.84,w*.94]){const glow=c.createRadialGradient(x,horizon,0,x,horizon,18);glow.addColorStop(0,'#e5c59035');glow.addColorStop(.2,'#b9a57415');glow.addColorStop(1,'#c6a56700');c.fillStyle=glow;c.fillRect(x-18,horizon-18,36,36);}
 if(clearing) {
   for(const [x,depth] of [[.08,69],[.19,49],[.84,72],[.94,55]]) {
     c.fillStyle='#c4a67a';c.fillRect(w*x-2,horizon-2,4,3);
     reflectedLantern(c,w*x,horizon+13,depth,5);
   }
 } else {
   const fog=c.createLinearGradient(0,horizon-70,0,horizon+140);fog.addColorStop(0,'#5c767100');fog.addColorStop(.4,'#5c767122');fog.addColorStop(1,'#5c767100');c.fillStyle=fog;c.fillRect(0,horizon-70,w,210);
   // A cool break in the harbor haze silhouettes the windward edge of the roof.
   c.save();
   c.translate(w*.20,horizon-94);c.scale(1,.53);
   const haze=c.createRadialGradient(0,0,0,0,0,w*.31);
   haze.addColorStop(0,'#91b4c437');haze.addColorStop(.48,'#7d9ba51c');haze.addColorStop(1,'#7298a900');
   c.fillStyle=haze;c.fillRect(-w*.31,-w*.31,w*.62,w*.62);
   c.restore();
   for(const [u,level,length] of [[.105,-7,68],[.194,2,30],[.891,-2,46]]){
     const x=w*u,y=horizon+level;
     const halo=c.createRadialGradient(x,y,0,x,y,15);
     halo.addColorStop(0,'#f0c17e91');halo.addColorStop(.18,'#dfb58058');halo.addColorStop(1,'#c29d6c00');
     c.fillStyle=halo;c.fillRect(x-15,y-15,30,30);
     c.fillStyle='#dcbc86';c.fillRect(x-1.3,y-1.3,2.6,2.6);
     c.save();c.globalAlpha=.46;reflectedLantern(c,x,horizon+13,length,5);c.restore();
   }
 }
 const vignette=c.createRadialGradient(w*.5,h*.56,w*.1,w*.5,h*.5,w*.65);vignette.addColorStop(0,'#0b192608');vignette.addColorStop(.6,'#09151d22');vignette.addColorStop(1,'#06121bce');c.fillStyle=vignette;c.fillRect(0,0,w,h);
},2048,1400);}

// Separate artwork for the three depths visible through the workshop sash.
function distantQuay(c,w,h,clearing=false) {
  const r=random(329), waterline=h*.66;
  const sky=c.createLinearGradient(0,0,0,waterline);
  sky.addColorStop(0,'#203541'); sky.addColorStop(.62,'#344b58'); sky.addColorStop(1,'#516772');
  c.fillStyle=sky; c.fillRect(0,0,w,waterline+1);
  if(clearing) openingSky(c,w,waterline);

  c.save(); c.filter=clearing?'blur(1px)':'blur(5px)';
  c.beginPath(); c.moveTo(0,waterline);
  for(let x=-12;x<w+36;x+=28) {
    const roof=waterline-26-r()*13;
    c.lineTo(x,roof+4);c.lineTo(x+11,roof);c.lineTo(x+25,roof+2);
  }
  c.lineTo(w,waterline);c.closePath();c.fillStyle='#415762';c.fill();c.restore();

  const water=c.createLinearGradient(0,waterline,0,h);
  water.addColorStop(0,clearing?'#53636c':'#3d5561');water.addColorStop(.35,clearing?'#344d5d':'#304955');water.addColorStop(1,clearing?'#25394b':'#203743');
  c.fillStyle=water;c.fillRect(0,waterline,w,h-waterline);
  c.save();c.filter=clearing?'none':'blur(1.35px)';
  // Interrupted low eaves leave open water between groups of warehouses.
  const warehouses=[
    [-.015,.14,.065],[.111,.084,.081],[.246,.09,.061],[.33,.16,.086],
    [.522,.059,.047],[.69,.12,.071],[.806,.113,.060],[.937,.094,.083]
  ];
  for(const [left,width,height] of warehouses) {
    const x=left*w,bw=width*w,eave=waterline-height*h, ridge=eave-10;
    c.beginPath();c.moveTo(x,waterline);c.lineTo(x,eave);c.lineTo(x+bw*.14,ridge);
    c.lineTo(x+bw*.85,ridge+1);c.lineTo(x+bw,eave+3);c.lineTo(x+bw,waterline);
    c.fillStyle='#293e48';c.fill();c.fillStyle='#344a53';c.fillRect(x+1,eave+2,bw-1,3);
  }
  c.fillStyle='#354954';c.fillRect(w*.432,waterline-h*.117,5,h*.047);
  c.fillStyle='#253c48';c.fillRect(0,waterline-6,w,8);
  c.fillStyle='#48616a';c.fillRect(0,waterline+2,w,1.3);
  c.restore();

  for(let i=0;i<(clearing?40:220);i++) {
    const depth=r()**1.4,x=r()*w,y=waterline+3+depth*(h-waterline);
    c.strokeStyle=i%3?'#718a9321':'#102b3729';c.lineWidth=.6+depth;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+(clearing?24:4)+r()*(6+depth*24),y+.25);c.stroke();
  }
  const lights=[
    {x:.322,y:.603,core:'#af9774',radius:3.4},
    {x:.612,y:.535,core:'#d3af7c',radius:6.2},
    {x:.793,y:.607,core:'#b29973',radius:3.1}
  ];
  for(const lamp of lights) {
    const x=lamp.x*w,y=lamp.y*h;
    c.fillStyle='#2a404a';c.fillRect(x-1,y,2,waterline-y);
    const bloom=c.createRadialGradient(x,y,0,x,y,lamp.radius*3.4);
    bloom.addColorStop(0,'#d8ab7352');bloom.addColorStop(.31,'#d2a37024');bloom.addColorStop(1,'#c79b6600');
    c.fillStyle=bloom;c.fillRect(x-20,y-20,40,40);
    c.fillStyle=lamp.core;c.fillRect(x-lamp.radius*.44,y-lamp.radius*.74,lamp.radius*.88,lamp.radius*1.48);
    if(clearing) {
      reflectedLantern(c,x,waterline+3,lamp.radius*13,lamp.radius*1.33);
      continue;
    }
    // Rain breaks each reflection into short uneven slivers below its own lamp.
    for(let j=0;j<13;j++) {
      const depth=j/13,length=(1+r()*3)*(1+depth*3);
      const dx=(r()-.5)*(2+depth*22);
      c.globalAlpha=(1-depth)*(.19+r()*.15);
      c.fillRect(x+dx-length/2,waterline+3+depth*(lamp.radius*9),length,1.2+depth*.5);
    }
    c.globalAlpha=1;
  }
}

function mooredBoat(c,w,h) {
  c.scale(w/1000,h/620);
  function shape(points,color) {
    c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function stay(from,control,to,width) {
    c.lineWidth=width;c.strokeStyle='#213641';c.beginPath();c.moveTo(...from);
    c.quadraticCurveTo(...control,...to);c.stroke();
  }
  // Taper, a slight rake, and a slanting yard keep the mast distinct from the window bars.
  shape([[391,484],[399.5,128],[403.4,128],[399,483]],'#1a2e38');
  shape([[315,259],[503,204],[505,207],[316,264]],'#243842');
  shape([[393,448],[564,290],[566,293],[395,457]],'#1e333e');
  stay([401,143],[354,346],[287,481],2.1);
  stay([401,145],[438,347],[501,480],1.8);
  stay([401,189],[473,279],[565,291],1.4);
  stay([317,262],[367,219],[401,151],1.25);
  stay([403,151],[446,191],[504,205],1.35);
  stay([505,207],[493,350],[486,481],1.3);
  for(const y of [223,230,442]){c.fillStyle='#364a50';c.fillRect(397-(y-223)*.018,y,6.4,1.4);}
  shape([[312,471],[315,454],[376,456],[380,473]],'#223641');
  shape([[310,454],[318,449],[376,451],[380,456]],'#30444c');
  c.beginPath();c.moveTo(200,467);c.quadraticCurveTo(354,491,490,481);
  c.quadraticCurveTo(558,472,583,456);c.quadraticCurveTo(578,475,554,491);
  c.quadraticCurveTo(380,512,233,491);c.closePath();c.fillStyle='#203641';c.fill();
  c.beginPath();c.moveTo(205,468);c.quadraticCurveTo(430,504,578,459);
  c.strokeStyle='#3a4c51';c.lineWidth=2;c.stroke();
}

function lamplightOnSash(c,w,h) {
  // Only the panes closest to the oil lamp pick up amber along their lower edges.
  const lampX=w*.23,lampY=h*.80;
  const bloom=c.createRadialGradient(lampX,lampY,0,lampX,lampY,w*.40);
  bloom.addColorStop(0,'#f0b16638');bloom.addColorStop(.36,'#cc854323');bloom.addColorStop(1,'#a3683100');
  c.fillStyle=bloom;c.fillRect(0,0,w,h);
  c.save();c.lineWidth=1;
  for(let i=0;i<3;i++){
    const x=i*w/4+2;
    const edge=c.createLinearGradient(x,h*.50,x,h);
    edge.addColorStop(0,'#dab07500');edge.addColorStop(.78,'#d6aa7760');edge.addColorStop(1,'#ac783b20');
    c.strokeStyle=edge;c.beginPath();c.moveTo(x,h*.50);c.lineTo(x,h-1);c.stroke();
  }
  c.restore();
}

function wetGlass(c,w,h) {
  lamplightOnSash(c,w,h);
  const r=random(771);
  for(let i=0;i<78;i++) {
    const x=r()*w,y=r()*h,length=3+r()**2*25;
    const tail=c.createLinearGradient(x,y,x,y+length);
    tail.addColorStop(0,'#a3bcc51f');tail.addColorStop(.7,'#a3bcc50d');tail.addColorStop(1,'#a3bcc500');
    c.strokeStyle=tail;c.lineWidth=.65+r()*.65;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+.5,y+length*.48,x-1.25,y+length);c.stroke();
    if(i%4===0) {
      c.strokeStyle='#c5d5d72e';c.lineWidth=.8;c.beginPath();
      c.ellipse(x,y,1.5,2.15,-.09,.16,Math.PI*1.08);c.stroke();
    }
  }
}

function residualBeads(c,w,h) {
  lamplightOnSash(c,w,h);
  const r=random(771), margin=13;
  for(let i=0;i<34;i++) {
    // Water lingers where the sash meets the pane, especially on the lower rebate.
    const inset=margin+r()**2*27;
    const x=i%3===0?inset:i%3===1?w-inset:r()*w;
    const y=i%3===2?h-inset:r()*h;
    const radius=1+r()*1.7;
    c.fillStyle='#1a334145';
    c.beginPath();c.ellipse(x,y,radius,radius*1.44,.05,0,2*Math.PI);c.fill();
    c.strokeStyle='#c4d5da74';c.lineWidth=.75;
    c.beginPath();c.ellipse(x,y,radius,radius*1.44,.05,.16,Math.PI*.88);c.stroke();
  }
}

export function createHarborWindowLayers(paintedView=true) {
  return {
    distance:paintedView ? texture(distantQuay,1280,768) : null,
    rigging:paintedView ? texture(mooredBoat,1024,640) : null,
    glass:texture(wetGlass,768,568)
  };
}

export function createClearingWindowLayers(paintedView=true) {
  return {
    distance:paintedView ? texture((c,w,h)=>distantQuay(c,w,h,true),1280,768) : null,
    glass:texture(residualBeads,768,568)
  };
}

export function addHarborGround(scene){
 const contact=texture((c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,w*.14,w/2,h/2,w*.49);g.addColorStop(0,'#050d14ca');g.addColorStop(.55,'#06131a83');g.addColorStop(1,'#06131a00');c.fillStyle=g;c.fillRect(0,0,w,h);},512,512);
 const underlay=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,toneMapped:false}));underlay.rotation.x=-Math.PI/2;underlay.position.y=-.19;scene.add(underlay);
 const fade=texture((c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,w*.1,w/2,h/2,w*.49);g.addColorStop(0,'#ffffff');g.addColorStop(.55,'#777777');g.addColorStop(1,'#000000');c.fillStyle=g;c.fillRect(0,0,w,h);},256,256);fade.colorSpace=THREE.NoColorSpace;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshStandardMaterial({color:0x192e36,alphaMap:fade,transparent:true,opacity:.2,roughness:1,depthWrite:false}));ground.rotation.x=-Math.PI/2;ground.position.y=-.18;ground.receiveShadow=true;scene.add(ground);
 return {ground,underlay};
}

// A restrained near-contact term under the existing furniture. It represents
// indirect occlusion only; directional shadows remain owned by the lights.
export function addFurnitureContact(parent,stations){
 const map=texture((c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.5);g.addColorStop(0,'#09120ede');g.addColorStop(.4,'#09120e80');g.addColorStop(1,'#09120e00');c.fillStyle=g;c.fillRect(0,0,w,h);},128,128);
 const mat=new THREE.MeshBasicMaterial({map,transparent:true,opacity:.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 for(const s of Object.values(stations)){const shadow=new THREE.Mesh(new THREE.PlaneGeometry(s.w*1.2,s.d*1.4),mat);shadow.rotation.set(-Math.PI/2,0,-s.rotation);shadow.position.set(s.x,.431,s.z);shadow.userData.pickThrough=true;parent.add(shadow);}
}
