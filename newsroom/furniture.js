import * as THREE from '../vendor/three.module.js';
import {loft} from '../geometry-quality-kit/procedural-mesh.js';
import {profileSlab, curvedSolid, TAU} from '../workshop/craft.js';

export const FLOOR = 0.418;
export const TOP = 1.637;

function drawer(c, root, m, name, x, y, z, w, h) {
  const face = c.group(root, name, [x, y, z]);
  c.block(face, name + '-front', w, h, 0.043, [0, 0, 0], m.green, 0.013);
  c.block(face, name + '-label-holder', 0.14, 0.058, 0.011, [0, 0.023, 0.027], m.brass, 0.008);
  c.block(face, name + '-label', 0.102, 0.032, 0.002, [0, 0.023, 0.0335], m.paper, 0.001);
  const points = [[-0.085,-0.028,0.021],[-0.085,-0.027,0.051],[-0.071,-0.026,0.07],
                  [0.071,-0.026,0.07],[0.085,-0.027,0.051],[0.085,-0.028,0.021]];
  c.sweep(face, name + '-handle', points, 0.011, m.steel, 8);
}

// The register is a working machine with a pierced end casting at either end.
// The central wicket and lower arch go through the casting and admit sidelight.
function registerBench(c,root,m,w,d) {
  const section=new THREE.Shape();
  section.moveTo(-.47,.459);
  section.bezierCurveTo(-.405,.64,-.275,.80,-.285,1.022);
  section.bezierCurveTo(-.29,1.19,-.40,1.35,-.465,1.427);
  section.lineTo(-.465,1.471); section.lineTo(.465,1.471); section.lineTo(.465,1.427);
  section.bezierCurveTo(.40,1.35,.29,1.19,.285,1.022);
  section.bezierCurveTo(.275,.80,.405,.64,.47,.459);
  section.lineTo(.343,.459);
  section.bezierCurveTo(.218,.678,.17,.80,0,.842);
  section.bezierCurveTo(-.17,.80,-.218,.678,-.343,.459);
  section.closePath();
  const window=new THREE.Path();
  window.moveTo(0,.937);
  window.bezierCurveTo(.18,1.013,.218,1.191,.237,1.297);
  window.bezierCurveTo(.241,1.339,.19,1.348,.16,1.348);
  window.lineTo(-.16,1.348);
  window.bezierCurveTo(-.19,1.348,-.241,1.339,-.237,1.297);
  window.bezierCurveTo(-.218,1.191,-.18,1.013,0,.937);
  section.holes.push(window);
  const width=.084,post=w/2-.154;
  for (const end of [-1,1]) {
    const x=end*post;
    const g=new THREE.ExtrudeGeometry(section,{depth:width,bevelEnabled:true,bevelThickness:.009,
      bevelSize:.008,bevelSegments:2,curveSegments:12});
    const frame=new THREE.Mesh(g,m.casting);
    frame.name='pierced-register-trestle-'+end;
    frame.rotation.y=-Math.PI/2; frame.position.x=x+width/2;
    frame.castShadow=frame.receiveShadow=true; root.add(frame);
    const outside=x+end*(width/2+.010);
    const border=window.getPoints(14).map(p=>[outside,p.y,p.x]);
    c.sweep(root,'wicket-raised-bead-'+end,border,.009,m.castLip,7);
    for (const side of [-1,1]) {
      c.part(root,'shoe-'+end+'/'+side,profileSlab([
        [FLOOR,.165,.20,.031],[.439,.17,.21,.031],[.475,.139,.162,.023]
      ]),m.casting,[x,0,side*.414]);
      const cord=new THREE.CatmullRomCurve3([
        [.408,.480],[.337,.641],[.244,.834],[.213,.933]
      ].map(([z,y])=>new THREE.Vector3(outside,y,side*z)));
      c.sweep(root,'cast-flange-'+end+'/'+side,cord.getPoints(15).map(p=>p.toArray()),.014,m.castLip,9);
    }
    c.block(root,'machined-top-saddle-'+end,.18,.044,.98,[x,1.483,0],m.casting,.013);
    const boss=c.lathe(root,'tie-rod-boss-'+end,[[0,0],[.071,0],[.077,.014],[.058,.038],[.045,.043],[0,.043]],
      [outside-end*.013,.898,0],m.casting,28);
    boss.rotation.z=-end*Math.PI/2;
    const nut=c.lathe(root,'hex-tie-nut-'+end,[[0,0],[.032,0],[.032,.020],[.027,.025],[0,.025]],
      [outside+end*.030,.898,0],m.steel,6);
    nut.rotation.z=-end*Math.PI/2;
  }
  c.sweep(root,'tie-rod',[[-post,.898,0],[post,.898,0]],.034,m.castLip,14);
  c.block(root,'drawer-carcase',2*post-.14,.149,d-.25,[0,1.417,-.022],m.oak,.016);
  drawer(c,root,m,'register-drawer',0,1.420,(d-.25)/2-.007,2*post-.16,.138);
}

export function workTable(c, root, m, station, filing) {
  const {w, d} = station;
  c.part(root, 'rolled-table-edge', profileSlab([
    [1.495,w-0.09,d-0.09,0.028],[1.512,w-0.045,d-0.045,0.029],
    [1.54,w,d,0.036],[1.612,w,d,0.036],[1.622,w-0.019,d-0.019,0.025]
  ]), m.oak);
  c.part(root,'rubbed-working-top',profileSlab([[1.622,w-.018,d-.018,.025],
    [TOP,w-.034,d-.034,.021]]),m.topWood);
  if (!filing) {
    registerBench(c,root,m,w,d);
    return;
  }
  const legX = w/2 - 0.13, legZ = d/2 - 0.14;
  for (const x of [-legX, legX]) {
    for (const z of [-legZ, legZ]) {
      const suffix = x + '/' + z;
      c.part(root, 'foot-' + suffix, profileSlab([
        [FLOOR,0.117,0.117,0.015],[0.432,0.12,0.12,0.016],[0.46,0.108,0.108,0.012]
      ]), m.iron, [x,0,z]);
      c.part(root, 'leg-' + suffix, profileSlab([
        [0.46,0.108,0.108,0.012],[0.53,0.106,0.106,0.012],
        [1.14,0.122,0.122,0.014],[1.17,0.153,0.153,0.018],[1.495,0.153,0.153,0.018]
      ]), m.green, [x,0,z]);
    }
    c.block(root,'side-apron-' + x,0.092,0.19,2*legZ-0.15,[x,1.4,0],m.green);
  }
  const rearStart=-legX+0.077+0.53, rearEnd=legX-0.077;
  c.block(root,'rear-apron',rearEnd-rearStart,0.19,0.086,[(rearStart+rearEnd)/2,1.4,-legZ],m.green);
    const width=0.53, center = -legX + 0.077 + width/2;
    for (const side of [-1,1]) {
      c.block(root,'file-case-side-' + side,0.032,0.68,2*legZ-0.024,
        [center+side*(width/2-0.016),1.155,0],m.oak);
      const px=center+side*(width/2+.004);
      for(const z of [-legZ+.073,legZ-.073])
        c.block(root,'panel-stile',.035,.62,.06,[px,1.155,z],m.green,.009);
      for(const y of [.873,1.438])
        c.block(root,'panel-transom',.035,.057,2*legZ-.205,[px,y,0],m.green,.008);
    }
    c.block(root,'file-case-base',width-0.064,0.035,2*legZ-0.024,[center,0.8325,0],m.green);
    c.block(root,'file-case-back',width-0.064,0.645,0.032,[center,1.1725,-legZ+0.028],m.green);
    for (let row=0;row<3;row++) {
      drawer(c,root,m,'file-drawer-'+row,center,0.957+row*0.212,legZ-0.035,width-0.071,0.195);
    }
    const start=center+width/2, end=legX-0.077;
    c.block(root,'open-knee-apron',end-start,0.135,0.07,[(end+start)/2,1.4275,legZ],m.oak);
}

export function deskLamp(c, parent, m, name, foot, reach, height) {
  const lamp = c.group(parent, name, foot);
  c.lathe(lamp,'weighted-foot',[[0,0],[0.107,0],[0.128,0.012],[0.128,0.034],[0.108,0.051],
    [0.064,0.057],[0.044,0.083],[0,0.083]],[0,0,0],m.green,32);
  c.lathe(lamp,'stem-socket',[[0,0],[0.036,0],[0.036,0.02],[0.026,0.029],[0.026,0.085],[0,0.085]],
    [0,0.083,0],m.brass,20);
  const stem = new THREE.CatmullRomCurve3([
    [0,0.168,0],[0,height-0.065,0],[-0.026,height+0.026,0.015],
    [reach*0.45,height+0.106,0.036],[reach*0.86,height+0.103,0.079],
    [reach,height+0.065,0.105],[reach,height+0.033,0.105]
  ].map(p=>new THREE.Vector3(...p)));
  c.sweep(lamp,'curved-stem',stem.getPoints(27).map(p=>p.toArray()),0.018,m.brass,10);
  const dome = c.group(lamp, 'enamel-shade', [reach, height - 0.15, 0.105]);
  const profile = [[0.219,0],[0.225,0.008],[0.22,0.018],[0.193,0.061],[0.14,0.11],
    [0.079,0.139],[0.041,0.148],[0.027,0.149],[0.027,0.135],[0.074,0.126],
    [0.13,0.099],[0.181,0.052],[0.208,0.011],[0.21,0]];
  const rings = Array.from({length:32},(_,i)=>profile.map(([r,y])=>
    [r*Math.cos(TAU*i/32),r*Math.sin(TAU*i/32),y]));
  const shell = loft(rings,{closeU:true,closeV:true});
  shell.faceMat = shell.faces.map((_,i)=>{
    const section=i%profile.length;
    if (section===0 || section===profile.length-1) return 2;
    return section>=8?1:0;
  });
  c.part(dome, 'spun-enamel-shade', shell, [m.green,m.lining,m.brass], [0,0,0], 42);
  c.lathe(dome,'shade-socket',[[0,0],[0.027,0],[0.031,0.027],[0.024,0.048],[0,0.048]],
    [0,0.135,0],m.brass,20);
  c.lathe(dome,'bulb',[[0,0],[0.03,0.009],[0.045,0.033],[0.041,0.06],[0.023,0.083],[0.017,0.101],[0,0.103]],
    [0,0.032,0],m.bulb,18);
  // Both the light and halo use the point directly below this shade.
  return dome.localToWorld(new THREE.Vector3(0,-0.006,0));
}

export function pageOn(c, root, name, w, d, material, edge, pos, curl, turned=0) {
  const height = (u,v) => 0.004 + curl * (0.7*Math.pow(u*v,3) + 0.3*Math.pow(1-u,5));
  const data = curvedSolid(w,d,height,{nx:10,nz:12,thickness:0.004});
  const mesh = c.part(root, name, data, [material,edge], pos, 28);
  mesh.rotation.y = turned;
  return mesh;
}

