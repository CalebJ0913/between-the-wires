import * as THREE from '../vendor/three.module.js';
import {aperturedPrism, beveledPrismMesh, ccw, loft} from '../geometry-quality-kit/procedural-mesh.js';
import {profileSlab, TAU} from '../workshop/craft.js';
import {fitLineTerminal} from '../cable.js';
import {pageOn, TOP} from './furniture.js';
import {shadeFedTape} from './tape-shadow.js';

function castCheek(c, parent, name, outline, z, depth, material, bore) {
  const plan = ccw(outline.map(([x,y])=>[x,-y]));
  let data;
  if (bore) {
    const outer=plan.flatMap(([x,y],index)=>{
      const [nx,ny]=plan[(index+1)%plan.length], count=Math.ceil(Math.hypot(nx-x,ny-y)/0.024);
      return Array.from({length:count},(_,j)=>[x+(nx-x)*j/count,y+(ny-y)*j/count]);
    });
    const hole=outer.map(([x,y])=>{
      const angle=Math.atan2(y+bore.y,x-bore.x);
      return [bore.x+0.025*Math.cos(angle),-bore.y+0.025*Math.sin(angle)];
    });
    data=aperturedPrism(outer,hole,0,depth,0.003,2);
  } else {
    data=beveledPrismMesh(plan,0,depth,0.006,2);
  }
  const mesh = c.part(parent,name,data,material,[0,0,z]);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function axlePart(c, parent, name, profile, x, y, z, material, sides=28) {
  const mesh = c.lathe(parent,name,profile,[x,y,z],material,sides);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function threadedTape(c, machine, m) {
  // Express the transcription sheet in machine coordinates. The last part
  // of the ribbon follows its actual upper surface, including its slight curl.
  const padAngle=-.06;
  function copySurface(x,z) {
    const dx=x-.57,dz=z-.445;
    const u=.5+(Math.cos(padAngle)*dx-Math.sin(padAngle)*dz)/.588;
    const v=.5+(Math.sin(padAngle)*dx+Math.cos(padAngle)*dz)/.332;
    return .025+.004+.008*(.7*(u*v)**3+.3*(1-u)**5);
  }
  const feedZ = -0.037;
  const path = new THREE.CatmullRomCurve3([
    [-0.132,0.599,feedZ],[-0.073,0.514,feedZ],[0.008,0.403,feedZ],
    [0.080,0.34,feedZ],[0.172,0.303,feedZ],[0.263,0.294,feedZ],
    [0.38,0.272,-0.030],[0.483,0.218,-0.004],[0.551,0.143,0.040],
    [0.582,0.102,0.093],[0.601,0.068,0.146],[0.622,0.046,0.212],
    [0.647,0.0338,0.280],[0.663,0.03065,0.319],[0.685,0.0306,0.355],
    [0.703,0.0306,0.380]
  ].map(point=>new THREE.Vector3(...point)));
  const steps=48, up=new THREE.Vector3(0,1,0);
  const rings = Array.from({length:steps+1},(_,i)=>{
    const t=i/steps, center=path.getPointAt(t), along=path.getTangentAt(t);
    const across=new THREE.Vector3().crossVectors(along,up).normalize();
    const normal=new THREE.Vector3().crossVectors(across,along);
    return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([depth,side])=>{
      const p=center.clone().addScaledVector(across,side*0.035).addScaledVector(normal,depth*0.0015);
      const resting=THREE.MathUtils.smoothstep(center.z,.296,.334);
      p.y=THREE.MathUtils.lerp(p.y,copySurface(p.x,p.z)+.00155+depth*.0015,resting);
      return [p.x,p.z,p.y]; // The loft takes Z-up rings.
    });
  });
  const tape=loft(rings,{closeV:true,capStart:true,capEnd:true});
  // Assign ink to the upper side after the wheel. The guide gives no dispatch text.
  tape.uvs=tape.faces.map((face,index)=>face.map(vertex=>[
    Math.floor(vertex/4)/(rings.length-1),
    index%4===2 && index<4*(rings.length-1) ? Number(vertex%4===2) : 0
  ]));
  c.part(machine,'fed-paper-strip',tape,m.tape);
  return rings.filter(ring=>ring[0][0]>.30).map(ring=>
    ring.slice(0,2).map(([x,z,y])=>new THREE.Vector3(x,y,z)));
}

export function fitReceiver(c, receiver, m, lampWorld) {
  const machine=c.group(receiver,'paper-tape-receiver',[-0.11,TOP,-0.11]);
  c.part(machine,'register-base',profileSlab([
    [0,1.00,0.46,0.045],[0.015,1.035,0.48,0.045],[0.059,1.035,0.48,0.045],
    [0.075,0.992,0.447,0.035],[0.087,0.972,0.429,0.031]
  ]),m.oak);
  c.part(machine,'iron-bed',profileSlab([[0.087,0.91,0.402,0.027],
    [0.103,0.91,0.402,0.027],[0.117,0.875,0.38,0.016]]),m.iron);
  for (const x of [-0.391,0.397]) {
    for (const z of [-0.152,0.154]) c.screw(machine,'bed-bolt-'+x+'/'+z,x,0.117,z,m.brass,0.013);
  }
  const x=-0.269, y=0.522;
  castCheek(c,machine,'reel-bearing-arm',[
    [-0.415,0.117],[-0.141,0.117],[-0.214,0.52],[-0.221,0.548],
    [-0.247,0.57],[-0.282,0.574],[-0.309,0.553],[-0.321,0.52]
  ],-0.168,0.046,m.iron,{x,y});
  axlePart(c,machine,'reel-spindle',[[0,0],[0.021,0],[0.021,0.194],[0,0.194]],
    x,y,-0.17,m.steel);
  axlePart(c,machine,'wound-paper',[[0.033,0],[0.151,0],[0.158,0.005],[0.158,0.071],
    [0.15,0.076],[0.033,0.076],[0.033,0]],x,y,-0.075,m.roll,48);
  // A narrow rear flange and an open front wheel expose the roll and its path.
  for (const z of [-0.089,0.003]) {
    axlePart(c,machine,'reel-rim-'+z,[[.216,0],[.231,0],[.241,.004],[.244,.010],
      [.239,.016],[.224,.019],[.216,.016],[.216,0]],x,y,z,m.brass,56);
    axlePart(c,machine,'reel-bearing-'+z,[[0.02,0],[0.045,0],[0.048,0.004],[0.048,0.013],
      [0.041,0.016],[0.02,0.016],[0.02,0]],x,y,z,m.brass);
    for (let i=0;i<5;i++) {
      const a=TAU*i/5+.22;
      const spoke=[[.042,.056,.00],[.070,.034,.047],[.125,.019,.097],
        [.184,.021,.063],[.218,.037,.035]].map(([r,w,tilt])=>{
        const t=a+tilt,cs=Math.cos(t),sn=Math.sin(t);
        return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([side,face])=>
          [x+cs*r-sn*w*side/2,z+.008+.0055*face,y+sn*r+cs*w*side/2]);
      });
      c.part(machine,'tapered-reel-spoke-'+z+'/'+i,
        loft(spoke,{closeV:true,capStart:true,capEnd:true}),m.brass);
    }
  }
  axlePart(c,machine,'hub-nut',[[0,0],[0.026,0],[0.028,0.01],[0.022,0.019],[0,0.019]],x,y,0.021,m.steel,8);
  const body=[[-0.04,0.117],[0.287,0.117],[0.3,0.16],[0.273,0.263],
    [0.229,0.301],[0.177,0.304],[0.111,0.338],[0.069,0.348],[0.022,0.32],[-0.017,0.257]];
  for (const z of [-0.115,0.022]) {
    castCheek(c,machine,'feed-housing-'+z,body,z,0.024,m.brass);
  }
  for (const [name,rx,ry,r] of [['feed',0.083,0.286,0.043],['inking',0.213,0.268,0.026]]) {
    axlePart(c,machine,name+'-roller',[[0,0],[r,0],[r,0.112],[0,0.112]],rx,ry,-0.09,m.ink,22);
    axlePart(c,machine,name+'-bearing-cap',[[0,0],[0.019,0],[0.019,0.015],[0.015,0.023],[0,0.023]],
      rx,ry,0.046,m.steel,16);
  }
  const magnet=c.group(machine,'line-magnet',[-0.353,0.21,0.085]);
  magnet.rotation.z=-Math.PI/2;
  c.lathe(magnet,'magnet-bobbin',[[0,0],[0.073,0],[0.077,0.007],[0.077,0.019],
    [0.06,0.023],[0.06,0.219],[0.077,0.223],[0.077,0.239],[0.071,0.244],[0,0.244]],
    [0,0,0],m.ink,28);
  const winding=Array.from({length:145},(_,i)=>{
    const t=i/144, a=TAU*18*t;
    return [0.063*Math.cos(a),0.028+0.186*t,0.063*Math.sin(a)];
  });
  c.sweep(magnet,'copper-winding',winding,0.0045,m.copper,7);
  for (const xx of [-0.34,-0.122]) {
    const sections=Array.from({length:9},(_,i)=>{
      const dz=-0.044+i*0.011, z=0.085+dz, seat=0.21-Math.sqrt(0.077**2-dz**2);
      return [[xx-0.005,z,0.117],[xx+0.005,z,0.117],[xx+0.005,z,seat],[xx-0.005,z,seat]];
    });
    c.part(machine,'magnet-saddle-'+xx,loft(sections,{closeV:true,capStart:true,capEnd:true}),m.iron);
  }
  c.sweep(machine,'magnet-armature-link',[[-0.109,0.21,0.085],[-0.068,0.21,0.085],
    [-0.023,0.237,0.071],[0.055,0.268,0.055],[0.083,0.286,0.05]],0.009,m.steel,8);
  const tapeEdges=threadedTape(c,machine,m);
  const terminal=fitLineTerminal(c,machine,[.015,.117,.145],-Math.PI/2,m);
  const pad = c.group(receiver,'transcription-pad',[0.46,TOP,0.335]);
  pad.rotation.y=-0.06;
  c.block(pad,'copy-pad',0.60,0.025,0.34,[0,0.0125,0],m.edges,0.007);
  const copy=pageOn(c,pad,'transcription-slip',0.588,0.332,m.copy,m.paper,[0,0.025,0],0.008);
  shadeFedTape(machine,copy,tapeEdges,lampWorld);
  return {terminal,copy};
}

