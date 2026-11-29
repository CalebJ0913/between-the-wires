import * as THREE from './vendor/three.module.js';
import { EAVE_STREAMS, eaveImpactAge } from './harbor-rain.js?v=layered-rain-1';
import { WORKSHOP_SASH } from './harbor-window.js?v=sash-water-1';

// A narrow, independent stone apron outside the timber case. Its top sits
// below the two gilt dates and at the same level as the eave-drop contact.
const surface = -0.09;
const front = {left:-4.74, back:3.93, edge:5.37};

// Low spots in the same three courses of stone, in metres. One collects the
// frequent corner drips; the other is crossed by the mirror image of the sash.
const apronBasins = [
  [-3.27,4.34,1.54,.91],
  [.38,4.71,1.86,.99]
];

function slateCourses() {
  const positions = [], facets = [], variations = [], edges = [];
  const bounds = new THREE.Vector4();
  let seed = 4982;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function triangle(a, b, c, exposure, tint) {
    positions.push(...a, ...b, ...c);
    facets.push(exposure, exposure, exposure);
    variations.push(tint, tint, tint);
    for (const [x,,z] of [a,b,c]) {
      edges.push(x-bounds.x, bounds.z-x, z-bounds.y, bounds.w-z);
    }
  }
  function stone(x0, x1, z0, z1) {
    const joint = .006;
    x0 += joint; x1 -= joint; z0 += joint; z1 -= joint;
    bounds.set(x0,z0,x1,z1);
    const centreX = (x0+x1)/2, centreZ = (z0+z1)/2;
    const clip = Array.from({length:4}, () => .014 + random()*.045);
    const outline = [
      [x0+clip[0],z0],[x0,z0+clip[0]],[x0,z1-clip[1]],[x0+clip[1],z1],
      [x1-clip[2],z1],[x1,z1-clip[2]],[x1,z0+clip[3]],[x1-clip[3],z0]
    ];
    const top = surface - .002 + random()*.004;
    const tint = random();
    const lip = .009 + random()*.009;
    const inset = outline.map(([x,z]) => [
      x + (centreX-x)*lip*2/(x1-x0), top,
      z + (centreZ-z)*lip*2/(z1-z0)
    ]);
    const rim = outline.map(([x,z]) => [x,top-.014-random()*.005,z]);
    const toe = outline.map(([x,z]) => [x,-.174,z]);
    for (let i=0;i<outline.length;i++) {
      const j=(i+1)%outline.length;
      triangle([centreX,top,centreZ], inset[i], inset[j], 1, tint);
      const direction = new THREE.Vector2(rim[j][0]-rim[i][0],rim[j][2]-rim[i][2]).normalize();
      const bevel = .60 + .18 * direction.x - .12 * direction.y;
      triangle(inset[i],rim[i],rim[j],bevel,tint);
      triangle(inset[i],rim[j],inset[j],bevel,tint);
      triangle(rim[i],toe[i],toe[j],.12,tint);
      triangle(rim[i],toe[j],rim[j],.12,tint);
    }
  }
  // Stagger the front courses and give the short returns the same bond.
  function course(start,end,place,row) {
    let cursor = start, first = true;
    while (cursor < end - .02) {
      let length = first && row%2 ? .54 : .84 + random()*.57;
      if (end-cursor-length < .39) length = end-cursor;
      place(cursor,cursor+length);
      cursor += length;
      first = false;
    }
  }
  const girds = [front.back,4.42,4.88,front.edge];
  const stops = [3.40,1.84,1.72];
  for (let row=0;row<girds.length-1;row++) {
    course(front.left, stops[row], (a,b)=>stone(a,b,girds[row],girds[row+1]), row);
  }
  for (let row=0;row<2;row++) {
    const side = [front.left, -4.30, -3.93];
    course(-3.95,front.back,(a,b)=>stone(side[row],side[row+1],a,b),row);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('facet',new THREE.Float32BufferAttribute(facets,1));
  geometry.setAttribute('variation',new THREE.Float32BufferAttribute(variations,1));
  geometry.setAttribute('stoneEdges',new THREE.Float32BufferAttribute(edges,4));
  return geometry;
}

const vertexShader = `
  attribute float facet;
  attribute float variation;
  attribute vec4 stoneEdges;
  varying vec4 edgeDistances;
  varying vec3 world;
  varying float faceLight;
  varying float stoneTint;
  void main() {
    world = (modelMatrix * vec4(position,1.)).xyz;
    faceLight = facet;
    stoneTint = variation;
    edgeDistances = stoneEdges;
    gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
  }
`;

const fragmentShader = `
  uniform vec4 basins[2];
  uniform sampler2D lampScatter;
  varying vec4 edgeDistances;
  uniform vec2 impacts[3];
  uniform vec3 ages;
  uniform vec3 periods;
  uniform float eaves;
  uniform float raining;
  uniform vec3 sashCenter;
  uniform vec3 sashRight;
  uniform vec3 sashNormal;
  uniform vec2 sashSize;
  varying vec3 world;
  varying float faceLight;
  varying float stoneTint;
  float hash(vec2 p) {
    vec3 h = fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    h += dot(h,h.yzx+19.19);
    return fract((h.x+h.y)*h.z);
  }
  float noise(vec2 p) {
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  // A radial wave packet, with a smooth front and damped trailing waves.
  // Return the actual surface slope. The same slope samples the sky and the
  // reflected sash; painting a bright contour here would leave panes undisturbed.
  vec2 waterSlope(vec2 delta, float age) {
    float r=length(delta), behind=age*1.13-r;
    float envelope=smoothstep(-.033,.025,behind)*exp(-max(behind,0.)*6.6)
                 *(1.-smoothstep(.32,.98,r))*smoothstep(.008,.08,age);
    return delta/max(r,.015) * cos(behind*36.) * envelope;
  }
  float panel(vec2 uv) {
    vec2 edge=min(uv,1.-uv);
    vec2 aa=max(fwidth(uv)*.68,vec2(.012));
    return smoothstep(-aa.x,aa.x,edge.x)*smoothstep(-aa.y,aa.y,edge.y);
  }
  float sash(vec2 uv) {
    vec2 bars=abs(fract(uv*vec2(4.,2.)+.5)-.5);
    vec2 aa=clamp(fwidth(uv)*vec2(3.,1.6),vec2(.012),vec2(.12));
    vec2 glass=smoothstep(vec2(.060,.062)-aa,vec2(.060,.062)+aa,bars);
    return panel(uv)*glass.x*glass.y;
  }
  void main() {
    vec2 p=world.xz;
    vec2 grainAxis=vec2(p.x+p.y*.34, p.y-p.x*.19);
    float fissure=noise(grainAxis*vec2(4.6,28.));
    float grain=noise(grainAxis*vec2(14.,63.));
    float mass=noise(p*2.1);
    float strata=smoothstep(.46,.85,fissure)*(.30+.70*grain);
    vec3 slate=mix(vec3(.014,.022,.028),vec3(.053,.066,.074),
                   .29*stoneTint+.43*mass+.15*strata);
    slate*=.66+.35*faceLight;
    float radius=min(length((p-basins[0].xy)/basins[0].zw),
                     length((p-basins[1].xy)/basins[1].zw));
    float depth=.83-radius+.34*(mass-.5)+.105*(fissure-.5);
    float depression=smoothstep(-.16,.16,depth);
    float edge=min(min(edgeDistances.x,edgeDistances.y),min(edgeDistances.z,edgeDistances.w));
    float meniscus=smoothstep(.008,.045+.017*(mass-.5),edge);
    // The same small ridges that catch light in dry slate break through the
    // shallower film. Deeper patches retain a quiet, readable reflection.
    float ridge=smoothstep(.58,.83,fissure)*(.40+.60*grain);
    float clearFilm=1.-ridge*mix(.73,.38,smoothstep(.08,.64,depth));
    float water=depression*mix(.66,.99,raining)*meniscus*clearFilm;
    float tideLine=exp(-abs(depth)*27.);
    float top=smoothstep(.83,.98,faceLight);
    vec2 wave=vec2(0.);
    for(int i=0;i<3;i++) {
      wave+=waterSlope(p-impacts[i],ages[i]);
      wave+=waterSlope(p-impacts[i],ages[i]+periods[i]);
    }
    wave*=eaves*raining;
    vec3 eyeDir=normalize(cameraPosition-world);
    vec2 coldSlope=vec2(fissure-.50,grain-.50);
    vec2 slope=coldSlope*mix(.030,.0038,water)+wave*.048;
    // Both the quiet surface and each passing wave sample the physical sash.
    // Stone edges and the pool boundary stay fixed as the reflected ray moves.
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 ray=reflect(-eyeDir,N);
    float denom=dot(ray,sashNormal);
    float hit=dot(sashCenter-world,sashNormal)/(abs(denom)<.001?(denom<0.?-.001:.001):denom);
    vec3 onGlass=world+hit*ray-sashCenter;
    vec2 actual=vec2(dot(onGlass,sashRight)/sashSize.x,onGlass.y/sashSize.y)+.5;
    // Check whether the reflected ray clears the front or side of the raised
    // workshop floor before it can reach the sash. The top extends 3.70 m
    // on either side of the origin, matching the floorboards and tilework.
    vec2 atDeck=p+ray.xz*((.415-world.y)/max(ray.y,.001));
    float deckClear=smoothstep(3.64,3.76,max(abs(atDeck.x),abs(atDeck.y)));
    float aperture=step(.001,hit)*sash(actual)*deckClear;
    float catspaw=noise(vec2(p.x*3.5+p.y*2.,p.y*17.));
    float film=smoothstep(-.10,.23,depth+.18*(fissure-.5));
    float scatter=texture2D(lampScatter,clamp(actual,0.,1.)).r;
    float lowerLights=(1.-smoothstep(.34,.84,actual.y))*
                       (1.-smoothstep(.14,.68,abs(actual.x-.31)));
    float lowAngle=1.-eyeDir.y;
    // Darker wet stone, cool sky reflections, then warm panes in the water.
    vec3 wetStone=slate*mix(1.03,.34,water);
    float sky=clamp(.31 + 1.8*slope.x-2.3*slope.y + .14*strata,0.,1.);
    vec3 color=wetStone+top*(.14+.86*water)*sky*vec3(.033,.060,.090);
    vec3 pane=vec3(.020,.028,.035)+lowerLights*vec3(.24,.102,.030)
             +scatter*vec3(.46,.212,.066);
    color+=aperture*top*water*film*(.70+.30*catspaw)*(.36+.57*lowAngle)*pane;
    color+=top*tideLine*(.28+.72*catspaw)*vec3(.014,.022,.030);
    // A wave flank facing the brightest strip of harbor sky catches its
    // silver-blue image. The opposite flank sees the dark headland.
    float horizon=dot(wave,normalize(vec2(-.68,1.)));
    float crest=smoothstep(.075,.62,horizon);
    float trough=smoothstep(.20,.85,-horizon);
    color+=top*water*(crest*(.57+.43*lowAngle)*vec3(.094,.139,.171)
                   -trough*vec3(.008,.014,.020));
    // Chisel-cut edges catch the harbor sky even between pools.
    float bevel=smoothstep(.30,.52,faceLight)*(1.-smoothstep(.83,.98,faceLight));
    color+=bevel*(.43+fissure*.43)*vec3(.019,.029,.038);
    float contact=1.-smoothstep(.015,.20,max(p.y-3.93,-3.93-p.x));
    color*=1.-.27*contact;
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createQuayStones(parent,lampScatter) {
  const uniforms = {
    basins:{value:apronBasins.map(b=>new THREE.Vector4(...b))},
    lampScatter:{value:lampScatter},
    impacts:{value:EAVE_STREAMS.map(stream=>new THREE.Vector2(stream.x,stream.z))},
    ages:{value:new THREE.Vector3()},
    periods:{value:new THREE.Vector3(...EAVE_STREAMS.map(stream=>stream.period))},
    eaves:{value:1},
    raining:{value:1},
    sashCenter:{value:new THREE.Vector3(...WORKSHOP_SASH.center)},
    sashRight:{value:new THREE.Vector3(...WORKSHOP_SASH.right)},
    sashNormal:{value:new THREE.Vector3(...WORKSHOP_SASH.normal)},
    sashSize:{value:new THREE.Vector2(WORKSHOP_SASH.width,WORKSHOP_SASH.height)}
  };
  const slabs=new THREE.Mesh(slateCourses(),new THREE.ShaderMaterial({
    uniforms,vertexShader,fragmentShader
  }));
  slabs.name='Wet harbor flagstones and reflected sash';
  slabs.userData.pickThrough=true;
  slabs.raycast=()=>{};
  parent.add(slabs);
  return function updateQuay(weather,time,eaveVisibility=1) {
    uniforms.raining.value=weather==='rain' ? 1 : 0;
    uniforms.eaves.value=eaveVisibility;
    for(let i=0;i<EAVE_STREAMS.length;i++) {
      uniforms.ages.value.setComponent(i,eaveImpactAge(time,EAVE_STREAMS[i]));
    }
  };
}
