import * as THREE from 'three';

const waterLevel = -.98;
const palette = new THREE.ShaderMaterial({
  vertexColors:true,side:THREE.DoubleSide,toneMapped:false,
  uniforms:{haze:{value:new THREE.Color(0x263b46)}},
  vertexShader:`
    uniform vec3 haze;
    varying vec3 pigment;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      pigment=mix(color,haze,.42*smoothstep(30.,78.,-eye.z));
      gl_Position=projectionMatrix*eye;
    }`,
  fragmentShader:`
    varying vec3 pigment;
    void main(){
      gl_FragColor=vec4(pigment,1.);
      #include <colorspace_fragment>
    }`
});

// Bake the soft skylight into the small silhouettes. Each cluster draws once
// and contributes neither a light nor a shadow to the archival objects.
function facets() {
  const positions = [], colors = [];
  const color = new THREE.Color();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const sky = new THREE.Vector3(-.36, .85, .45).normalize();
  function triangle(p, q, r, tint) {
    a.fromArray(p); b.fromArray(q).sub(a); c.fromArray(r).sub(a);
    const light = Math.abs(b.cross(c).normalize().dot(sky));
    color.setHex(tint).multiplyScalar(.76 + .24 * light);
    positions.push(...p, ...q, ...r);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  function quad(p, q, r, s, tint) {
    triangle(p, q, r, tint); triangle(p, r, s, tint);
  }
  function block(x, y, z, w, h, d, tint) {
    const left = x-w/2, right = x+w/2, foot = y-h/2, top = y+h/2, back = z-d/2, front = z+d/2;
    const lo = [[left,foot,front],[right,foot,front],[right,foot,back],[left,foot,back]];
    const hi = lo.map(([px,,pz]) => [px,top,pz]);
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4;
      quad(lo[i], lo[j], hi[j], hi[i], tint);
    }
    quad(...hi, tint);
  }
  function mesh(name) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    const result = new THREE.Mesh(geo, palette);
    result.name = name;
    return result;
  }
  return {triangle,quad,block,mesh};
}

function roofHouse(batch, {x,z,width,depth,eave,rise,hip=0,litBay=-1}) {
  const foot = waterLevel-.035;
  const halfWidth = width/2+.24, halfDepth = depth/2+.23;
  batch.block(x,(foot+eave)/2,z,width,eave-foot,depth,0x293b45);
  function tileEnd(t, slope, side) {
    const flare = (.12 + .06*slope)*Math.pow(Math.abs(t),5);
    return [x+t*(halfWidth-hip*(1-slope)),eave+rise*Math.pow(1-slope,1.35)+flare,z+side*slope*halfDepth];
  }
  const stations = [-1,-.83,0,.83,1];
  for (const side of [-1,1]) {
    for (let i = 1; i < stations.length; i++) {
      const u=stations[i-1], v=stations[i];
      for (const [top,bottom] of [[0,.46],[.46,1]]) {
        batch.quad(tileEnd(u,top,side),tileEnd(v,top,side),tileEnd(v,bottom,side),tileEnd(u,bottom,side),
          side===1 ? 0x3a4f59 : 0x293d48);
      }
      const p=tileEnd(u,1,side), q=tileEnd(v,1,side);
      batch.quad(p,q,[q[0],q[1]-.12,q[2]],[p[0],p[1]-.12,p[2]],0x1e333f);
    }
  }
  for (const end of [-1,1]) {
    const ridge=tileEnd(end,0,1), front=tileEnd(end,.46,1), back=tileEnd(end,.46,-1);
    batch.triangle(ridge,front,back,hip ? 0x324853 : 0x3b4b53);
    batch.quad(front,tileEnd(end,1,1),tileEnd(end,1,-1),back,hip ? 0x2e424e : 0x354650);
  }
  for (let i=1; i<stations.length; i++) {
    const p=tileEnd(stations[i-1],0,1), q=tileEnd(stations[i],0,1);
    for (const side of [-1,1]) {
      batch.quad([p[0],p[1],z+side*.10],[q[0],q[1],z+side*.10],
        [q[0],q[1]+.10,z],[p[0],p[1]+.10,z],0x40535c);
    }
  }
  batch.block(x,eave-.22,z+depth/2+.02,width,.09,.09,0x1e323b);
  const bays = Math.max(2, Math.round(width/1.6));
  for (let i=0; i<bays; i++) {
    const px=x+width*((i+.5)/bays-.5), face=z+depth/2+.015;
    batch.block(px,eave-.65,face,.50,.65,.035,0x243943);
    if (i===litBay) {
      batch.block(px-.1,eave-.65,face+.026,.14,.45,.02,0x5f584c);
      batch.block(px+.1,eave-.65,face+.026,.14,.45,.02,0x534e42);
    }
  }
}

function roofCluster(name, position, yaw, houses) {
  const b=facets();
  houses.forEach(house=>roofHouse(b,house));
  const result=b.mesh(name);
  result.position.set(...position); result.rotation.y=yaw;
  return result;
}

function coveredBoat() {
  const b=facets(), halfLength=2.12;
  function plank(t, level, side) {
    const breadth=.54*(.055+.945*Math.pow(Math.max(0,1-t*t),.66));
    const sheer=.20*Math.pow(t,4)+.035*t;
    return [t*halfLength,sheer+level*.105-.07,side*breadth*(.38+level*.205)];
  }
  for (let i=0;i<20;i++) {
    const u=i/10-1, v=(i+1)/10-1;
    for (const side of [-1,1]) {
      for (let j=0;j<3;j++) b.quad(plank(u,j,side),plank(v,j,side),plank(v,j+1,side),plank(u,j+1,side),
        [0x10202a,0x192d35,0x2b3d40][j]);
      const p=plank(u,3,side), q=plank(v,3,side);
      b.quad(p,q,[q[0],q[1]+.027,q[2]*.92],[p[0],p[1]+.027,p[2]*.92],0x49514d);
    }
    b.quad(plank(u,2,-1),plank(v,2,-1),plank(v,2,1),plank(u,2,1),0x263438);
  }
  for (const t of [-1,1]) b.quad(plank(t,0,-1),plank(t,0,1),plank(t,3,1),plank(t,3,-1),0x24343a);
  for (const x of [-1.38,.84,1.42]) b.block(x,.243,0,.15,.047,.75,0x414a47);

  // A shallow woven awning and three narrow hoops leave both ends open.
  function hoop(x, angle, rim=0) {
    return [x,.235+(.39+rim)*Math.sin(angle),(.49+rim)*Math.cos(angle)];
  }
  for (let j=0;j<12;j++) {
    const a=Math.PI*j/12, c=Math.PI*(j+1)/12;
    b.quad(hoop(-.96,a),hoop(.39,a),hoop(.39,c),hoop(-.96,c),j<5 ? 0x455050 : 0x314249);
    for (const x of [-.96,-.27,.36]) b.quad(hoop(x,a,.014),hoop(x+.034,a,.014),
      hoop(x+.034,c,.014),hoop(x,c,.014),0x495454);
  }
  const boat=b.mesh('Low covered boat');
  boat.position.set(-11.40,waterLevel,.10); boat.rotation.y=.66;
  return boat;
}

// Shared ripples break up both the water sheen and the reflected hull. Sample
// in world space so the short highlights keep their place when the lens moves.
const waterPattern=`
  float waterHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float riverNoise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(waterHash(i),waterHash(i+vec2(1.,0.)),f.x),
               mix(waterHash(i+vec2(0.,1.)),waterHash(i+vec2(1.,1.)),f.x),f.y);
  }
  float crest(vec2 p) {
    vec2 q=mat2(.91,.42,-.42,.91)*p;
    float phase=q.y*15.6+4.2*riverNoise(q*vec2(.98,2.43))+.64*sin(q.x*.64+q.y*.81);
    float gust=smoothstep(.42,.84,riverNoise(q*vec2(1.39,3.78)+6.2));
    return smoothstep(.54,.96,cos(phase))*gust*(1.-smoothstep(.55,2.6,fwidth(phase)));
  }
  float landAt(vec2 p){
    // An open reach of river; the opposite bank thins into haze at both ends.
    if (length(p)<36.) return 0.;
    float a=atan(-p.x,-p.y);
    float edge=39.3+1.28*sin(a*7.)+.56*sin(a*13.4);
    float ends=smoothstep(-.49,-.10,a)*(1.-smoothstep(1.64,1.98,a));
    return ends*smoothstep(edge-.38,edge+.60,length(p));
  }
`;

function riverTone() {
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{deep:{value:new THREE.Color(0x142a35)},ripple:{value:new THREE.Color(0x344b54)},
      haze:{value:new THREE.Color(0x2d424c)},land:{value:new THREE.Color(0x213640)}},
    vertexShader:`
      varying vec2 river;
      void main() {
        vec4 world=modelMatrix*vec4(position,1.);
        river=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform vec3 deep,ripple,haze,land;
      varying vec2 river;
      ${waterPattern}
      void main() {
        float bankside=dot(river,vec2(-.78,-.626))+.8*sin(river.y*.25);
        float band=smoothstep(2.2,8.,bankside);
        float margin=smoothstep(4.1,8.,max(abs(river.x),abs(river.y)));
        float radius=length(river);
        float envelope=margin*(.11+.86*band)*(1.-smoothstep(47.,83.,radius));
        float shine=.03+.11*riverNoise(river*.40)+.36*crest(river);
        vec3 surface=mix(deep,ripple,shine);
        surface=mix(surface,haze,.75*smoothstep(15.,51.,radius));
        surface=mix(surface,land,landAt(river)*.82);
        gl_FragColor=vec4(surface,envelope);
        #include <colorspace_fragment>
      }`
  });
  const water=new THREE.Mesh(new THREE.PlaneGeometry(172,172),mat);
  water.name='Water beneath the distant bank';
  water.rotation.x=-Math.PI/2; water.position.y=waterLevel; water.renderOrder=-3;
  return water;
}

function reflectionMaterial(){
  return new THREE.ShaderMaterial({
    vertexColors:true,side:THREE.DoubleSide,forceSinglePass:true,
    transparent:true,depthWrite:false,toneMapped:false,uniforms:{waterY:{value:waterLevel}},
    vertexShader:`
      varying vec3 mirrored,ink;
      void main(){
        mirrored=(modelMatrix*vec4(position,1.)).xyz;
        ink=color;
        gl_Position=projectionMatrix*viewMatrix*vec4(mirrored,1.);
      }`,
    fragmentShader:`
      uniform float waterY;
      varying vec3 mirrored,ink;
      ${waterPattern}
      void main(){
        if(mirrored.y>waterY) discard;
        vec3 ray=mirrored-cameraPosition;
        vec2 hit=cameraPosition.xz+ray.xz*((waterY-cameraPosition.y)/ray.y);
        float grazing=1.-abs(normalize(ray).y);
        float streak=.5+.5*cos(hit.y*18.+3.*riverNoise(hit*vec2(1.1,2.2)));
        float breakup=mix(.24,1.,smoothstep(.25,.88,.6*streak+.4*riverNoise(hit*vec2(1.3,4.5))));
        float wash=(1.-landAt(hit))*(1.-.9*crest(hit))*breakup*exp(-.48*(waterY-mirrored.y));
        gl_FragColor=vec4(ink*.54,wash*(.10+.34*grazing*grazing));
        #include <colorspace_fragment>
      }`
  });
}

export function addDistantBank(scene) {
  const group=new THREE.Group();
  group.name='Distant bank';
  // Beyond the furthest orbit, even when the pivot is over an individual desk.
  group.add(roofCluster('West bank roof cluster',[-45,0,-15],.68,[
    {x:-6.1,z:.25,width:6.8,depth:4.25,eave:1.77,rise:1.39},
    {x:1.3,z:-1.9,width:7.4,depth:5.2,eave:2.65,rise:1.52,hip:1.25,litBay:2},
    {x:7.25,z:.22,width:3.8,depth:3.4,eave:1.71,rise:1.15}
  ]));
  group.add(roofCluster('East bank roof cluster',[-12,0,-48],-.22,[
    {x:-4.45,z:-1.55,width:7.0,depth:4.15,eave:2.40,rise:1.25,hip:.78},
    {x:3.5,z:.4,width:7.95,depth:3.85,eave:1.90,rise:1.30,litBay:1}
  ]));
  group.add(coveredBoat());
  const reflected=new THREE.Group(), wetInk=reflectionMaterial();
  reflected.name='Ripple-broken shore and hull reflections';
  reflected.position.y=2*waterLevel;
  reflected.scale.y=-1;
  for(const source of group.children){
    const mirror=new THREE.Mesh(source.geometry,wetInk);
    mirror.position.copy(source.position); mirror.quaternion.copy(source.quaternion);
    mirror.renderOrder=-2;
    reflected.add(mirror);
  }
  group.add(riverTone(),reflected);
  scene.add(group);
}
