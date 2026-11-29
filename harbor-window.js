import * as THREE from './vendor/three.module.js';

const width=2.80, height=2.15;
export const WORKSHOP_SASH = {
  center:[-3.53,2.75,1.4], right:[0,0,-1], normal:[1,0,0], width, height
};

// The oil reservoir stands behind the lower part of the sash. A trace of
// condensation scatters its light at the shaded edges of the old glass.
// Keep this in the pane material so side views can see the actual workroom.
function makePaneGlass() {
  const film = document.createElement('canvas');
  film.width=384;film.height=256;
  const ctx=film.getContext('2d'), pixels=ctx.createImageData(film.width,film.height);
  const condensation=document.createElement('canvas');
  condensation.width=film.width;condensation.height=film.height;
  const mist=condensation.getContext('2d'), densityPixels=mist.createImageData(film.width,film.height);
  let seed=1291;
  for(let y=0;y<film.height;y++) for(let x=0;x<film.width;x++) {
    const u=(x+.5)/film.width, v=1-(y+.5)/film.height;
    // The wick projects into the lower row. Fine droplets also cling along
    // the lower meeting rail. Upper panes keep the previous clear daylight tint.
    const bulb=Math.exp(-(((u-.31)/.235)**2+((v-.20)/.29)**2));
    const lowEdge=Math.exp(-(((u-.26)/.29)**2+((v-.085)/.135)**2));
    const light=Math.min(1,.91*bulb+.17*lowEdge)*(1-THREE.MathUtils.smoothstep(v,.42,.62));
    const paneX=Math.abs((u*4)%1-.5)*2, paneY=Math.abs((v*2)%1-.5)*2;
    const border=Math.max(paneX**13,paneY**11);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const density=(.75+.20*border+.05*seed/4294967296)*light;
    const i=(y*film.width+x)*4;
    const glow=Math.round(255*density), cover=Math.round(255*(.42+.58*density));
    pixels.data.set([glow,glow,glow,255],i);
    densityPixels.data.set([cover,cover,cover,255],i);
  }
  ctx.putImageData(pixels,0,0);
  mist.putImageData(densityPixels,0,0);
  const map=new THREE.CanvasTexture(film);map.colorSpace=THREE.SRGBColorSpace;
  const alphaMap=new THREE.CanvasTexture(condensation);
  return new THREE.MeshPhysicalMaterial({
    name:'Thin rippled sash glass with oil-light scatter',
    color:0xabbfbd, transparent:true, opacity:.32, alphaMap, depthWrite:false,
    roughness:.19, metalness:0, ior:1.51, emissive:0xffa04f,
    emissiveMap:map, emissiveIntensity:1.65, clearcoat:.68, clearcoatRoughness:.10,
    side:THREE.DoubleSide,forceSinglePass:true
  });
}

// The bead and its narrow wake occupy a single small patch on the glass.
// The shaded rim and offset sky glint remain readable over either sky or water.
function makeTravelingDrop(quad) {
  const material=new THREE.ShaderMaterial({
    uniforms:{strength:{value:0}},
    transparent:true, depthWrite:false, toneMapped:false,
    vertexShader:`
      varying vec2 paneUv;
      void main() {
        paneUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`
      uniform float strength;
      varying vec2 paneUv;
      void main() {
        float y=paneUv.y;
        float center=.5+.035*sin((y-.2)*5.0);
        vec2 bead=vec2((paneUv.x-center)/(.29-.08*smoothstep(.17,.37,y)), (y-.21)/.14);
        float radius=length(bead);
        float body=1.0-smoothstep(.86,1.0,radius);
        float rim=smoothstep(.55,.92,radius);
        float glint=1.0-smoothstep(.03,.43,length(bead-vec2(-.36,.33)));
        float wake=(1.0-smoothstep(.015,.073,abs(paneUv.x-center)))
                  *smoothstep(.26,.4,y)*(1.0-smoothstep(.43,.96,y));
        vec3 color=mix(vec3(.022,.043,.051),vec3(.40,.57,.60),max(glint,rim*.62+wake*.55));
        gl_FragColor=vec4(color,strength*(body*(.36+.27*rim+.52*glint)+.22*wake));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(quad,material);
  mesh.name='Sliding raindrop on workshop glass';
  mesh.scale.set(.071,.205,1);
  mesh.position.z=.004;
  mesh.renderOrder=1;
  mesh.visible=false;
  mesh.raycast=()=>{};
  mesh.userData.pickThrough=true;
  return mesh;
}

export function buildHarborWindow(walls,box,mats,art,createClearingLayers) {
  const frame=new THREE.Group();
  frame.name='Workshop harbor window';
  frame.position.fromArray(WORKSHOP_SASH.center);
  frame.rotation.y=Math.PI/2;
  walls.add(frame);

  // The old sash is the front plane. The sill projects into the room and the
  // narrow head casing closes the gap between the sash and the plaster.
  for(let i=0;i<5;i++)box(frame,.045,2.20,.04,-1.4+i*.70,0,.03,mats.edge);
  for(const y of [-1.05,0,1.05])box(frame,2.85,.045,.04,0,y,.03,mats.edge);
  box(frame,2.90,.13,.12,0,1.116,.015,mats.edge);
  for(const side of [-1,1])box(frame,.045,2.15,.125,side*1.417,0,-.012,mats.wood);
  const sill=box(frame,3,.105,.395,0,-1.113,.115,mats.wood);
  sill.name='Window sill';
  box(frame,2.94,.046,.075,0,-1.177,.25,mats.edge);

  const quad=new THREE.PlaneGeometry(1,1);
  function surface(name,map,color,transparent) {
    const material=new THREE.MeshBasicMaterial({map,color,transparent,depthWrite:!transparent,fog:false,toneMapped:false});
    const mesh=new THREE.Mesh(quad,material);
    mesh.name=name;
    // Scenery outside the room must never intercept an archive click or a label ray.
    mesh.userData.pickThrough=true;
    mesh.raycast=()=>{};
    frame.add(mesh);
    return mesh;
  }
  const distance=art.distance && surface('Distant quay and lanterns',art.distance,0xb7c3cc,false);
  const rigging=art.rigging && surface('Near ship rigging',art.rigging,0xb7c3cc,true);
  const glass=surface('Rain on workshop glass',art.glass,0xc6d4d6,true);
  glass.scale.set(width,height,1);
  glass.material.side=THREE.DoubleSide;
  glass.material.forceSinglePass=true;
  glass.position.z=.004;
  const drop=makeTravelingDrop(quad);
  drop.position.z=.009;
  frame.add(drop);

  // One physical film is shared by inside and outside views. The exterior
  // can see desks and their lamps through it, including at grazing angles.
  const pane=new THREE.Mesh(quad,makePaneGlass());
  pane.name='Workshop sash / clear lamp-lit panes';
  pane.scale.copy(glass.scale);
  pane.position.z=-.004;
  pane.userData.pickThrough=true;
  pane.raycast=()=>{};
  frame.add(pane);

  const layers=distance ? [
    {mesh:distance,depth:.67,artWidth:5.20,artHeight:2.96,centerX:.58,centerY:-.23},
    {mesh:rigging,depth:.25,artWidth:4.15,artHeight:2.55,centerX:.24,centerY:-.17}
  ] : [];
  let weather='rain', clearing;
  function setWeather(next) {
    if(next===weather || !['rain','clearing'].includes(next))return;
    if(next==='clearing' && !clearing)clearing=createClearingLayers();
    const incoming=next==='rain' ? art : clearing;
    // The replacement image looks through exactly the same sash, even when
    // OrbitControls has stopped and update() will reuse the last camera pose.
    if(distance) {
      const oldMap=distance.material.map;
      incoming.distance.repeat.copy(oldMap.repeat);
      incoming.distance.offset.copy(oldMap.offset);
      distance.material.map=incoming.distance;
    }
    glass.material.map=incoming.glass;
    drop.visible=false;
    weather=next;
  }
  const tracks=[-.38,.32,-.25];
  function updateDrop(time,inside) {
    const elapsed=time-2;
    const fraction=(elapsed%13)/3.1;
    drop.visible=weather==='rain' && inside && elapsed>=0 && fraction<1;
    if(!drop.visible)return;
    const track=tracks[Math.floor(elapsed/13)%tracks.length];
    const travel=fraction*(.34+.66*fraction);
    drop.position.x=track+.018*Math.sin(3.2*travel)+.012*travel;
    drop.position.y=-.17-.68*travel;
    drop.material.uniforms.strength.value=THREE.MathUtils.smoothstep(fraction,0,.12)
      *(1-THREE.MathUtils.smoothstep(fraction,.84,1));
  }
  const eye=new THREE.Vector3(),lastEye=new THREE.Vector3(Infinity,Infinity,Infinity);
  function update(camera,time=0) {
    if(!frame.visible){drop.visible=false;return;}
    frame.worldToLocal(camera.getWorldPosition(eye));
    const inside=eye.z>.012*eye.length();
    updateDrop(time,inside);
    if(lastEye.equals(eye))return;
    lastEye.copy(eye);
    const facing=Math.min(1,Math.abs(eye.z)/eye.length());
    // Old window glass retains a weak reflection face-on; at grazing angle
    // the sky is stronger, but looking through still reveals the interior.
    pane.material.opacity=.32+.25*(1-facing)**4;
    glass.material.opacity=weather==='rain' ? (inside?.70:.54) : .16;
    for(const layer of layers) {
      const {mesh,depth,artWidth,artHeight,centerX,centerY}=layer;
      const map=mesh.material.map;
      mesh.visible=inside;
      if(!inside)continue;
      // Intersect rays from the eye through the four sash corners with this
      // actual depth plane. Draw only that rectangle. Its UVs refer to the
      // stationary artwork, so the rigging and shore move past one another.
      const slope=depth/eye.z, scale=1+slope;
      const x=-eye.x*slope, y=-eye.y*slope;
      const w=width*scale, h=height*scale;
      mesh.position.set(x,y,-depth);
      mesh.scale.set(w,h,1);
      map.repeat.set(w/artWidth,h/artHeight);
      map.offset.set(.5+(x-centerX-w/2)/artWidth,.5+(y-centerY-h/2)/artHeight);
    }
  }
  return {frame,update,setWeather,lampScatter:pane.material.emissiveMap};
}
