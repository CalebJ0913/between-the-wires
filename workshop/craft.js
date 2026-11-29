import * as THREE from '../vendor/three.module.js';
import {MeshData,roundedBoxMesh,loft,revolve,tubeAlong,cleanMesh,recalcNormals,smoothShade,toGeometry} from '../geometry-quality-kit/procedural-mesh.js';

// The kit authors Z-up and emits Y-up. Scene transforms below are all Y-up.
export const TAU=Math.PI*2;
export function roundedLoop(w,d,r=.02,n=4){
 const points=[];
 for(const [x,z,a] of [[w/2-r,d/2-r,0],[-w/2+r,d/2-r,Math.PI/2],[-w/2+r,-d/2+r,Math.PI],[w/2-r,-d/2+r,Math.PI*1.5]])
  for(let j=0;j<=n;j++){const t=a+j*Math.PI/(2*n);points.push([x+Math.cos(t)*r,z+Math.sin(t)*r]);}
 return points;
}
export function profileSlab(sections){return loft(sections.map(([y,w,d,r=.02])=>roundedLoop(w,d,r).map(([x,z])=>[x,z,y])),{closeV:true,capStart:true,capEnd:true});}
export function curvedSolid(w,d,sample,{nx=24,nz=8,thickness=.003,block=false}={}){
 const m=new MeshData();m.frame='y-up';m.uvs=[];m.faceMat=[];
 for(let side=0;side<2;side++)for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/nz;const top=sample(u,v);
  m.verts.push([(u-.5)*w,side?(block ? .016 : top-thickness):top,(v-.5)*d]);
 }
 const count=(nx+1)*(nz+1),idx=(i,j)=>j*(nx+1)+i;
 function f(ids,slot=1,uv=null){m.faces.push(ids);m.faceMat.push(slot);m.uvs.push(uv||ids.map(k=>{const p=m.verts[k];return[p[0]/w+.5,.5-p[2]/d];}));}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const a=idx(i,j),b=idx(i+1,j),c=idx(i+1,j+1),e=idx(i,j+1);
  f([a,e,c,b],0);f([a+count,b+count,c+count,e+count]);
 }
 const border=[];
 for(let i=0;i<=nx;i++)border.push(idx(i,0));
 for(let j=1;j<=nz;j++)border.push(idx(nx,j));
 for(let i=nx-1;i>=0;i--)border.push(idx(i,nz));
 for(let j=nz-1;j>0;j--)border.push(idx(0,j));
 for(let i=0;i<border.length;i++){const a=border[i],b=border[(i+1)%border.length],ids=[a,b,b+count,a+count];f(ids,1,ids.map(k=>[m.verts[k][0]/w+.5,m.verts[k][1]/.16]));}
 recalcNormals(m);return m;
}

export function createCraft({audit=false}={}){
 function part(root,name,data,mat,position=[0,0,0],angle=34){
  // Emit each material in one contiguous group. Interleaved top/bottom quads
  // otherwise turn one archival leaf into hundreds of WebGL draw calls.
  if(Array.isArray(mat)&&data.faceMat){
   const order=data.faces.map((_,i)=>i).sort((a,b)=>data.faceMat[a]-data.faceMat[b]);
   data.faces=order.map(i=>data.faces[i]);if(data.uvs)data.uvs=order.map(i=>data.uvs[i]);data.faceMat=order.map(i=>data.faceMat[i]);
  }
  cleanMesh(data);recalcNormals(data);smoothShade(data,angle);
  const geometry=toGeometry(data);
  // Project timber UVs in physical units; long axes own the grain direction.
  if(!Array.isArray(mat)&&mat.userData.timber){
   geometry.computeBoundingBox();const size=geometry.boundingBox.getSize(new THREE.Vector3());
   const dim=[size.x,size.y,size.z],rank=[0,1,2].sort((a,b)=>dim[b]-dim[a]);
   const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;
   const col=new Float32Array(p.count*3),h=dim.map(x=>x/2),center=geometry.boundingBox.getCenter(new THREE.Vector3()).toArray();
   const grainPitch=mat.userData.grainPitch || [1.65,.51];
   for(let i=0;i<p.count;i++){
    const xyz=[p.getX(i),p.getY(i),p.getZ(i)],normal=[Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i))];
    const face=normal.indexOf(Math.max(...normal));const a=rank.find(k=>k!==face),b=[0,1,2].find(k=>k!==face&&k!==a);
    uv.setXY(i,xyz[a]/grainPitch[0]+position[0]*.19,xyz[b]/grainPitch[1]+position[2]*.93);
    const borders=xyz.map((v,k)=>Math.max(0,h[k]-Math.abs(v-center[k]))).sort((a,b)=>a-b);
    const edge=Math.exp(-borders[1]*70),front=xyz[2]>0?1:.35,wear=edge*front*.075;
    col.set([1+wear,1+wear*.75,1+wear*.4],i*3);
   }
   geometry.setAttribute('color',new THREE.BufferAttribute(col,3));
  }
  const mesh=new THREE.Mesh(geometry,mat);mesh.name=name;mesh.position.set(...position);mesh.castShadow=mesh.receiveShadow=true;
  if(audit)mesh.userData.meshData=data;root.add(mesh);return mesh;
 }
 function block(root,name,w,h,d,pos,mat,r=.008){return part(root,name,roundedBoxMesh([-w/2,-d/2,-h/2,w/2,d/2,h/2],r,3),mat,pos);}
 function lathe(root,name,profile,pos,mat,segments=32){
  const first=profile[0],last=profile.at(-1),closed=first[0]===last[0]&&first[1]===last[1];
  const data=closed?loft(Array.from({length:segments},(_,i)=>profile.slice(0,-1).map(([r,y])=>[r*Math.cos(i*TAU/segments),r*Math.sin(i*TAU/segments),y])),{closeU:true,closeV:true}):revolve(profile,segments);
  return part(root,name,data,mat,pos,38);
 }
 function sweep(root,name,points,r,mat,sides=10){
  const profile=Array.from({length:sides},(_,i)=>[Math.cos(i*TAU/sides)*r,Math.sin(i*TAU/sides)*r]);
  return part(root,name,tubeAlong(points.map(([x,y,z])=>[x,z,y]),profile,{cap:true}),mat,[0,0,0],42);
 }
 function group(root,name,pos=[0,0,0]){const g=new THREE.Group();g.name=name;g.position.set(...pos);root.add(g);return g;}
 function screw(root,name,x,y,z,mat,r=.018){return lathe(root,name,[[0,0],[r*.75,0],[r,.006],[r,.017],[r*.72,.023],[0,.023]],[x,y,z],mat,6);}
 return{part,block,lathe,sweep,group,screw};
}

// Merge opaque named parts only after construction. Keep picking groups intact.
// The audit build keeps the original hierarchy so defects can be named.
export function mergeCraft(root){
 root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),buckets=new Map(),remove=[];
 root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||o.material.transparent||o.material.transmission>0)return;
  const key=o.material.uuid+'|'+o.castShadow+'|'+o.receiveShadow;
  if(!buckets.has(key))buckets.set(key,{material:o.material,cast:o.castShadow,receive:o.receiveShadow,items:[]});
  const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
  buckets.get(key).items.push({geometry:g,name:o.name});remove.push(o);
 });
 for(const b of buckets.values()){
  const total=b.items.reduce((n,i)=>n+i.geometry.attributes.position.count,0),g=new THREE.BufferGeometry();
  for(const [key,size]of [['position',3],['normal',3],['uv',2],['color',3]]){
   const array=new Float32Array(total*size);let offset=0;
   for(const item of b.items){const a=item.geometry.getAttribute(key),len=item.geometry.attributes.position.count*size;if(a)array.set(a.array,offset);else if(key==='color')array.fill(1,offset,offset+len);offset+=len;}
   g.setAttribute(key,new THREE.BufferAttribute(array,size));
  }
  const mesh=new THREE.Mesh(g,b.material);mesh.name='crafted:'+b.items.map(x=>x.name).join('|');mesh.castShadow=b.cast;mesh.receiveShadow=b.receive;root.add(mesh);
  b.items.forEach(x=>x.geometry.dispose());
 }
 for(const mesh of remove){mesh.removeFromParent();mesh.geometry.dispose();}
 return root;
}
