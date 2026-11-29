import * as THREE from '../vendor/three.module.js';
import {STATIONS} from '../layout.js';
import {createCraft, mergeCraft, profileSlab} from '../workshop/craft.js';
import {loft} from '../geometry-quality-kit/procedural-mesh.js';
import {workTable, deskLamp, TOP, FLOOR} from './furniture.js';
import {fitReceiver} from './receiver.js?v=paper-rain-1';
import {fitEditor, fitNewspaperRack} from './papers.js';

function chair(c, room, m, name, x, z, stop) {
  const seat=c.group(room,name,[x,0,z]);
  seat.rotation.y=Math.PI/2;
  c.part(seat,'shaped-seat',profileSlab([[0.835,0.49,0.47,0.033],
    [0.85,0.535,0.515,0.051],[0.899,0.535,0.515,0.057],[0.914,0.519,0.5,0.057]]),m.oak);
  for (const xx of [-0.198,0.198]) {
    for (const zz of [-0.186,0.186]) {
      c.part(seat,'seat-leg-'+xx+'/'+zz,profileSlab([[FLOOR,0.052,0.052,0.005],
        [0.71,0.069,0.069,0.008],[0.835,0.079,0.079,0.008]]),m.green,[xx,0,zz]);
    }
    c.block(seat,'side-stretcher-'+xx,0.034,0.034,0.312,[xx,0.61,0],m.green,0.005);
  }
  const backHeight=0.52;
  for (const xx of [-0.205,-0.075,0.075,0.205]) {
    const width=Math.abs(xx)>0.2?0.047:0.034;
    const rings=[0,0.3,0.7,1].map(t=>{
      const z0=0.186+0.074*t+0.018*Math.sin(Math.PI*t);
      return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[
        xx+u*width/2,z0+v*0.017,0.914+t*backHeight
      ]);
    });
    c.part(seat,'raked-slat-'+xx,loft(rings,{closeV:true,capStart:true,capEnd:true}),m.green);
  }
  c.block(seat,'back-crest',0.487,0.089,0.057,[0,0.914+backHeight+0.0445,0.26],m.oak,0.017);
  seat.userData.stop=stop;
  return seat;
}

export function buildNewsroom(m,{audit=false,merge=true}={}) {
  const root=new THREE.Group();
  root.name='newsroom-workstations';
  const c=createCraft({audit});
  function station(id) {
    const design=STATIONS[id];
    const node=c.group(root,id,[design.x,0,design.z]);
    node.rotation.y=design.rotation;
    return node;
  }
  const receiving=station('receiving');
  workTable(c,receiving,m,STATIONS.receiving,false);
  const receivingLamp=deskLamp(c,receiving,m,'receiving-lamp',[0.645,TOP,-0.36],-0.29,0.64);
  const {terminal,copy}=fitReceiver(c,receiving,m,receivingLamp);
  const editor=station('editor');
  workTable(c,editor,m,STATIONS.editor,true);
  const proof=fitEditor(c,editor,m);
  const editorLamp=deskLamp(c,editor,m,'editor-lamp',[0.88,TOP,-0.46],-0.447,0.81);
  const newspaper=station('newspaper');
  const sheet=fitNewspaperRack(c,newspaper,m);
  const editorChair=chair(c,root,m,'editor-chair',2.11,-1.42,'editor');
  editorChair.rotation.y+=THREE.MathUtils.degToRad(16);
  const seats=[chair(c,root,m,'receiver-chair',3.25,0.75,'receiving'),editorChair];
  // Each merged group owns one interaction. The printed sheet keeps its two
  // material slots and its original archival picking identity.
  for (const node of [receiving,editor,newspaper,...seats]) {
    if (merge) mergeCraft(node);
    const stop=node.userData.stop ?? node.name;
    node.traverse(child=>{child.userData.stop=stop;});
  }
  const near = (mesh,x,y,z)=>mesh.localToWorld(new THREE.Vector3(x,y,z));
  const guides=[
    [near(copy,0.215,0.016,-0.13),near(proof,-0.26,0.022,0.19)],
    [near(proof,0.25,0.031,0.28),near(sheet,-0.32,0.014,-0.25)]
  ];
  return {root,receiving,editor,newspaper,sheet,terminal,copy,proof,guides,lamps:[receivingLamp,editorLamp]};
}

