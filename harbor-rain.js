import * as THREE from './vendor/three.module.js';
import { WORKSHOP_SASH } from './harbor-window.js?v=sash-water-1';

// x and z mark the impact on the pavers. The water starts at the porcelain-sized
// bead on the tile lip and drifts 24–30 cm out from the eave as it accelerates.
const eaveY = 4.65, eaveZ = 3.96, paverY = -.09;
export const EAVE_STREAMS = [
  { x:-3.60, z:4.20, period:.43, offset:.19, flight:.91, flow:1.0 },
  { x:-3.24, z:4.20, period:.72, offset:.43, flight:.88, flow:.68 },
  { x:0, z:4.26, period:1.37, offset:.08, flight:.95, flow:.53 }
];
const modulo = (n, m) => ((n % m) + m) % m;
const rainClock = time => time + 5.28;
export function eaveImpactAge(time, stream) {
  return modulo(rainClock(time) - stream.offset - stream.flight, stream.period);
}

function seededRandom() {
  let seed=120817;
  return () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function rainVeil() {
  const random=seededRandom();
  const positions=[], corners=[], motions=[], styles=[], indices=[];
  function field(count, xmin, xmax, zmin, zmax, low, high, strength, window=false) {
    for(let i=0;i<count;i++) {
      // Sample the height of the sheet as well as the streaks within it, so
      // its silhouette tapers irregularly into the unlit sky.
      const x=xmin+(xmax-xmin)*random(), z=zmin+(zmax-zmin)*random();
      const bottom=low-.18*random(), extent=(high-bottom)*(.8+.2*random());
      const phase=random(), speed=(window?3.8:4.3)+random()*1.8;
      const length=(window?.13:.16)+random()*(window?.14:.28);
      const halfWidth=(window?.0045:.0055)+random()*.0035;
      const lit=strength*(.44+.56*random());
      const first=positions.length/3;
      for(const [side,along] of [[-1,0],[1,0],[-1,1],[1,1]]) {
        positions.push(x,bottom,z); corners.push(side,along);
        motions.push(phase,speed,extent,length);
        styles.push(halfWidth,lit,window?1:0);
      }
      indices.push(first,first+1,first+2,first+2,first+1,first+3);
    }
  }
  // Larger banks are to the left and behind the house. The thin third bank
  // catches the cold light just beyond the same corner as the runoff.
  field(320,-7.0,-3.63,-4.4,4.30,-.09,7.55,.90);
  field(190,-4.3,4.65,-6.9,-4.12,-.09,7.95,.50);
  field(72,-5.18,-3.12,4.15,5.04,-.09,6.28,.74);
  // The harbor panorama is 0.67 units behind the sash. Flurries between the
  // actual outer eave and that backplate are visible through the real window.
  field(76,-3.99,-3.63,-.65,3.25,1.32,4.23,.76,true);

  const geometry=new THREE.BufferGeometry();
  for(const [name,values,size] of [
    ['position',positions,3], ['corner',corners,2],
    ['motion',motions,4], ['rainStyle',styles,3]
  ]) geometry.setAttribute(name,new THREE.Float32BufferAttribute(values,size));
  geometry.setIndex(indices);
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true,
    uniforms:{clock:{value:0},bufferHeight:{value:800}},
    vertexShader:`
      attribute vec2 corner;
      attribute vec4 motion;
      attribute vec3 rainStyle;
      uniform float clock;
      uniform float bufferHeight;
      varying vec2 vCorner;
      varying vec3 vWorld;
      varying float vAlpha;
      void main() {
        float phase=fract(motion.x+clock*motion.y/motion.z);
        vec3 down=vec3(-.225,-1.,.27);
        float fall=phase*motion.z;
        vec3 head=position+vec3(0.,motion.z,0.)+down*fall;
        vec3 point=head-down*(corner.y*motion.w);
        vec4 viewPoint=modelViewMatrix*vec4(point,1.);
        vec3 fallView=mat3(modelViewMatrix)*down;
        vec3 widthAxis=cross(fallView,normalize(-viewPoint.xyz));
        widthAxis/=max(.001,length(widthAxis));
        // Sample the narrow streak across a full pixel on distant/mobile
        // views. Otherwise MSAA resolves it as a string of flashing dots.
        float pixelSpan=-2.*viewPoint.z/(projectionMatrix[1][1]*bufferHeight);
        float radius=max(rainStyle.x,.91*pixelSpan);
        viewPoint.xyz+=widthAxis*radius*corner.x;
        vCorner=corner;
        vWorld=point;
        float light=exp(-.065*pow(point.x+4.3,2.)-.015*pow(point.z-2.,2.));
        vAlpha=rainStyle.y*(.44+.56*light)*(1.+.18*rainStyle.z)
              *smoothstep(0.,.06,phase)*(1.-smoothstep(.955,1.,phase));
        gl_Position=projectionMatrix*viewPoint;
      }`,
    fragmentShader:`
      varying vec2 vCorner;
      varying vec3 vWorld;
      varying float vAlpha;
      void main() {
        // The roof footprint stays dry at every viewing angle, even when the
        // photographer lifts the roof to look down into the rooms.
        if(max(abs(vWorld.x),abs(vWorld.z))<3.99 || vWorld.y<-.08) discard;
        float edge=1.-smoothstep(.16,1.,abs(vCorner.x));
        float taper=smoothstep(0.,.08,vCorner.y)*pow(1.-vCorner.y,.56);
        float alpha=edge*taper*vAlpha;
        vec3 silver=mix(vec3(.24,.40,.52),vec3(.62,.80,.91),vAlpha);
        gl_FragColor=vec4(silver,alpha);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Cold sidelight on wind-driven harbor rain';
  mesh.frustumCulled=false;
  const size=new THREE.Vector2();
  mesh.onBeforeRender=renderer=>{
    renderer.getDrawingBufferSize(size);
    material.uniforms.bufferHeight.value=size.y;
  };
  return mesh;
}

function gutterDrops(lampScatter) {
  const geometry=new THREE.SphereGeometry(1,9,8);
  // Pinch the upper shoulder so each falling drop has a rounded belly,
  // and the slow beads attached to the eave have a narrow neck.
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const y=pos.getY(i), waist=1-.58*Math.max(0,y);
    pos.setXYZ(i,pos.getX(i)*waist,y,pos.getZ(i)*waist);
  }
  geometry.computeVertexNormals();
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{
      lampScatter:{value:lampScatter},
      sashCenter:{value:new THREE.Vector3(...WORKSHOP_SASH.center)},
      sashRight:{value:new THREE.Vector3(...WORKSHOP_SASH.right)},
      sashNormal:{value:new THREE.Vector3(...WORKSHOP_SASH.normal)},
      sashSize:{value:new THREE.Vector2(WORKSHOP_SASH.width,WORKSHOP_SASH.height)}
    },
    vertexShader:`
      varying vec3 n;
      varying vec3 beadCenter;
      varying float beadHeight;
      void main() {
        mat4 bead=modelMatrix*instanceMatrix;
        mat3 basis=mat3(bead);
        vec3 inverseScale=1./vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        n=normalize(basis*(inverseScale*normal));
        beadCenter=bead[3].xyz;
        beadHeight=position.y;
        gl_Position=projectionMatrix*viewMatrix*bead*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D lampScatter;
      uniform vec3 sashCenter, sashRight, sashNormal;
      uniform vec2 sashSize;
      varying vec3 n;
      varying vec3 beadCenter;
      varying float beadHeight;
      float windowLight(vec3 ray) {
        float denom=dot(ray,sashNormal);
        float hit=dot(sashCenter-beadCenter,sashNormal)/max(abs(denom),.001)*sign(denom);
        vec3 onGlass=beadCenter+ray*hit-sashCenter;
        vec2 uv=vec2(dot(onGlass,sashRight),onGlass.y)/sashSize+.5;
        vec2 border=min(uv,1.-uv);
        vec2 mullion=abs(fract(uv*vec2(4.,2.)+.5)-.5);
        float pane=smoothstep(.00,.03,min(border.x,border.y))*
                   smoothstep(.018,.11,min(mullion.x,mullion.y))*step(.001,hit);
        float scatter=texture2D(lampScatter,clamp(uv,0.,1.)).r;
        return pane*(.09+.91*sqrt(scatter));
      }
      void main(){
        vec3 N=normalize(n);
        vec3 eye=normalize(cameraPosition-beadCenter);
        float facing=clamp(dot(N,eye),0.,1.);
        float rim=pow(1.-facing,2.);
        vec3 skyHalf=normalize(eye+vec3(-.61,.69,.49));
        float sky=pow(max(dot(N,skyHalf),0.),9.);
        // The curved belly transmits a small patch of the actual oil-lit sash.
        vec3 bent=normalize(mix(-eye,refract(-eye,N,1./1.333),.48));
        float amber=windowLight(bent);
        // Night sky makes a thin cool shoulder; concentrated lamp light
        // collects on the other flank. The middle still transmits the window.
        vec3 litFlank=normalize(eye*.42+vec3(-.25,-.92,.20));
        vec3 lampDirection=normalize(sashCenter-.19*sashSize.x*sashRight
                           -vec3(0.,.30*sashSize.y,0.)-beadCenter);
        vec3 halfLamp=eye+lampDirection;
        halfLamp/=max(length(halfLamp),.001);
        float warmRim=pow(max(dot(N,halfLamp),0.),5.);
        float caustic=.16+1.7*pow(max(dot(N,litFlank),0.),1.7)+.75*warmRim;
        // At the wider shoulder a single facet catches the finite window.
        // This glint fades across a mullion and vanishes below the sill.
        float shoulderHeight=(beadHeight+.10)/.38;
        float shoulder=exp(-shoulderHeight*shoulderHeight);
        vec3 glintDirection=normalize(halfLamp+.38*eye);
        float gold=windowLight(-eye)*shoulder*pow(max(dot(N,glintDirection),0.),10.);
        vec3 color=vec3(.038,.076,.105)+(.30*rim+.96*sky)*vec3(.62,.79,.95)
                 +amber*caustic*vec3(1.50,.68,.225)+gold*vec3(2.15,1.52,.88);
        float alpha=clamp(.31+.36*rim+.36*sky+.44*amber+.45*gold,0.,.94);
        gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }`
  });
  const maxAirborne=stream=>Math.ceil(stream.flight/stream.period);
  const count=EAVE_STREAMS.reduce((n,s)=>n+4+2*maxAirborne(s),0);
  const mesh=new THREE.InstancedMesh(geometry,material,count);
  mesh.name='Beads leaving the three outer tile mouths';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  const dummy=new THREE.Object3D();
  function update(time) {
    let index=0;
    function bead(x,y,z,width,height,lean=0) {
      dummy.position.set(x,y,z);
      dummy.scale.set(width,height,width);
      dummy.rotation.z=lean;
      dummy.updateMatrix();
      mesh.setMatrixAt(index++,dummy.matrix);
    }
    for(const stream of EAVE_STREAMS) {
      const sinceRelease=modulo(rainClock(time)-stream.offset,stream.period);
      const fullness=.29+.71*sinceRelease/stream.period;
      const radius=.009+.010*stream.flow;
      // A wet tile lip carries a neck as the hanging bead swells. It breaks
      // away and reforms each cycle before the next drop is released.
      const neck=.014+.041*stream.flow*Math.pow(fullness,2.);
      bead(stream.x,eaveY-neck,eaveZ,radius*(.46+.54*fullness),neck);
      for(let j=0;j<maxAirborne(stream);j++) {
        const travel=(sinceRelease+j*stream.period)/stream.flight;
        if(travel>=1) continue;
        const descent=.07*travel+.93*travel*travel;
        const y=THREE.MathUtils.lerp(eaveY-.15*stream.flow,paverY,descent);
        const z=THREE.MathUtils.lerp(eaveZ,stream.z,travel*travel);
        // The slower tile mouth pools a larger bead between releases.
        const gathered=THREE.MathUtils.smoothstep(stream.period, .72, 1.37);
        const width=radius*(.91-.13*travel)+.010*gathered;
        const height=.019+stream.flow*(.018+.015*travel);
        bead(stream.x,y,z,width,height+gathered*(.017+.018*travel));
        // Surface tension leaves a separate, smaller satellite behind the
        // main strand. It merges at the top and goes below pixel size at impact.
        if(stream.flow>.8 && travel>.20 && travel<.89) {
          const gap=.13+.15*travel;
          bead(stream.x-.006,y+gap,z-.017,width*.56,.038+.013*travel);
        }
      }
      const age=eaveImpactAge(time,stream);
      for(let j=0;j<3;j++) {
        const duration=[.24,.28,.18][j], hop=age/duration;
        if(hop>=1)continue;
        const dx=[-.15,.12,.055][j]*hop*stream.flow;
        const dz=[.065,.115,-.10][j]*hop*stream.flow;
        const h=[.13,.16,.08][j]*4*hop*(1-hop);
        const width=(.014+.007*stream.flow)*(1-.38*hop);
        bead(stream.x+dx,paverY+.014+h,stream.z+dz,width,width*(1.3+.37*hop),dx*2.8);
      }
    }
    mesh.count=index;
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,update};
}

export function buildHarborRain(parent, {localVeil=true,lampScatter=null}={}) {
  const group=new THREE.Group(), veil=localVeil ? rainVeil() : null, drops=gutterDrops(lampScatter);
  group.name='Harbor precipitation';
  for(const mesh of [veil,drops.mesh].filter(Boolean)) {
    mesh.raycast=()=>{};
    mesh.userData.pickThrough=true;
    group.add(mesh);
  }
  parent.add(group);
  function update(time=0,weather='rain',roofSeated=1) {
    group.visible=weather==='rain';
    if(!group.visible) return;
    if(veil) veil.material.uniforms.clock.value=rainClock(time);
    drops.mesh.visible=roofSeated>.5;
    if(drops.mesh.visible) drops.update(time);
  }
  update();
  return {group,update};
}
