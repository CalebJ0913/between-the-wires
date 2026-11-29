import * as THREE from 'three';
import {createColoredBatch} from './orbit-harbor.js?v=bindery-1';
import {makeStreetPaving, makeStreetRain, roadLevel} from './street-weather.js?v=layered-rain-1';
import {awningHem, binderyShop, dressedThreshold, openBookstall, paperCounter, paperGallery, roofJoinery, segmentalLintel, upperCasement} from './street-frontages.js?v=street-market-1';
import {marketRunnels} from './street-market.js?v=street-market-1';
import {makeBinderyBicycle} from './street-bicycle.js';
import {makeBinderyPuddle} from './street-puddle.js?v=paper-rain-1';
import {binderyWetnessUniforms} from './bindery-wetness.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const halfTurn=Math.PI/2;

// Local X follows a shopfront and local +Z faces the street. The two rows
// leave an actual crossing and a narrower lane running behind the exhibit.
const shops=[
  {x:1.33,z:-6.65,yaw:halfTurn,w:5.35,d:4.35,h:3.16,wall:0x8c8173,partyWall:true,awning:true,shop:'裝訂'},
  {x:-12.1,z:3.6,yaw:halfTurn,w:5.4,d:4.2,h:4.66,wall:0x697974,shop:'紙莊',awning:true,light:1},
  {x:-12.2,z:-2.0,yaw:halfTurn,w:5.55,d:4.3,h:4.28,wall:0x626c72,shutters:true,light:0},
  {x:-12.7,z:-7.03,yaw:halfTurn,w:4.12,d:3.7,h:2.97,wall:0x76817b,awning:true},
  {x:3.1,z:-13.1,yaw:0,w:6.2,d:4.6,h:4.48,wall:0x70797c,shutters:true,light:2},
  {x:-2.59,z:-12.8,yaw:0,w:5.0,d:4.1,h:3.10,wall:0x7f817a,shop:'書坊',awning:true,light:0},
  // Low back lots continue each row. Their gap opens onto the cross lane
  // beyond the exhibit, so the sky stays between real rooflines during orbit.
  {x:-1.45,z:-22.8,yaw:0,w:6.0,d:4.4,h:3.28,wall:0x647076,shutters:true,far:true},
  {x:-21.2,z:-7.8,yaw:halfTurn,w:6.7,d:4.2,h:3.12,wall:0x69787a,far:true},
  {x:-7.75,z:-23.1,yaw:0,w:6.1,d:4.2,h:2.78,wall:0x697980,far:true}
];
const walks=[[-12.1,-2.8,6.9,18.6,.15],[-.2,-13.2,13.95,7.1,.15],
  [.08,-2.05,9.96,14.99,.049]];
const lampCount=shops.filter(lot=>lot.light!=null || lot.partyWall).length;

function streetMaterial(kind) {
  return new THREE.ShaderMaterial({
    vertexColors:true,side:THREE.DoubleSide,toneMapped:false,
    uniforms:{mist:{value:new THREE.Color(0x263944)},surface:{value:kind},frontage:{value:new THREE.Vector3()},
      lamps:{value:[]}},
    vertexShader:`
      varying vec3 tint,world,face,local;
      void main(){
        local=position;
        world=(modelMatrix*vec4(position,1.)).xyz;
        face=normalize(mat3(modelMatrix)*normal); tint=color;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 tint,world,face,local;
      uniform vec3 mist,frontage;
      uniform int surface;
      uniform vec3 lamps[${lampCount}];
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.71,113.5)))*43758.5453);}
      float n(vec2 p){vec2 a=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
      void main(){
        vec3 N=normalize(face); if(!gl_FrontFacing) N=-N;
        bool vertical=abs(N.y)<.6;
        vec2 uv=vertical ? vec2(abs(N.x)>.65?world.z:world.x,world.y) : world.xz;
        float damp=1.-smoothstep(.12,1.35,world.y+.38*n(uv*vec2(2.8,.7)));
        float dusk=.34+.29*max(0.,dot(N,normalize(vec3(.34,.85,.48))));
        float reveal=vertical ? .66+.34*smoothstep(1.0,3.8,local.y) : 1.;
        vec3 c=tint*vec3(.72,.84,.92)*dusk*reveal;
        if(surface==1){
          vec2 block=uv/vec2(.40,.17);
          block.x+=.5*mod(floor(block.y),2.);
          vec2 edge=.5-abs(fract(block)-.5);
          float mortar=1.-smoothstep(.02,.08,min(edge.x,edge.y));
          float lod=1.-smoothstep(.24,.90,max(fwidth(block.x),fwidth(block.y)));
          c*=.85+.21*n(uv*1.3)+.13*hash(floor(block))*lod;
          c=mix(c,c*1.14,mortar*lod);
        }else if(surface==2){
          float wash=n(uv*vec2(4.,.63))*.65+n(uv*vec2(15.,1.1))*.35;
          c*=.82+.20*n(uv*1.9)+.12*wash;
          c*=1.-.11*smoothstep(.49,.67,wash)*(1.-smoothstep(.25,2.3,local.y));
          if(vertical && frontage.y>0.){
            float stainHeight=.50+.30*n(uv*vec2(2.8,.32))+.12*wash;
            float salt=1.-smoothstep(.015,.075,abs(local.y-stainHeight));
            c*=mix(.76,1.,smoothstep(stainHeight-.19,stainHeight,local.y));
            c+=tint*.046*salt*wash;
          }
        }else if(surface==3){
          c*=.88+.14*n(uv*vec2(32.,1.9));
        }else if(surface==4){
          float nearGlow=0.;
          for(int i=0;i<${lampCount};i++){
            vec3 ds=(world-lamps[i])*vec3(1.1,1.6,1.1);
            nearGlow=max(nearGlow,exp(-dot(ds,ds)*1.7));
          }
          c=tint*(.34+.17*n(uv*2.)+.19*nearGlow)*(.86+.14*smoothstep(1.8,3.8,local.y));
        }else if(surface==5 && abs(N.y)>.62){
          float tiles=local.x/.29, course=abs(local.z)/.37;
          float aa=1.-smoothstep(.23,.92,max(fwidth(tiles),fwidth(course)));
          float col=floor(tiles+.5);
          float seam=fract(course+.17*hash(vec2(col,1.)));
          float roll=.5+.5*cos(tiles*6.283);
          float lip=(1.-smoothstep(.045,.22,seam))*aa;
          c*=.83+.16*n(local.xz*vec2(3.7,1.9))+.075*hash(vec2(col,floor(course)))*aa;
          c*=1.-.24*lip;
          c+=vec3(.009,.014,.015)*pow(roll,3.)*(.48+.52*seam)*aa;
        }else if(surface==6){
          vec3 eye=normalize(cameraPosition-world);
          float sky=pow(1.-abs(dot(N,eye)),2.)*.25+max(0.,N.y)*.21;
          c=tint*(.43+sky)+vec3(.017,.026,.031)*sky;
        }else if(surface==7){
          // Old panes catch the cool sky at a grazing angle. A shallow ripple
          // distorts its edge while the existing wooden sash stays matte.
          vec3 eye=normalize(cameraPosition-world);
          float wave=n(uv*vec2(3.1,1.5))-.5;
          vec3 paneNormal=normalize(N+vec3(.026*wave,.067*wave,-.026*wave));
          vec3 reflected=reflect(-eye,paneNormal);
          float skyBand=smoothstep(-.27,.13,reflected.y+.048*sin(reflected.x*8.));
          float grazing=pow(1.-abs(dot(eye,paneNormal)),2.);
          c=tint*.19+vec3(.018,.034,.052)*(.14+.86*skyBand)*(.55+grazing);
        }
        if(frontage.y>0. && vertical && (surface==1 || surface==2 || surface==3)){
          // The beam shade deepens towards the head of the wall, then falls off
          // with the actual distance to the outer face of the eave or awning.
          float setback=1.-smoothstep(-.05,.54,local.z-frontage.x);
          float overhang=smoothstep(frontage.y-.91,frontage.y-.07,local.y);
          float insideAwning=frontage.z*smoothstep(.35,2.42,local.y)*(1.-smoothstep(2.62,2.83,local.y));
          c*=1.-setback*max(.44*overhang,.34*insideAwning);
        }
        if(surface!=4) c*=1.-damp*.26;
        if(surface!=4){
          for(int i=0;i<${lampCount};i++){
            vec3 ray=lamps[i]-world;
            float dist=length(ray);
            float diffuse=max(0.,dot(N,ray/max(.02,dist)));
            c+=tint*vec3(1.85,.88,.30)*(.14+.86*diffuse)/(1.+dist*dist*2.1);
          }
        }
        vec3 eye=normalize(cameraPosition-world);
        if(surface==5) c+=vec3(.009,.014,.017)*pow(1.-abs(dot(eye,N)),2.);
        float fog=smoothstep(10.,47.,length(cameraPosition-world));
        float backLane=smoothstep(9.,26.,length(world.xz));
        vec3 nightAir=mix(mist,vec3(.005,.012,.024),backLane);
        gl_FragColor=vec4(mix(c*(1.-.32*backLane),nightAir,.07+.76*fog),1.);
        #include <colorspace_fragment>
      }`
  });
}

function signBoard(word) {
  const canvas=document.createElement('canvas'); canvas.width=128;canvas.height=384;
  const c=canvas.getContext('2d');
  c.fillStyle='#363f3f';c.fillRect(0,0,128,384);
  c.strokeStyle='#7f806c';c.lineWidth=2;c.strokeRect(9,10,110,364);
  c.fillStyle='#a09a7c';c.font='84px SimSun, serif';c.textAlign='center';c.textBaseline='middle';
  [...word].forEach((glyph,i)=>c.fillText(glyph,64,116+140*i));
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(.42,1.18),
    new THREE.MeshBasicMaterial({map:texture,color:0x9ba8ae,toneMapped:false,side:THREE.DoubleSide}));
  sign.name='Hanging trade sign '+word;
  return sign;
}

function buildShop(lot, mats, collectors) {
  const {w,d,h}=lot, f=d/2, ground=roadLevel+(lot.partyWall?.054:.16);
  const shop=new THREE.Group();
  shop.position.set(lot.x,ground,lot.z);shop.rotation.y=lot.yaw;
  shop.name=lot.shop || 'Lane frontage';
  const wall=createColoredBatch(),trim=createColoredBatch(),roof=createColoredBatch(),light=createColoredBatch();
  const panes=h>3.8?createColoredBatch():null;
  const wood=0x48504d, rail=0x535952, recess=0x25383c, stone=0x78807d;
  const width=w/2+.20, depth=f+.36, rise=.70+w*.043;
  const eaveHere=s=>h+rise*Math.pow(1-s,1.28);
  // Continuous roof courses, a tile-thick edge, fired ridge cap and gable returns.
  for(const side of [-1,1]){
    for(const [s,t] of [[0,.52],[.52,1]]){
      roof.quad(V(-width,eaveHere(s),side*depth*s),V(width,eaveHere(s),side*depth*s),
        V(width,eaveHere(t),side*depth*t),V(-width,eaveHere(t),side*depth*t),side>0?0x54656d:0x43535a);
    }
    roof.box(0,h-.045,side*depth,w+.4,.11,.11,0x37484d);
  }
  roof.beam(V(-width-.06,h+rise,0),V(width+.06,h+rise,0),.082,0x637178);
  wall.box(0,h/2,0,w,h,d,lot.wall);
  wall.box(0,.24,.01,w+.045,.48,d+.08,0x59625e);
  for(const side of [-1,1]) {
    const x=side*w/2;
    wall.quad(V(x,h,-f),V(x,h,f),V(x,h+rise,0),V(x,h,-f),lot.wall);
    trim.box(x*.98,h-.09,f+.05,.13,.15,.17,wood);
  }
  const bays=Math.max(3,Math.round(w/1.57)), step=w/bays;
  for(let i=0;i<bays;i++){
    const x=-w/2+step*(i+.5), door=i===1;
    const opening=door?1.06:step-.25;
    trim.box(x,1.18,f+.015,opening,2.04,.045,recess);
    if(door){
      for(const side of [-1,1]){
        trim.box(x+side*.255,1.05,f+.050,.47,1.80,.040,wood);
        trim.box(x+side*.255,1.48,f+.075,.34,.48,.025,0x374440);
        trim.box(x+side*.255,.68,f+.074,.34,.72,.025,0x3b4845);
        if(!lot.far)trim.beam(V(x+side*.089,1.03,f+.11),V(x+side*.089,1.17,f+.11),.014,0x858574);
      }
      if(lot.partyWall)dressedThreshold(trim,x,f);
      else trim.box(x,.085,f+.21,1.19,.16,.44,stone);
    }else if(lot.shop==='紙莊' && i===bays-1){
      paperCounter(trim,x,step-.19,f);
    }else if(lot.shop==='書坊' && i===0){
      openBookstall(trim,x,step-.24,f);
    }else{
      for(let j=0;j<6;j++) trim.box(x+(j-2.5)*opening/6,1.11,f+.063,opening/6-.020,1.78,.055,
        j%3 ? 0x4d514b : 0x545751);
      trim.box(x,1.67,f+.10,opening+.08,.055,.082,rail);
    }
    trim.box(x-step/2+.065,1.29,f+.085,.13,2.54,.17,wood);
    trim.box(x,2.29,f+.05,step-.29,.22,.065,recess);
    for(let j=0;j<4;j++)trim.box(x+(j-1.5)*(step-.32)/4,2.29,f+.093,.032,.23,.055,rail);
    if(h>3.8){
      const y=(h+2.58)/2, winW=step*.61, winH=Math.min(1.27,h-2.97);
      trim.box(x,y,f+.025,winW+.17,winH+.17,.14,0x394747);
      if(i===lot.light){
        for(let pane=0;pane<4;pane++){
          const warm=[0xa99074,0xb59d79,0x9e866d,0xb19b80];
          light.box(x+((pane%2)-.5)*winW*.50,y+(Math.floor(pane/2)-.5)*winH*.50,f+.11,
            winW*.49,winH*.49,.03,warm[(pane+i)%4]);
        }
      }else panes.box(x,y,f+.11,winW,winH,.03,i%2?0x53656a:0x46575b);
      trim.box(x,y,f+.15,.052,winH+.02,.05,wood);
      trim.box(x,y+.10,f+.16,winW,.049,.06,wood);
      trim.box(x,y-winH*.5-.1,f+.115,winW+.26,.11,.26,stone);
      if(lot.shutters && !lot.far)segmentalLintel(wall,x,y+winH*.5+.05,f+.04,winW);
      if(lot.shutters && !lot.far && i%2===1)upperCasement(trim,x,y,f+.17,winW,winH,i===1 ? 1 : -1);
      if(lot.shutters && i%2===0)for(const side of [-1,1]){
        const shutter=x+side*(winW*.55+.13);
        trim.box(shutter,y,f+.10,.22,winH,.075,wood);
        for(let j=0;j<5;j++)trim.box(shutter,y+(j-2)*winH/6,f+.16,.21,.039,.06,rail);
      }
    }
  }
  trim.box(0,2.49,f+.12,w,.15,.24,wood);
  trim.box(0,h-.10,f+.16,w+.22,.11,.24,rail);
  roofJoinery(roof,trim,lot,width,depth,rise);
  if(lot.shop==='紙莊')paperGallery(trim,w,f,h);
  if(lot.partyWall){
    // A stepped party-wall cap returns over the roof. Its blank plaster flank
    // meets the closed back of the newsroom along the same building line.
    for(const end of [-1,1])for(let i=-2;i<=2;i++){
      const z=i*d/5,high=h+rise*(1-Math.abs(i)/2.8)+.35;
      wall.box(end*(w/2-.065),(h+high)*.5,z,.16,high-h,d/5+.012,lot.wall);
      roof.box(end*(w/2-.065),high+.045,z,.24,.088,d/5+.055,0x50595b);
    }
    for(const side of [-1,1]){
      const x=side*(w/2-.24);
      trim.beam(V(x,.18,f+.13),V(x,h-.22,f+.13),.058,0x414b4c);
      for(const y of [.65,1.76,2.77])trim.box(x,y,f+.15,.18,.044,.14,0x636b68);
    }
    binderyShop(trim,light,w,f);
    collectors.lamps.push(V(-w*.28,1.25,f+.24).applyMatrix4(shopMatrix(lot,ground)));
    const bike=makeBinderyBicycle(mats.hardware);
    bike.position.set(-1.22,-.005,f+.62);bike.rotation.y=-.66;
    shop.add(bike);
  }
  if(lot.awning){
    const over=1.05;
    trim.quad(V(-w/2,2.78,f),V(w/2,2.78,f),V(w/2,2.47,f+over),V(-w/2,2.47,f+over),0x606d67);
    trim.box(0,2.42,f+over,w,.11,.075,0x525f59);
    awningHem(trim,w,f);
    for(const x of [-w*.39,0,w*.39])trim.beam(V(x,2.11,f+.06),V(x,2.47,f+over),.026,wood);
    const spouts=lot.partyWall ? [-1.68,-.54] : [-w*.36,w*.29];
    for(const x of spouts){
      const lip=V(x,2.405,f+over+.018).applyMatrix4(shopMatrix(lot,ground));
      collectors.drips.push({lip,bindery:!!lot.partyWall});
    }
  }
  if(lot.shop){
    const sx=-w*.39;
    const bracketHeight=Math.min(3.64,h-.12),signHeight=bracketHeight-.61;
    const reach=lot.awning?1.33:.79;
    trim.beam(V(sx,bracketHeight,f),V(sx,bracketHeight,f+reach+.23),.040,rail);
    trim.box(sx,signHeight,f+reach,.09,1.24,.46,wood);
    const sign=signBoard(lot.shop);sign.position.set(sx+.052,signHeight,f+reach);sign.rotation.y=halfTurn;
    const reverse=sign.clone();reverse.position.x=sx-.052;reverse.rotation.y=-halfTurn;
    shop.add(sign,reverse);
  }
  if(lot.light!=null){
    const x=w*.32;
    trim.beam(V(x,2.65,f+.09),V(x,2.65,f+.63),.031,wood);
    trim.box(x,2.48,f+.59,.044,.34,.044,wood);
    trim.box(x,2.32,f+.59,.34,.07,.27,rail);
    light.box(x,2.16,f+.59,.22,.24,.18,0xbda377);
    trim.box(x,2.01,f+.59,.27,.055,.22,wood);
    for(const px of [-.115,.115])trim.box(x+px,2.16,f+.69,.024,.25,.034,wood);
    collectors.lamps.push(V(x,2.16,f+.59).applyMatrix4(shopMatrix(lot,ground)));
  }
  for(const [b,m] of [[wall,lot.shutters?mats.brick:mats.lime],[trim,mats.wood]]){
    const facade=m.clone();
    facade.uniforms.frontage.value.set(f,h,lot.awning?1:0);
    facade.uniforms.lamps.value=collectors.lamps;
    shop.add(b.mesh(facade));
  }
  shop.add(roof.mesh(mats.tile));
  if(panes)shop.add(panes.mesh(mats.glass));
  if(lot.light!=null || lot.partyWall)shop.add(light.mesh(mats.lamp));
  // Roof and awning give each drop a first impact in stationary world space.
  const transform=shopMatrix(lot,ground);
  const corners=(z0,z1,y0,y1,x)=>[V(-x,y0,z0),V(x,y0,z0),V(x,y1,z1),V(-x,y1,z1)]
    .map(point=>point.applyMatrix4(transform));
  for(const s of [-1,1]){
    collectors.shelters.push(corners(0,s*depth*.52,eaveHere(0),eaveHere(.52),width),
      corners(s*depth*.52,s*depth,eaveHere(.52),h,width));
  }
  if(lot.awning){
    const awning=corners(f,f+1.05,2.78,2.47,w/2);
    collectors.shelters.push(awning);
    if(lot.partyWall)collectors.binderyLip=[awning[3],awning[2]];
  }
  return shop;
}

function shopMatrix(lot,y) {
  return new THREE.Matrix4().makeRotationY(lot.yaw).setPosition(lot.x,y,lot.z);
}

function streetEdges(mats,lamps) {
  const b=createColoredBatch();
  for(const [x,z,width,depth] of walks.slice(0,2)){
    b.box(x,roadLevel+.075,z,width,.15,depth,0x596366);
    const alongX=width>depth, length=alongX?width:depth, count=Math.ceil(length/.96), course=length/count;
    for(let i=0;i<count;i++){
      const s=-length/2+(i+.5)*course;
      b.box(x+(alongX?s:width/2),roadLevel+.077,z+(alongX?depth/2:s),
        alongX?course-.018:.22,.152,alongX?.22:course-.018,0x7a827e);
    }
  }
  // The exhibit and the adjoining workshop share a low, dressed granite kerb.
  const [cx,cz,w,d]=walks[2],east=cx+w/2,south=cz+d/2;
  for(const [x,z,length,alongX] of [[cx,south,w,true],[east,cz,d,false]]){
    const n=Math.ceil(length/.92),step=length/n;
    for(let i=0;i<n;i++){
      const cur=(i+.5)*step-length/2;
      b.box(x+(alongX?cur:0),roadLevel+.019,z+(alongX?0:cur),
        alongX?step-.017:.17,.063,alongX?.17:step-.017,i%3?0x707776:0x636d6d);
    }
  }
  const drains=marketRunnels(b,walks,roadLevel,lamps);
  const edge=b.mesh(mats.lime);edge.name='Raised pavements, stone runnels and gutter crossings';
  edge.add(drains.mesh);
  return {edge,drains};
}

function laneTelegraph(mats) {
  const timber=createColoredBatch(),wire=createColoredBatch();
  const posts=[V(-8.85,0,5.72),V(-8.85,0,-6.8),V(-8.85,0,-21)];
  for(const p of posts){
    const x=p.x,z=p.z,y=5.12;
    timber.beam(V(x,roadLevel,z),V(x,y+.25,z),.080,0x4d514b);
    timber.box(x,y,z,.78,.094,.11,0x54594f);
    timber.beam(V(x,y-.38,z),V(x+.28,y-.04,z),.026,0x67706c);
    for(const dx of [-.28,.28]){
      timber.beam(V(x+dx,y+.015,z),V(x+dx,y+.22,z),.028,0x6b726e);
      for(const yy of [.12,.17])timber.box(x+dx,y+yy,z,.111,.035,.105,0x8b9691);
    }
  }
  for(const dx of [-.28,.28])for(let i=1;i<posts.length;i++){
    const a=posts[i-1].clone().add(V(dx,5.32,0)),b=posts[i].clone().add(V(dx,5.32,0));
    wire.cord([a,a.clone().lerp(b,.5).add(V(0,-.37,0)),b],.009,0x363f41);
  }
  const g=new THREE.Group();g.name='Street-side telegraph line';
  g.add(timber.mesh(mats.wood),wire.mesh(mats.wood));return g;
}

export function buildStreetCorner(scene) {
  const root=new THREE.Group();root.name='Shanghai street corner';
  const mats={brick:streetMaterial(1),lime:streetMaterial(2),wood:streetMaterial(3),
    lamp:streetMaterial(4),tile:streetMaterial(5),hardware:streetMaterial(6),glass:streetMaterial(7)};
  const collectors={lamps:[],shelters:[],drips:[]};
  for(const lot of shops)root.add(buildShop(lot,mats,collectors));
  for(const m of Object.values(mats))m.uniforms.lamps.value=collectors.lamps;
  const {edge,drains}=streetEdges(mats,collectors.lamps);
  root.add(edge,laneTelegraph(mats));
  const rain=makeStreetRain({...collectors,walks,drains});
  const wetness=binderyWetnessUniforms(collectors.binderyLip,rain.binderyImpacts);
  const paving=makeStreetPaving(collectors.lamps,walks[2],wetness,drains);
  const puddle=makeBinderyPuddle(root.getObjectByName('裝訂'),rain.binderyImpacts,roadLevel+walks[2][4],wetness);
  root.add(paving,puddle.mesh,rain.group);scene.add(root);
  return (time,weather,camera,renderer)=>{
    rain.group.visible=weather==='rain';rain.update(time);
    drains.update(time,rain.group.visible);
    puddle.update(time,rain.group.visible,camera,renderer);
  };
}
