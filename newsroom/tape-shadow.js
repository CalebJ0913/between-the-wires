import * as THREE from '../vendor/three.module.js';
import {surface} from '../materials.js';

// Project the free section of tape from a spread of points across the shade.
// Its penumbra narrows naturally where the tape touches the sheet. Both the
// desk and the manuscript take their imprint from the same physical edges.
function projections(edges, light, height) {
  const count=25, shadeRadius=.14;
  const outline=[...edges.map(pair=>pair[0]),...edges.map(pair=>pair[1]).reverse()];
  return Array.from({length:count},(_,i)=>{
    const radius=shadeRadius*Math.sqrt((i+.5)/count), angle=i*2.39996323;
    const x=light.x+radius*Math.cos(angle), z=light.z+radius*Math.sin(angle);
    return outline.map(p=>{
      const travel=Math.max(0,p.y-height)/(light.y-p.y);
      return new THREE.Vector2(p.x+(p.x-x)*travel,p.z+(p.z-z)*travel);
    });
  });
}

// Near contact, the thickness of the tape also cuts off grazing room light.
// Cast the top edge into a few directions so a fine soft rim survives even
// when the shadow from the overhead lamp lies directly underneath the strip.
function contactProjections(edges, height) {
  const near=edges.filter(pair=>(pair[0].y+pair[1].y)*.5<height+.085);
  const outline=[...near.map(pair=>pair[0]),...near.map(pair=>pair[1]).reverse()];
  return Array.from({length:16},(_,i)=>{
    const angle=i*2.39996323, slope=1.1+1.7*Math.sqrt((i+.5)/16);
    return outline.map(p=>{
      const travel=Math.max(0,p.y+.003-height)*slope;
      return new THREE.Vector2(p.x+Math.cos(angle)*travel,p.z+Math.sin(angle)*travel);
    });
  });
}

function paint(ctx, paths, pixel, strength) {
  ctx.fillStyle='#352e28';
  ctx.globalAlpha=1-(1-strength)**(1/paths.length);
  for (const outline of paths) {
    ctx.beginPath();
    outline.forEach((point,i)=>{
      const [x,y]=pixel(point);
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.closePath();ctx.fill();
  }
  ctx.globalAlpha=1;
}

export function shadeFedTape(machine, copy, edges, lampWorld) {
  const light=machine.worldToLocal(lampWorld.clone());
  const deskPaths=projections(edges,light,0);
  const bounds=new THREE.Box2().setFromPoints(deskPaths.flat()).expandByScalar(.01);
  const size=bounds.getSize(new THREE.Vector2()), middle=bounds.getCenter(new THREE.Vector2());
  const deskMap=surface((ctx,w,h)=>{
    paint(ctx,deskPaths,p=>[(p.x-bounds.min.x)/size.x*w,(p.y-bounds.min.y)/size.y*h],.47);
  },384,256);
  deskMap.wrapS=deskMap.wrapT=THREE.ClampToEdgeWrapping;
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(size.x,size.y),
    new THREE.MeshBasicMaterial({map:deskMap,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  shadow.name='Paper tape penumbra on register table';
  shadow.userData.pickThrough=true;
  shadow.rotation.x=-Math.PI/2;
  shadow.position.set(middle.x,.0005,middle.y);
  machine.add(shadow);

  copy.updateWorldMatrix(true,false);
  const paperSpace=new THREE.Matrix4().multiplyMatrices(copy.matrixWorld.clone().invert(),machine.matrixWorld);
  copy.geometry.computeBoundingBox();
  const page=copy.geometry.boundingBox, extent=page.getSize(new THREE.Vector3());
  const paperHeight=machine.worldToLocal(copy.localToWorld(new THREE.Vector3(0,.004,0))).y;
  const paperPaths=projections(edges,light,paperHeight);
  const contact=contactProjections(edges,paperHeight);
  const face=copy.material[0].clone(), original=face.map.image;
  face.map=surface((ctx,w,h)=>{
    ctx.drawImage(original,0,0,w,h);
    const local=new THREE.Vector3();
    const pixel=p=>{
      local.set(p.x,paperHeight,p.y).applyMatrix4(paperSpace);
      return [(local.x-page.min.x)/extent.x*w,(local.z-page.min.z)/extent.z*h];
    };
    paint(ctx,paperPaths,pixel,.57);
    paint(ctx,contact,pixel,.49);
  },original.width,original.height);
  copy.material[0]=face;
}
