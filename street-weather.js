import * as THREE from 'three';
import {binderyWetnessGLSL,pavingGLSL} from './bindery-wetness.js';

export const roadLevel=-.153;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const wind=V(-.105,-1,.075);
const noise=`
  float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),
      mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);}
`;

export function makeStreetPaving(shopLamps,footway,wetness,drains) {
  const lamps=[...shopLamps,V(-3.59,2.57,1.40)];
  const [cx,cz,w,d,height]=footway;
  const mat=new THREE.ShaderMaterial({
    uniforms:{...wetness,lamps:{value:lamps},stone:{value:new THREE.Color(0x34424b)},sky:{value:new THREE.Color(0x3b505e)},
      footway:{value:new THREE.Vector4(cx,cz,w*.5,d*.5)},channels:{value:drains.bounds}},
    transparent:true,depthWrite:true,toneMapped:false,
    vertexShader:`varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:`
      uniform vec3 lamps[${lamps.length}],stone,sky;
      uniform vec4 footway;
      uniform vec4 channels[${drains.bounds.length}];
      varying vec3 world;
      ${pavingGLSL}
      ${noise}
      ${binderyWetnessGLSL}
      void main(){
        vec2 p=world.xz;
        for(int i=0;i<${drains.bounds.length};i++){
          if(all(greaterThan(p,channels[i].xy)) && all(lessThan(p,channels[i].zw)))discard;
        }
        // Long dressed flags on the footway, shorter setts in the carriageway.
        vec2 dist=abs(p-footway.xy)-footway.zw;
        bool foot=max(dist.x,dist.y)<.001;
        vec2 uv=(p.x < -5.45 ? p.yx : p);
        vec2 tile=uv/(foot?vec2(1.23,.58):vec2(.82,.43));
        vec2 cell;
        float joint=pavingJoint(tile,cell);
        float broken=noise2(p*vec2(13.,21.)),grain=noise2(p*vec2(23.,52.));
        float low=noise2(p*.68)+.22*noise2(p*1.92);
        float curb=min(abs(p.x+8.35),abs(p.y+9.36));
        float wet=smoothstep(.43,.76,low+.17*(1.-smoothstep(.0,.86,curb)));
        vec2 runoff=binderyWetness(p);
        float shelter=runoff.x*(1.-runoff.y);
        wet=mix(wet,mix(.025,max(wet,.48+.22*broken),runoff.y),runoff.x);
        vec3 eye=normalize(cameraPosition-world);
        float grazing=pow(1.-abs(eye.y),1.55);
        vec3 c=stone*(.77+.22*hash2(cell)+.14*broken+.05*grain);
        c*=mix(.74,1.,joint)*mix(1.,.49,wet)*mix(1.,.48,shelter);
        c+=sky*(.10+.78*grazing)*wet*(.31+.69*joint)*(.36+.64*broken);
        // Reflect each actual lamp through the paving plane. Looking from a
        // different kerb puts its glint on a different patch of uneven stone.
        vec2 slope=vec2(broken-.5,grain-.5)*.047;
        vec3 reflected=reflect(-eye,normalize(vec3(slope.x,1.,slope.y)));
        for(int i=0;i<${lamps.length};i++){
          vec3 l=lamps[i];
          vec2 delta=p+reflected.xz*(l.y-world.y)/max(.035,reflected.y)-l.xz;
          float glow=exp(-dot(delta,delta)*.89)+.48*exp(-dot(delta,delta)*.15);
          c+=vec3(.23,.13,.049)*glow*wet*(.32+.68*joint)*(.29+.71*broken);
        }
        float lip=max(abs(p.x),abs(p.y))-3.95;
        c*=mix(.39,1.,smoothstep(-.04,.95,lip));
        float far=smoothstep(17.,42.,length(cameraPosition-world));
        c=mix(c,vec3(.011,.021,.034),.83*far);
        float fade=1.-smoothstep(26.,45.,length(p));
        gl_FragColor=vec4(c,fade);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(128,128),mat);
  mesh.rotation.x=-Math.PI/2;mesh.position.y=roadLevel;mesh.renderOrder=-4;
  mesh.name='Wet street paving';
  const sidewalk=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);
  sidewalk.rotation.x=-Math.PI/2;sidewalk.position.set(cx,roadLevel+height,cz);sidewalk.renderOrder=-3;
  sidewalk.name='Footway shared by the newsroom and adjoining shop';
  const group=new THREE.Group();group.add(mesh,sidewalk);return group;
}

function makeShelter(surfaces) {
  const points=[];
  function face(a,b,c,d){for(const p of [a,b,c,a,c,d])points.push(...p.toArray());}
  for(const q of surfaces)face(...q);
  // A persistent catch roof keeps the books dry during an exhibition cutaway.
  const h=4.64,peak=5.90,half=4.06, crown=.40;
  for(const side of [-1,1]){
    face(V(-half,h,side*half),V(half,h,side*half),V(crown,peak,0),V(-crown,peak,0));
    face(V(side*half,h,-half),V(side*half,h,half),V(side*crown,peak,0),V(side*crown,peak,0));
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  mesh.updateMatrixWorld();return mesh;
}

export function makeStreetRain({shelters,drips,lamps,walks,drains}) {
  const group=new THREE.Group();group.name='Street rain in world space';
  const ceiling=makeShelter(shelters),ray=new THREE.Raycaster();
  const start=[],hit=[],cycle=[],style=[];
  const binderyImpacts=[];
  let seed=37219;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const normalFall=wind.clone().normalize();
  function landing(x,z) {
    const channel=drains.surfaceAt(x,z);
    if(channel!==null)return V(x,channel+.004,z);
    const onWalk=walks.find(([cx,cz,w,d])=>Math.abs(x-cx)<w/2 && Math.abs(z-cz)<d/2);
    const outerFlag=z>3.93 && z<5.37 && x> -4.74 && x<(z<4.42?3.40:z<4.88?1.84:.36);
    const sideFlag=x> -4.74 && x< -3.93 && z> -3.95 && z<3.93;
    return V(x,outerFlag||sideFlag?-.077:roadLevel+(onWalk?.[4]||0)+.009,z);
  }
  function addDrop(origin,end,runoff,onPaving,disturbPool=false) {
    const speed=runoff?3.9+random():6.3+2.6*random();
    const fallTime=(origin.y-end.y)/speed;
    const period=fallTime+(runoff?.14+.56*random():.17+.75*random());
    let nearLamp=0;
    for(const lamp of lamps){
      const dx=lamp.x-end.x,dz=lamp.z-end.z;
      nearLamp=Math.max(nearLamp,Math.exp(-(dx*dx+dz*dz)*.115));
    }
    start.push(...origin.toArray());hit.push(...end.toArray());
    const phase=period*random();
    cycle.push(phase,period,fallTime,runoff?1:0);
    if(disturbPool)binderyImpacts.push(new THREE.Vector4(end.x,end.z,phase-fallTime,period));
    style.push(runoff?.12:.20+random()*.17,runoff?.011:.005+random()*.006,
      (runoff?.62:.29+.25*random())*(.80+.42*nearLamp),onPaving && !disturbPool?1:0);
  }
  for(let i=0;i<2240;i++){
    const x=-28+44*random(),z=-28+44*random(),height=9+4*random();
    const floor=landing(x,z);
    const origin=floor.clone().addScaledVector(wind,-height);
    ray.set(origin,normalFall);ray.far=height/Math.abs(normalFall.y)+.01;
    const roof=ray.intersectObject(ceiling,false)[0];
    addDrop(origin,roof?roof.point:floor,false,!roof);
  }
  for(const {lip,bindery} of drips){
    const floor=landing(lip.x-.035,lip.z+.035);
    for(let i=0;i<(bindery?1:2);i++)addDrop(lip,floor,true,true,bindery);
  }
  ceiling.geometry.dispose();ceiling.material.dispose();
  const base=new THREE.PlaneGeometry(2,2), geometry=new THREE.InstancedBufferGeometry();
  geometry.index=base.index;geometry.setAttribute('position',base.getAttribute('position'));
  for(const [key,values,size] of [['sky',start,3],['impact',hit,3],['cycle',cycle,4],['dropStyle',style,4]])
    geometry.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(values),size));
  geometry.instanceCount=start.length/3;
  const uniforms={time:{value:0},height:{value:800},lanterns:{value:lamps}};
  const inputs=`attribute vec3 sky,impact;attribute vec4 cycle,dropStyle;uniform float time,height;`;
  function layer(name,vert,frag,order){
    const mat=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,toneMapped:false,
      side:THREE.DoubleSide,forceSinglePass:true,vertexShader:inputs+vert,fragmentShader:frag});
    const mesh=new THREE.Mesh(geometry,mat);mesh.frustumCulled=false;mesh.name=name;mesh.renderOrder=order;
    mesh.raycast=()=>{};group.add(mesh);return mesh;
  }
  const streaks=layer('Street rainfall and drops from neighbouring awnings',`
    uniform vec3 lanterns[${lamps.length}];
    varying vec2 uvDrop;varying vec3 at;varying float alpha,lit;
    void main(){
      float age=mod(time+cycle.x,cycle.y), f=clamp(age/cycle.z,0.,1.);
      vec3 down=normalize(impact-sky);
      vec3 head=mix(sky,impact,mix(f,f*f,cycle.w));
      // A light gust bends open-air streaks along the lane. The sin envelope
      // closes at both ends, preserving every precomputed roof/stone impact.
      float bow=.105*sin(3.14159*f)*sin(sky.z*.48+time*.83)*(1.-cycle.w);
      head.x+=bow; down.x+=.028*cos(3.14159*f)*(1.-cycle.w);
      float tail=min(dropStyle.x,length(head-sky));
      at=head-down*(position.y*.5+.5)*tail;
      vec4 v=viewMatrix*vec4(at,1.);vec3 dir=mat3(viewMatrix)*down;
      vec3 span=normalize(cross(dir,normalize(-v.xyz))+vec3(.00001));
      float pixel=max(.00001,-2.*v.z/(projectionMatrix[1][1]*height));
      float ribbonRadius=max(dropStyle.y,.74*pixel);
      v.xyz+=span*position.x*ribbonRadius;
      uvDrop=position.xy;
      lit=0.;
      for(int i=0;i<${lamps.length};i++){
        vec3 delta=(lanterns[i]-at)*vec3(.83,.70,.83);
        lit=max(lit,exp(-dot(delta,delta)*.46));
      }
      // The two rows of shops recede along -X and -Z. Keep their runoff
      // legible by a lamp; ordinary rain has less contrast down the alleys.
      float backStreet=smoothstep(5.,22.,max(-impact.x,-impact.z));
      float shelterLight=mix(1.-.25*backStreet,1.,cycle.w*(.45+.55*lit));
      float transmission=exp2(-.043*max(0.,-v.z-16.));
      // A distant drop occupies a fraction of the antialiasing ribbon.
      // Account for that coverage without letting stripes wink on and off.
      float coverage=mix(1.,dropStyle.y/ribbonRadius,.68*backStreet);
      alpha=dropStyle.z*smoothstep(.0,.06,f)*(1.-step(cycle.z,age))*smoothstep(1.5,6.5,-v.z)
        *(1.-.63*smoothstep(5.6,12.,at.y))*shelterLight*transmission*coverage*(.79+.57*lit);
      gl_Position=projectionMatrix*v;
    }`,`
    varying vec2 uvDrop;varying vec3 at;varying float alpha,lit;
    void main(){
      if(alpha<.004 || (max(abs(at.x),abs(at.z))<4.01 && at.y<4.68))discard;
      float edge=1.-smoothstep(.02,1.,abs(uvDrop.x));
      float taper=1.-smoothstep(-.75,1.,uvDrop.y);
      gl_FragColor=vec4(mix(vec3(.31,.46,.57),vec3(.70,.57,.36),lit*.81),alpha*edge*taper);
      #include <colorspace_fragment>
    }`,3);
  layer('Street rain impacts',`
    varying vec2 disc;varying float age,alpha;
    void main(){
      float elapsed=mod(time+cycle.x,cycle.y)-cycle.z;
      age=clamp(elapsed/.47,0.,1.);disc=position.xy;
      float rad=mix(.055,.24,age)*mix(.76,1.30,cycle.w);
      vec3 p=impact+vec3(disc.x*rad,.012,disc.y*rad);
      alpha=dropStyle.w*step(0.,elapsed)*(1.-step(.47,elapsed))*dropStyle.z;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,`
    varying vec2 disc;varying float age,alpha;
    void main(){
      float r=length(disc),d=abs(r-.76),a=max(.06,fwidth(r));
      float ring=1.-smoothstep(.015,a+.072,d);
      gl_FragColor=vec4(.30,.48,.56,ring*alpha*(1.-age)*.66);
      #include <colorspace_fragment>
    }`,2);
  const pixels=new THREE.Vector2();streaks.onBeforeRender=renderer=>{
    renderer.getDrawingBufferSize(pixels);uniforms.height.value=pixels.y;
  };
  return {group,binderyImpacts,update(time){uniforms.time.value=time;}};
}
