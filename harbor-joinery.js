import * as THREE from './vendor/three.module.js';

// The service window is an opening all the way through the north wall.
// Both the working room and the rear quay see the same timber sash.
export function makeHarborFacade(walls,box,plaster,mats,era) {
  const z=-3.6, x0=-2.73, x1=-.42, sill=2.58, head=3.92;
  const wall=(name,l,r,b,t)=>{
    const part=box(walls,r-l,t-b,.10,(l+r)/2,(b+t)/2,z,plaster);
    part.name=name;
  };
  wall('Rear plaster / sill wall',-3.6,3.6,.42,sill);
  wall('Rear plaster / header',-3.6,3.6,head,4.42);
  wall('Rear plaster / west pier',-3.6,x0,sill,head);
  wall('Rear plaster / east pier',x1,3.6,sill,head);
  const frame=new THREE.Group();
  frame.name='Harbor elevation / fitted window and exterior half-timber';
  walls.add(frame);
  const part=(name,w,h,d,x,y,at,mat=mats.edge)=>{
    const mesh=box(frame,w,h,d,x,y,at,mat);
    mesh.name=name;
    return mesh;
  };
  const span=x1-x0, mid=(x1+x0)/2, midY=(sill+head)/2;
  for(const x of [x0+.045,x1-.045])part('Deep window jamb',.09,head-sill,.16,x,midY,z);
  for(const y of [sill+.045,head-.045])part('Sash head and sill',span-.18,.09,.16,mid,y,z);
  part('Sloping exterior sill nose',span+.16,.075,.26,mid,sill-.038,z-.055).rotation.x=-.08;
  const midRail=3.45;
  const clearLeft=x0+.09, clearRight=x1-.09;
  const bay=(clearRight-clearLeft)/4;
  const glass=new THREE.MeshStandardMaterial({
    color:0xaab8aa,emissive:0xa37b45,emissiveIntensity:.19,roughness:.22,metalness:.12,
    transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide
  });
  for(let i=0;i<4;i++){
    const left=clearLeft+bay*i+(i? .018:0);
    const right=clearLeft+bay*(i+1)-(i<3?.018:0);
    for(const [bottom,top] of [[sill+.09,midRail-.022],[midRail+.022,head-.09]]){
      const pane=part('Recessed window lite',right-left,top-bottom,.012,(left+right)/2,(bottom+top)/2,z-.012,glass);
      pane.castShadow=false;
      pane.userData.pickThrough=true;
    }
    if(i)part('Sash mullion',.036,head-sill-.18,.064,clearLeft+bay*i,midY,z);
  }
  part('Weather rail',span-.18,.044,.072,mid,midRail,z);
  for(const x of [-3.5,-.27,1.66,3.5])part('Exposed rear post',.105,3.81,.08,x,2.42,z-.084);
  part('Rear timber sole',7.14,.17,.09,0,.55,z-.091,era.workshopWood);
  part('Rear weather rail',7.14,.086,.105,0,1.43,z-.1,era.workshopWood);
  return frame;
}

// Rafter tails support the eave overhang, and scroll-cut corner braces
// seat between the post and beam. Compile repeated solids into two meshes.
export function addEaveJoinery(roof,box,mats) {
  function batch(name,geometry,poses,material) {
    const src=geometry.index?geometry.toNonIndexed():geometry;
    const out=new THREE.BufferGeometry();
    for(const [key,count] of [['position',3],['normal',3],['uv',2]]) {
      const a=new Float32Array(src.attributes[key].array.length*poses.length);
      poses.forEach((matrix,i)=>{
        const attr=src.attributes[key].clone();
        if(key==='position')attr.applyMatrix4(matrix);
        if(key==='normal')attr.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(matrix));
        a.set(attr.array,i*attr.array.length);
      });
      out.setAttribute(key,new THREE.BufferAttribute(a,count));
    }
    if(src!==geometry)src.dispose();
    geometry.dispose();
    const mesh=new THREE.Mesh(out,material);
    mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=false;
    roof.add(mesh);
  }
  const rafterPoses=[],bracePoses=[];
  for(let face=0;face<4;face++){
    const turn=new THREE.Matrix4().makeRotationY(face*Math.PI/2);
    const pitch=.81/(face%2?3.08:3.96);
    for(let i=-9;i<=9;i++){
      const z=3.625;
      const pose=new THREE.Matrix4().makeTranslation(i*.36,4.573+(3.96-z)*pitch-.045,z);
      pose.multiply(new THREE.Matrix4().makeRotationX(Math.atan(pitch)));
      rafterPoses.push(turn.clone().multiply(pose));
    }
    if(face<2)continue; // Open bays have deeper, pierced brackets.
    for(const side of [-1,1]){
      const pose=new THREE.Matrix4().makeTranslation(side*3.55,4.39,3.60);
      if(side===1)pose.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      bracePoses.push(turn.clone().multiply(pose));
    }
  }
  batch('76 timber rafter tails beneath all four eaves',new THREE.BoxGeometry(.088,.096,.61),rafterPoses,mats.wood);
  const scroll=new THREE.Shape();
  scroll.moveTo(0,0);scroll.lineTo(.65,0);scroll.lineTo(.65,-.072);
  scroll.bezierCurveTo(.61,-.10,.56,-.073,.51,-.11);
  scroll.bezierCurveTo(.48,-.125,.49,-.17,.45,-.183);
  scroll.bezierCurveTo(.34,-.177,.218,-.25,.178,-.39);
  scroll.quadraticCurveTo(.16,-.44,.105,-.44);
  scroll.lineTo(.074,-.53);scroll.lineTo(0,-.53);scroll.closePath();
  const bracket=new THREE.ExtrudeGeometry(scroll,{depth:.09,bevelEnabled:true,bevelSegments:1,
    bevelSize:.007,bevelThickness:.006,curveSegments:5});
  bracket.translate(0,0,-.045);
  batch('Four scroll-cut braces of the enclosed rear bays',bracket,bracePoses,mats.edge);
}
