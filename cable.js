import * as THREE from './vendor/three.module.js';
import {CABLE_POINTS,JOINT_START,JOINT_END} from './layout.js';

// The bared end of the line hooks round the screw, between its seat and the
// broad underside of the nut. The jacket starts at the straight copper tail.
export function fitLineTerminal(c, machine, seat, yaw, {brass, copper, polished=brass}) {
  const fitting = c.group(machine, 'line-binding-post', seat);
  fitting.rotation.y = yaw;
  c.lathe(fitting, 'terminal-shoulder', [
    [0,0],[.040,0],[.046,.008],[.046,.016],[.034,.024],[.024,.028],
    [.024,.064],[.034,.068],[.038,.072],[.038,.0775],[.015,.0775],
    [.015,.090],[0,.090]
  ], [0,0,0], brass, 28);
  c.lathe(fitting, 'terminal-clamp-washer', [
    [.016,0],[.041,0],[.042,.003],[.039,.009],[.016,.009],[.016,0]
  ], [0,.0865,0], polished, 28);
  c.lathe(fitting, 'terminal-hex-nut', [
    [0,0],[.028,0],[.034,.003],[.034,.022],[.029,.027],[0,.027]
  ], [0,.0955,0], brass, 6);

  const contact = [.103,.082,.021];
  const hook = [contact,[.068,.082,.021],[.031,.082,.021]];
  for (let i=0; i<=22; i++) {
    const a = Math.PI / 2 + i * Math.PI * 1.47 / 22;
    hook.push([.021*Math.cos(a),.082,.021*Math.sin(a)]);
  }
  c.sweep(fitting, 'bare-copper-hook', hook, .0045, copper, 10);
  return c.group(fitting, 'line-terminal', contact);
}

// Both instrument terminals and the sweep around the same three insulators
// share this centerline. There is no camera-dependent join.
export function buildLineCable(parent) {
  const curve = new THREE.CatmullRomCurve3(CABLE_POINTS.map(p=>new THREE.Vector3(...p)),false,'centripetal');
  curve.arcLengthDivisions=1400;
  const steps=560, sides=12;
  const skin=new THREE.TubeGeometry(curve,steps,1,sides,false);
  const pos=skin.attributes.position, normals=skin.attributes.normal;
  const color=new THREE.Color(0x453e38), colors=[];
  const center=new THREE.Vector3(), normal=new THREE.Vector3();
  for(let i=0;i<=steps;i++) {
    const u=i/steps;
    curve.getPointAt(u,center);
    const radius=THREE.MathUtils.lerp(.026,.012,THREE.MathUtils.smoothstep(center.y,1.28,1.65));
    for(let j=0;j<=sides;j++) {
      const index=i*(sides+1)+j;
      normal.fromBufferAttribute(normals,index);
      const twill=.5+.5*Math.sin(2*Math.PI*(97*u+3*j/sides))*Math.sin(2*Math.PI*(97*u-3*j/sides));
      const r=radius*(.985+.015*twill);
      pos.setXYZ(index,center.x+normal.x*r,center.y+normal.y*r,center.z+normal.z*r);
      const shade=.75+.5*twill;
      colors.push(color.r*shade,color.g*shade,color.b*shade);
    }
  }
  skin.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  skin.computeBoundingSphere();
  const mesh=new THREE.Mesh(skin,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.89}));
  mesh.name='Continuous woven cable · telegraph key to receiver';
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);

  const start=new THREE.Vector3(...JOINT_START),end=new THREE.Vector3(...JOINT_END);
  const spindle=new THREE.Group();
  spindle.name='Corner brass compression coupling';
  spindle.position.copy(start).lerp(end,.5);
  spindle.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.clone().sub(start).normalize());
  parent.add(spindle);
  const patina=new THREE.MeshStandardMaterial({color:0xb89250,metalness:.70,roughness:.38});
  const edge=new THREE.MeshStandardMaterial({color:0xd9b777,metalness:.72,roughness:.29});
  function ring(name,profile,material,sides=24) {
    const g=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),sides);
    const part=new THREE.Mesh(g,material);
    part.name=name;part.castShadow=part.receiveShadow=true;spindle.add(part);
  }
  // Closed annular profiles leave a real bore where the cloth sleeve enters.
  ring('Threaded union barrel',[[.025,-.103],[.034,-.103],[.038,-.096],[.038,.096],
    [.034,.103],[.025,.103],[.025,-.103]],patina);
  ring('Hexagonal union nut',[[.038,-.036],[.048,-.036],[.055,-.029],[.055,.028],
    [.048,.036],[.038,.036],[.038,-.036]],edge,6);
  for(const s of [-1,1]) {
    const h=s*.082;
    ring('Rolled collar '+s,[[.037,h-.007],[.041,h-.007],[.044,h-.004],[.044,h+.004],
      [.041,h+.007],[.037,h+.007],[.037,h-.007]],edge);
  }
  return {cable:{curve,curves:[curve],mesh,joint:spindle}};
}

