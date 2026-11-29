import * as THREE from '../vendor/three.module.js';
import {hollowPrism, loft, tubeAlong} from '../geometry-quality-kit/procedural-mesh.js';
import {curvedSolid, profileSlab, roundedLoop, TAU} from '../workshop/craft.js';
import {FLOOR, TOP, pageOn} from './furniture.js';

// Fractions from the top-left of the printed proof. Both ink and pencil
// register to this circle beside the first line of copy under revision.
export const PENCIL_MARK = {u:0.76, v:0.315, rx:0.050, ry:0.045};

function bundle(c, parent, m, name, w, d, h, pos, tied=false) {
  const bundle = c.group(parent,name,pos);
  const layers=5, step=h/layers;
  for (let i=0;i<layers;i++) {
    const shift=i===0?0:0.009*Math.sin(i*4);
    c.part(bundle,name+'-signature-'+i,profileSlab([
      [i*step,w-0.012,d-0.012,0.012],[i*step+0.003,w,d,0.014],
      [(i+1)*step-0.002,w,d,0.014],[(i+1)*step,w-0.008,d-0.008,0.01]
    ]),i%2?m.paper:m.edges,[shift,0,tied?0:0.006*Math.sin(i*2)]);
  }
  if (tied) {
    const profile=Array.from({length:7},(_,i)=>[0.0055*Math.cos(i*TAU/7),0.0055*Math.sin(i*TAU/7)]);
    for (const x of [-0.22*w,0.22*w]) {
      const loop=roundedLoop(d+0.0115,h+0.0115,0.006,3)
        .map(([z,y])=>[x,z,y+h/2]);
      c.part(bundle,'linen-tie-'+x,tubeAlong(loop,profile,{closePath:true}),m.cord);
    }
  }
  return bundle;
}

function fitTray(c, tray, iron) {
  const outer=roundedLoop(0.52,0.53,0.027,4), inner=roundedLoop(0.484,0.494,0.019,4);
  const lipHeight=0.115, innerFront=0.494/2;
  const finish=iron.clone();
  finish.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLip;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLip = uv;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLip;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float shoulder = (vLip.x + 0.163) / 0.17;
        float thumb = 1.0 - smoothstep(0.02, 1.0,
          shoulder * shoulder + pow(vLip.y / 0.068, 2.0));
        float paper = (1.0 - smoothstep(0.12, 0.235, abs(vLip.x)))
                    * (1.0 - smoothstep(0.003, 0.019, vLip.y));
        float polish = max(0.55 * paper, thumb);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.205, 0.193, 0.157), polish);
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor *= 1.0 - 0.28 * polish;
      `);
  };
  const shell=c.part(tray,'pressed-metal-tray',hollowPrism(outer,0,lipHeight,inner,0.019,0.003),finish);
  // Preserve the contact coordinates when the tray joins the editor's material batches.
  // The sheet rubs the crown. A hand steadying the stack also rubs the near shoulder.
  const {position,uv}=shell.geometry.attributes;
  for(let i=0;i<position.count;i++){
    const setback=Math.max(0,innerFront-position.getZ(i));
    uv.setXY(i,position.getX(i),Math.max(0,lipHeight-position.getY(i))+setback);
  }
}

export function fitEditor(c, desk, m) {
  const blotter=c.group(desk,'proofreading-place',[0.14,TOP,0.085]);
  blotter.rotation.y=-0.036;
  c.part(blotter,'leather-desk-pad',profileSlab([[0,1.17,0.83,0.03],[0.008,1.17,0.83,0.03],
    [0.016,1.15,0.81,0.025]]),m.blotter);
  // A partly exposed duplicate and the corrected copy give the editing plane depth.
  const duplicate=c.block(blotter,'under-copy',0.53,0.008,0.68,[-0.10,0.020,-0.01],m.paper,0.003);
  duplicate.rotation.y=0.09;
  const proofWidth=0.57, proofDepth=0.70;
  const proof=pageOn(c,blotter,'redlined-proof',proofWidth,proofDepth,m.proof,m.paper,[0.028,0.024,0.005],0.038,-0.08);

  // Rest the rear of the hexagonal barrel on the leather. The nib looks
  // down the same diagonal towards the ring and stops just outside its rim.
  proof.updateMatrix();
  const mark=new THREE.Vector3((PENCIL_MARK.u-0.5)*proofWidth,0.004,(PENCIL_MARK.v-0.5)*proofDepth)
    .applyMatrix4(proof.matrix);
  const towardsTail=new THREE.Vector3(0.85,0,0.53).normalize();
  const tail=mark.clone().addScaledVector(towardsTail,0.381+0.035);
  tail.y=0.032;
  const nib=mark.clone().addScaledVector(towardsTail,0.035);
  nib.y=mark.y+0.030;
  const pencil=c.group(blotter,'correction-pencil',tail.toArray());
  pencil.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),nib.sub(tail).normalize());
  const barrel=c.lathe(pencil,'vermilion-barrel',[[0,0],[0.016,0],[0.016,0.32],[0,0.32]],
    [0,0,0],m.red,6);
  barrel.rotation.z=-Math.PI/2;
  const wood=c.lathe(pencil,'pencil-wood',[[0,0],[0.016,0],[0.005,0.047],[0,0.047]],
    [0.32,0,0],m.oak,6);
  wood.rotation.z=-Math.PI/2;
  const point=c.lathe(pencil,'pencil-lead',[[0,0],[0.005,0],[0,0.014]],[0.367,0,0],m.red,8);
  point.rotation.z=-Math.PI/2;

  const tray=c.group(desk,'copy-tray',[-0.775,TOP,-0.18]);
  fitTray(c,tray,m.iron);
  bundle(c,tray,m,'waiting-copy',0.424,0.432,0.116,[0,0.019,0]);
  // The rear half still rests on the stack. The exposed half loses support
  // at the front lip and sags towards the table, with a slightly turned edge.
  const waitingSheet=curvedSolid(0.42,0.427,(u,v)=>{
    const free=Math.max(0,(v-0.51)/0.49);
    return 0.0045-0.102*free*free+0.014*u*u*free;
  },{nx:8,nz:16,thickness:0.0033});
  const pulled=c.part(tray,'copy-on-tray',waitingSheet,[m.copy,m.paper],[0.034,0.135,0.262],28);
  pulled.rotation.y=0.08;

  c.lathe(desk,'ink-bottle',[[0,0],[0.067,0],[0.072,0.018],[0.070,0.105],[0.046,0.124],
    [0.031,0.126],[0.031,0.155],[0.038,0.158],[0.038,0.172],[0,0.172]],
    [-0.31,TOP,-0.419],m.ink,12);
  c.lathe(desk,'ink-bottle-cap',[[0,0],[0.043,0],[0.043,0.021],[0.035,0.027],[0,0.027]],
    [-0.31,TOP+0.172,-0.419],m.brass,12);
  return proof;
}

export function fitNewspaperRack(c, station, m) {
  // The rack faces +world X, so the broad face of the broadsheet reads from
  // both the original right-side and the corner camera within the old footprint.
  const stand=c.group(station,'open-newsstand');
  stand.rotation.y=Math.PI/2;
  const angle=1.075, center=1.44, boardThickness=0.044, depth=1.13;
  const postWidth=0.075;
  // Leave a hairline of clearance at the sawn bevel, below the board fillet.
  const underside=z=>center-z*Math.tan(angle)-boardThickness/Math.cos(angle)-0.00065;
  for (const x of [-0.398,0.398]) {
    for (const z of [-0.225,0.221]) {
      const ring=roundedLoop(postWidth,postWidth,0.007,2);
      const rings=[ring.map(([u,v])=>[u,v,FLOOR]),
        ring.map(([u,v])=>[u,v,underside(z+v)])];
      c.part(stand,'bevel-cut-upright-'+x+'/'+z,
        loft(rings,{closeV:true,capStart:true,capEnd:true}),m.oak,[x,0,z]);
    }
    c.block(stand,'side-rail-'+x,0.058,0.092,0.383,[x,0.64,-0.002],m.green);
    const end=new THREE.Shape();
    end.moveTo(-.213,.706);end.lineTo(.238,.706);end.lineTo(.238,.833);
    end.bezierCurveTo(.189,.843,.174,.963,.083,.971);
    end.bezierCurveTo(-.043,.982,-.130,.874,-.213,.871);end.closePath();
    const rail=new THREE.Mesh(new THREE.ExtrudeGeometry(end,{depth:.042,bevelEnabled:true,
      bevelThickness:.005,bevelSize:.005,bevelSegments:2,curveSegments:9}),m.green);
    rail.rotation.y=-Math.PI/2;rail.position.x=x+.021;
    rail.name='scroll-cut-shelf-cheek';rail.castShadow=rail.receiveShadow=true;stand.add(rail);
  }
  for (const z of [-0.222,0.22]) {
    c.block(stand,'shelf-rail-'+z,0.733,0.075,0.048,[0,0.6485,z],m.green);
  }
  c.block(stand,'distribution-shelf',0.731,0.029,0.47,[0,0.7005,0],m.oak);
  bundle(c,stand,m,'folded-editions',0.64,0.402,0.13,[0,0.726,0],true);
  const folded=c.group(stand,'loose-folded-edition',[.018,.86,-.003]);
  folded.rotation.y=-.06;
  for(let i=0;i<3;i++) {
    // Nested leaves round over a common crease. Their free edges spring back
    // above the tied bulk below and read as paper in the side view.
    const crown=(u,v)=>.004+i*.0048+.028*Math.sin(Math.PI*v)+.009*v*v+.009*u*u*v;
    c.part(folded,'folded-folio-'+i,curvedSolid(.61-i*.006,.36+i*.009,crown,
      {nx:8,nz:16,thickness:.0032}),[m.paper,m.edges]);
  }

  const deck=c.group(stand,'sloping-display',[0,center,0]);
  deck.rotation.x=angle;
  c.block(deck,'reading-board',0.91,boardThickness,depth,[0,-boardThickness/2,0],m.oak,0.012);
  for (const x of [-0.435,0.435]) {
    c.block(deck,'edge-beading-'+x,0.037,0.030,depth-0.035,[x,0.014,0],m.oak,0.008);
  }
  c.block(deck,'crown-moulding',.958,.037,.046,[0,.012,-depth/2+.012],m.oak,.009);
  c.block(deck,'reading-trough',.928,.082,.053,[0,.038,depth/2-.014],m.oak,.012);
  c.block(deck,'trough-brass-nose',.887,.010,.035,[0,.080,depth/2-.015],m.brass,.004);
  // Original scan, 1560 × 2399. Preserve the full margins and page proportions.
  const printH=1.032, printW=printH*1560/2399;
  const sheet=pageOn(c,deck,'shenbao-page-seven',printW,printH,m.news,m.paper,[0,0,-0.003],0.022);
  sheet.userData.artifact='newspaper';
  return sheet;
}

