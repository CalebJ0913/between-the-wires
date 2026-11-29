import * as THREE from 'three';

const V = (x,y,z) => new THREE.Vector3(x,y,z);
const unitBox = new THREE.BoxGeometry();
const pin = new THREE.CylinderGeometry(1,1,1,12);
const matrix = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const up = V(0,1,0);

// Merge each material in an assembly once: six masonry courses still draw as one mesh.
function batch() {
  const pos=[], colors=[];
  function triangle(a,b,c,ink) {
    pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    for(let i=0;i<3;i++)colors.push(ink.r,ink.g,ink.b);
  }
  function quad(a,b,c,d,color) {
    const ink=new THREE.Color(color);
    triangle(a,b,c,ink);triangle(a,c,d,ink);
  }
  function solid(geo,center,scale,q,color) {
    matrix.compose(center,q,scale);
    const v=geo.attributes.position,idx=geo.index,ink=new THREE.Color(color);
    for(let i=0;i<(idx?.count??v.count);i++){
      const p=new THREE.Vector3().fromBufferAttribute(v,idx?idx.getX(i):i).applyMatrix4(matrix);
      pos.push(p.x,p.y,p.z);colors.push(ink.r,ink.g,ink.b);
    }
  }
  function box(x,y,z,w,h,d,color){solid(unitBox,V(x,y,z),V(w,h,d),new THREE.Quaternion(),color);}
  function beam(from,to,radius,color) {
    const v=to.clone().sub(from);
    rotation.setFromUnitVectors(up,v.clone().normalize());
    solid(pin,from.clone().lerp(to,.5),V(radius,v.length(),radius),rotation,color);
  }
  function cord(points,r,color) {
    const curve=new THREE.CatmullRomCurve3(points);
    const tube=new THREE.TubeGeometry(curve,Math.max(12,points.length*5),r,6,false);
    solid(tube,V(0,0,0),V(1,1,1),new THREE.Quaternion(),color);tube.dispose();
  }
  function mesh(material) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    return new THREE.Mesh(g,material);
  }
  return {quad,box,beam,cord,solid,mesh};
}

export {batch as createColoredBatch};

const field=`
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
`;

function dampMasonry() {
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.69,metalness:.11,side:THREE.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vQuay;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n vQuay=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 vQuay;\n'+field+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 rockUV=vec2(vQuay.x+vQuay.z*.24,vQuay.z+vQuay.y*.74);
      float bedding=n2(rockUV*vec2(5.,36.));
      float stoneGrain=n2(rockUV*57.);
      float veins=smoothstep(.53,.74,bedding)*(.4+.6*stoneGrain);
      float wet=1.-smoothstep(-1.04,-.34,vQuay.y+.04*n2(vQuay.xz*8.));
      diffuseColor.rgb*=mix((.79+.19*stoneGrain+.31*veins),.48+.2*stoneGrain,wet);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.79,.63),wet*.47);
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(.79-.28*bedding-.18*wet,.26,.88);');
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`// Glancing skylight is strongest in irregular depressions and on the wet noses of steps.
      float slopeAcrossPixel=clamp(abs(dFdx(vQuay).y)+abs(dFdy(vQuay).y),0.,1.);
      float hollow=n2(vQuay.xz*.76)+.22*n2(vQuay.xz*2.79)-.15*stoneGrain;
      float glassy=smoothstep(.56,.79,hollow)*max(0.,1.-5.*slopeAcrossPixel);
      vec3 sight=normalize(cameraPosition-vQuay);
      float sheen=pow(1.-abs(sight.y),2.)*(.60+.4*bedding);
      outgoingLight+=vec3(.025,.042,.060)*glassy*sheen;
      vec2 lobe=(vQuay.xz-vec2(.16,6.5))/vec2(.65,1.25);
      outgoingLight+=vec3(.082,.040,.015)*exp(-dot(lobe,lobe))*glassy*(.28+.72*veins);
      #include <opaque_fragment>`);
  };
  return mat;
}

function landing(material) {
  const b=batch();
  let seed=741;
  const random=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;};
  // Eight clipped corners, a chipped nosing, an exposed riser and a top on every block.
  function block(x0,x1,z0,z1,top,bottom,tone) {
    const r=.025+random()*.035,lip=.016+random()*.025;
    const outline=[[x0+r,z0],[x0,z0+r],[x0,z1-r],[x0+r,z1],[x1-r,z1],[x1,z1-r],[x1,z0+r],[x1-r,z0]];
    const center=V((x0+x1)/2,top,(z0+z1)/2);
    const upper=outline.map(([x,z])=>V(THREE.MathUtils.lerp(x,center.x,.027),top,THREE.MathUtils.lerp(z,center.z,.032)));
    const shoulder=outline.map(([x,z])=>V(x,top-lip,z)),toe=outline.map(([x,z])=>V(x,bottom,z));
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      b.quad(center,upper[i],upper[j],center,tone);
      b.quad(upper[i],shoulder[i],shoulder[j],upper[j],tone);
      b.quad(shoulder[i],toe[i],toe[j],shoulder[j],tone);
    }
  }
  const shades=[0x45555c,0x43505a,0x4c5961,0x435257,0x424e55,0x48545a];
  function course(x0,x1,z0,z1,y,bottom,alongZ) {
    let t=alongZ?z0:x0;const end=alongZ?z1:x1;
    while(t<end-.02){
      let next=Math.min(end,t+.85+random()*.87);
      if(end-next<.45)next=end;
      const shade=shades[Math.floor(random()*shades.length)];
      block(alongZ?x0:t+.005,alongZ?x1:next-.005,alongZ?t+.005:z0,alongZ?next-.005:z1,y+random()*.009,bottom,shade);
      t=next;
    }
  }
  // Foundations meet the existing apron, including the front inscription edge.
  b.box(-.04,-.89,-.05,7.89,1.43,7.90,0x354246);
  for(let i=0;i<3;i++)course(-4.79,4.35,3.88+i*.51,4.39+i*.51,-.147,-1.42,false);
  for(let i=0;i<2;i++)course(-4.86+i*.45,-4.41+i*.45,-4.25,3.88,-.151,-1.41,true);
  course(3.93,4.35,-4.25,3.88,-.15,-1.41,true);
  course(-4.,3.93,-4.25,-3.90,-.16,-1.41,false);
  // Continue the street back to the warehouse quay. The left-hand end turns
  // down into the canal; the right-hand towpath runs past the observer.
  b.box(4.63,-.90,-8.54,18.8,1.42,8.58,0x313f43);
  b.box(9.20,-.89,.53,9.70,1.42,9.55,0x313f43);
  b.box(6.76,-.89,9.95,14.56,1.42,9.20,0x313f43);
  for(let i=0;i<10;i++)course(-4.77,14.,-12.83+i*.855,-12.83+(i+1)*.855,-.17,-.265,false);
  for(let i=0;i<11;i++)course(4.35,14.,-4.28+i*.877,-4.28+(i+1)*.877,-.17,-.265,false);
  for(let i=0;i<12;i++)course(-.52,14.,5.37+i*.764,5.37+(i+1)*.764,-.17,-.263,false);
  // The stepped nosings run across the front of the left facade, so their
  // vertical faces as well as the tread depths read from the default view.
  for(let step=0;step<5;step++){
    const z=5.41+step*.48;
    course(-4.78,-.53,z,z+.49,-.28-step*.21,-1.45,false);
  }
  const result=b.mesh(material);result.name='Tide-darkened granite landing and five masonry steps';
  result.receiveShadow=true;
  return result;
}

function moorings(material) {
  const b=batch();
  for(const [x,z,h] of [[-4.55,.72,.76],[-4.36,4.99,.62]]) {
    b.beam(V(x,-.19,z),V(x+.03,h,z),.112,0x30291f);
    b.beam(V(x+.018,h-.19,z),V(x+.024,h-.135,z),.122,0x33383a);
    const turns=[];
    for(let i=0;i<=32;i++){
      const a=i/32*Math.PI*5;
      turns.push(V(x+.022+.134*Math.cos(a),h-.24+.11*i/32,z+.134*Math.sin(a)));
    }
    b.cord(turns,.023,0x756750);
  }
  b.cord([V(-4.37,.41,5.01),V(-5.08,-.01,4.86),V(-5.85,-.26,4.88),V(-6.42,-.52,4.78)],.026,0x655b47);
  const m=b.mesh(material);m.name='Mooring pins, wrapped hemp and the line to the lighter';return m;
}

function lighter(material,glowMaterial) {
  const b=batch(), lamps=batch(),group=new THREE.Group();
  const length=4.34,width=.94;
  const sheer=t=>.22*Math.pow(Math.abs(t),3);
  const breadth=t=>Math.max(.055,Math.pow(1-t*t,.66))*width;
  const shape=(t,level,side)=>{
    const ft=[.27,.62,.92,1.0][level];
    return V(side*breadth(t)*ft,[-.07,.17,.45,.62][level]+sheer(t),t*length/2);
  };
  const cuts=18;
  for(let i=0;i<cuts;i++){
    const a=2*i/cuts-1,z=2*(i+1)/cuts-1;
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        b.quad(shape(a,j,side),shape(z,j,side),shape(z,j+1,side),shape(a,j+1,side),[0x242c2a,0x35332d,0x514432][j]);
      }
      b.beam(shape(a,3,side),shape(z,3,side),.045,0x756448);
      if(i%3===0)b.beam(shape(a,1,side),shape(a,3,side),.028,0x483c32);
    }
    b.quad(shape(a,2,-1),shape(z,2,-1),shape(z,2,1),shape(a,2,1),i%2?0x584a38:0x554736);
  }
  b.box(0,.4,0,.23,.18,length*.97,0x342d20);
  for(const z of [-.86,.93])b.box(0,.57,z,1.39,.08,.18,0x725e44);
  const foot=V(.03,.45,-.33),top=V(-.13,3.46,-.45);
  b.beam(foot,top,.049,0x665340);
  for(const end of [shape(-.89,3,-1),shape(.92,3,-1),shape(.42,3,1)])b.cord([top,top.clone().lerp(end,.52).add(V(0,-.12,0)),end],.009,0x393e3d);
  // A rain cover arches over only the aft cargo; battens reveal its curved section.
  for(let i=0;i<8;i++) {
    const pts=(a,z)=>V(.58*Math.cos(a),.67+.52*Math.sin(a),z);
    const a=i*Math.PI/8, c=(i+1)*Math.PI/8;
    b.quad(pts(a,.43),pts(a,1.42),pts(c,1.42),pts(c,.43),i%2?0x4c4639:0x514b3d);
    for(const z of [.43,.91,1.42])b.beam(pts(a,z),pts(c,z),.017,0x6e6049);
  }
  b.beam(V(.31,.49,-.79),V(.31,1.30,-.79),.027,0x67553d);
  b.beam(V(.31,1.30,-.79),V(.53,1.30,-.79),.020,0x67553d);
  b.box(.49,.99,-.79,.18,.044,.16,0x302c26);
  b.box(.49,1.20,-.79,.21,.045,.18,0x302c26);
  b.beam(V(.49,1.21,-.79),V(.49,1.30,-.79),.012,0x302c26);
  lamps.box(.49,1.095,-.79,.145,.175,.129,0xffbe7e);
  group.add(b.mesh(material),lamps.mesh(glowMaterial));group.position.set(-6.08,-1.13,6.26);group.rotation.y=-.24;
  group.name='Moored lighter, pitched planks, cargo cover and standing rigging';
  return group;
}

function warehouse(width,height,depth,material,windows,index) {
  const b=batch(),lit=batch(),g=new THREE.Group();
  const front=depth/2,top=height,half=width/2,rise=.82;
  b.box(0,height/2-1.16,0,width,height,depth,index%2?0x596268:0x65615b);
  b.box(0,-.72,.015,width+.04,.94,depth+.04,0x414948);
  const eave=top-1.16,colors=[0x34404a,0x434b51];
  for(const sign of [-1,1]){
    const f=sign*(front+.27),rr=eave+rise;
    b.quad(V(-half-.18,eave,f),V(half+.18,eave,f),V(half+.18,rr,0),V(-half-.18,rr,0),colors[index%2]);
    b.beam(V(-half-.18,eave,f),V(half+.18,eave,f),.07,0x333b40);
    for(let j=0;j<Math.round(width/.30);j++){
      const x=-half+j*.30;
      b.beam(V(x,eave+.015,f),V(x,rr+.015,0),.035,0x48515a);
    }
  }
  for(const x of [-half,half]){
    b.quad(V(x,eave,-front),V(x,eave,front),V(x,eave+rise,0),V(x,eave,-front),0x777671);
  }
  const count=Math.max(3,Math.floor(width/1.15));
  for(let i=0;i<count;i++){
    const x=(i+.5)*width/count-half;
    for(const y of [.55,eave-.65]){
      b.box(x,y,front+.025,.58,.67,.045,0x353b3b);
      if((i+index+(y<1?3:0))%5===0)lit.box(x,y,front+.052,.45,.55,.02,0xb6986d);
      b.box(x,y,front+.070,.043,.60,.030,0x3d3930);
      b.box(x,y-.07,front+.073,.51,.043,.025,0x3d3930);
    }
    b.box(x,.05,front+.024,.76,.10,.13,0x545553);
  }
  if(index%2===0){
    // Recessed timber doors framed by standing brick arch rings on the quay.
    for(const mid of [-width*.25,width*.25]){
      const r=.43, rim=.105, base=.48;
      b.box(mid,.035,front+.06,2*r,.90,.11,0x292e30);
      const back=V(mid,base,front+.07);
      for(let k=0;k<10;k++){
        const a=k*Math.PI/10, c=(k+1)*Math.PI/10;
        const pt=(a,rad,depth)=>V(mid+Math.cos(a)*rad,base+Math.sin(a)*rad,front+depth);
        b.quad(back,pt(a,r,.08),pt(c,r,.08),back,0x2d3030);
        b.quad(pt(a,r,.11),pt(a,r+rim,.11),pt(c,r+rim,.11),pt(c,r,.11),k%2?0x69645b:0x777064);
      }
      for(const sign of [-1,1])b.box(mid+sign*(r+rim*.5),.01,front+.09,rim,.97,.11,0x68685f);
    }
  }
  b.box(0,-.52,front+.68,width+.4,.34,1.86,0x4f4c44);
  b.box(0,-.31,front+1.21,width+.32,.11,.57,0x56605d);
  for(let i=0;i<=count;i++){
    const x=-half+i*width/count;
    b.beam(V(x,-1.21,front+1.35),V(x,-.46,front+1.35),.089,0x354141);
    if(i%2===0) {
      b.box(x,.94,front+.45,.085,2.45,.085,0x4b4840);
      b.beam(V(x,.87,front+.45),V(x,1.47,front+.95),.032,0x655948);
    }
  }
  b.quad(V(-half,1.66,front),V(half,1.66,front),V(half,1.41,front+1.04),V(-half,1.41,front+1.04),0x475250);
  g.add(b.mesh(material),lit.mesh(windows));
  return g;
}

function riverSurface() {
  const uniforms={seconds:{value:2.2},fogColor:{value:new THREE.Color(0x354653)}};
  const mat=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float seconds;uniform vec3 fogColor;varying vec3 p;${field}
      void main(){
        vec2 q=p.xz;float t=seconds*.22;
        vec3 v=normalize(cameraPosition-p);
        float detail=1.-smoothstep(6.,41.,distance(cameraPosition,p));
        float wave=sin(q.x*4.1+q.y*3.3+t+n2(q*.86)*3.6)*.5+.5;
        float r=n2(vec2(q.x*2.5+q.y*.78,q.y*19.3+wave*.9-t));
        float fresnel=pow(1.-max(0.,v.y),3.);
        vec3 col=mix(vec3(.013,.030,.038),vec3(.038,.071,.084),wave*.22+.46*fresnel);
        col+=vec3(.022,.035,.041)*smoothstep(.68,.93,r+wave*.07)*(.25+.75*detail)*(.42+.58*n2(q*.8));
        vec2 anchor=vec2(-5.42,5.61);
        vec2 dir=normalize(cameraPosition.xz-anchor);
        vec2 delta=q-anchor;float lane=dot(delta,dir);
        float side=abs(delta.x*dir.y-delta.y*dir.x);
        float shimmer=exp(-side*side/(.010+.043*max(lane,0.)))*exp(-abs(lane)*.64)*smoothstep(-.14,.2,lane);
        col+=vec3(.43,.20,.047)*shimmer*smoothstep(.44,.78,r);
        col=mix(col,fogColor,smoothstep(17.,60.,distance(cameraPosition,p))*.80);
        float distanceToBank=length(cameraPosition.xz-p.xz);
        gl_FragColor=vec4(col,1.-smoothstep(29.,67.,distanceToBank));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const m=new THREE.Mesh(new THREE.CircleGeometry(100,120),mat);
  m.rotation.x=-Math.PI/2;m.position.y=-1.14;m.name='Tidal river, wind riffles and boat-light reflection';
  return m;
}

function farEmbankment(material) {
  const b=batch();
  const cut=[[-24,-6.6],[-19,-7.6],[-14.5,-9.2],[-9.8,-12.7],[-3.4,-15.3],[3.0,-15.4],[8.4,-14.4],[16.4,-13.9],[23.,-15.4]];
  for(let i=0;i<cut.length-1;i++){
    const [x0,z0]=cut[i],[x1,z1]=cut[i+1];
    const a=V(x0,-.48,z0),z=V(x1,-.48,z1);
    b.quad(a,z,V(x1,-.48,-30),V(x0,-.48,-30),0x4a5354);
    b.quad(a,V(x0,-1.5,z0),V(x1,-1.5,z1),z,0x475355);
    const n=Math.ceil((x1-x0)/1.13);
    for(let j=0;j<n;j++){
      const p=a.clone().lerp(z,(j+.012)/n),q=a.clone().lerp(z,(j+.985)/n);
      b.quad(p.clone().add(V(0,.07,-.31)),q.clone().add(V(0,.07,-.31)),q.clone().add(V(0,.07,.07)),p.clone().add(V(0,.07,.07)),j%3?0x6a716b:0x5b6465);
      b.quad(p.clone().add(V(0,.07,.07)),q.clone().add(V(0,.07,.07)),q.clone().add(V(0,-.1,.07)),p.clone().add(V(0,-.1,.07)),0x535858);
      if(j%3===0)b.beam(p.clone().add(V(.12,-.68,.09)),p.clone().add(V(.12,.26,.09)),.079,0x393b35);
    }
  }
  return b.mesh(material);
}

export function buildOrbitHarbor(scene) {
  const group=new THREE.Group();group.name='Shanghai waterfront setting';
  const masonry=dampMasonry();
  const wood=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.035,emissive:0x0c100f,side:THREE.DoubleSide});
  const lights=new THREE.MeshBasicMaterial({vertexColors:true});
  const banks=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.89,side:THREE.DoubleSide});
  const river=riverSurface(), boat=lighter(wood,lights);
  scene.fog.near=19;scene.fog.far=48;
  group.add(river,landing(masonry),moorings(wood),boat,farEmbankment(masonry));
  const buildings=[];
  for(const [i,[x,z,w,h,d,angle]] of [
    [-23.2,-9.5,6.2,3.1,2.8,.31],[-17.2,-12.4,4.8,3.8,3.2,.36],[-10,-16.2,6.7,3.5,4.1,.14],[-3.3,-18.7,4.2,4.5,3.9,.05],
    [2,-20,5.3,3.1,3.5,-.06],[8.4,-17.6,5.8,4.2,4.1,-.24]
  ].entries()){
    const house=warehouse(w,h,d,banks,lights,i);
    house.position.set(x,0,z);house.rotation.y=angle;
    // The actual knee wall lands in the tide; the houses don't float on the sky.
    buildings.push(house);group.add(house);
  }
  scene.add(group);
  return (camera,t)=>{
    river.material.uniforms.seconds.value=t;
    for(const house of buildings) {
      // A distant background house on the observer's own side would fill the lens on reverse orbits.
      house.visible=house.position.x*camera.position.x+house.position.z*camera.position.z <
        .36*Math.hypot(house.position.x,house.position.z)*Math.hypot(camera.position.x,camera.position.z);
    }
  };
}
