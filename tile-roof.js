import * as THREE from './vendor/three.module.js';
import {kilnMaterials} from './tile-kiln.js?v=street-market-1';

const EAVE=3.96, EAVE_Y=4.66, RIDGE_HALF=.88, RISE=1.035;
const PANS=22, WIDTH=2*EAVE/PANS, COURSES=13;
const {lerp,clamp}=THREE.MathUtils;
const dummy=new THREE.Vector3();
function random(i,j,k) {
  let h=Math.imul(i+352,1597334677)^Math.imul(j+73,3812015801)^Math.imul(k+241,2246822519);
  h=Math.imul(h^(h>>>15),3266489917);return ((h^(h>>>16))>>>0)/4294967296;
}
function batch(){return {positions:[],normals:[],colors:[],indices:[]};}
function vertex(mesh,p,n,c) {
  mesh.positions.push(...p);mesh.normals.push(...n);mesh.colors.push(c.r,c.g,c.b);
  return mesh.positions.length/3-1;
}
function polygon(mesh,points,color,normals) {
  if(points.length<3)return;
  let fl;
  if(!normals){
    const a=points[0],b=points[1],c=points[2];
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    fl=dummy.set(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx).normalize().toArray();
    if(fl[0]===0&&fl[1]===0&&fl[2]===0)return;
  }
  const first=mesh.positions.length/3;
  for(let i=0;i<points.length;i++)vertex(mesh,points[i],normals?normals[i]:fl,color);
  for(let i=1;i+1<points.length;i++){
    const a=points[0], b=points[i], c=points[i+1];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
    const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    // Clipping a course at a hip can leave a sub-micron corner sliver.
    if((uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2>2e-15){
      mesh.indices.push(first,first+i,first+i+1);
    }
  }
}
function component(group,name,data,material) {
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(data.normals,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,3));
  if(material.map){
    const uv=new Float32Array(data.positions.length/3*2);
    for(let i=0,j=0;i<data.positions.length;i+=3,j+=2){
      uv[j]=(data.positions[i]/EAVE+1)*.5;
      uv[j+1]=(data.positions[i+2]/EAVE+1)*.5;
    }
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  }
  geometry.setIndex(data.indices);geometry.computeBoundingSphere();
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.receiveShadow=true;
  mesh.userData.pickThrough=true;group.add(mesh);return mesh;
}
function rotate(face,x,y,z) {
  if(face===1)return [z,y,-x];if(face===2)return [-x,y,-z];if(face===3)return [-z,y,x];return [x,y,z];
}
const run=face=>face%2 ? EAVE-RIDGE_HALF : EAVE;
const taper=face=>face%2 ? EAVE : EAVE-RIDGE_HALF;
function point(face,u,t,lift=0) {
  const z=EAVE-run(face)*t;
  // Common curvature in plan keeps opposing pitches joined along the hips.
  const corner=Math.max(0,Math.min(Math.abs(u),Math.abs(z))/EAVE);
  const rise=RISE*t*(.68+.32*t);
  const sweep=THREE.MathUtils.smoothstep(corner,.90,1);
  return rotate(face,u,EAVE_Y+rise+.115*sweep+lift,z);
}
function clipHip(points,taperAmount,sign) {
  const out=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    const da=EAVE-sign*a[0]-taperAmount*a[1],db=EAVE-sign*b[0]-taperAmount*b[1];
    if(da>=-1e-8)out.push(a);
    if(da*db< -1e-13){const k=da/(da-db);out.push([lerp(a[0],b[0],k),lerp(a[1],b[1],k)]);}
  }
  return out;
}
const clayTones=['#545653','#515754','#4b575d','#5a605e','#5c605b','#536168','#5b5b58','#63645e','#545755','#555d5b'];
function coverPiece(mesh,face,lane,row,cap) {
  const salt=face*131+(cap?59:0);
  const section=cap?.50:0;
  // Adjacent beds and covers break on different lines. Jitter is shared by the
  // courses above and below a joint, preventing any slots in the waterproofing.
  const phase=(cap?.38:.06)+.28*random(lane,0,salt);
  const joint=k=>k<=0?0:k>=COURSES?1:(k-phase+.16*(random(lane,k,salt)-.5))/COURSES;
  const t0=joint(row),t1=joint(row+1);
  const center=-EAVE+(lane+section)*WIDTH;
  const half=cap?.101+.006*random(lane,row,salt+8):.174;
  if(Math.abs(center)-half>EAVE-taper(face)*t0+.025)return;
  const tint=new THREE.Color(clayTones[Math.floor(random(lane,row,salt+2)*clayTones.length)]);
  tint.multiplyScalar(.79+.23*random(lane,row,salt+4));
  if(!cap)tint.multiplyScalar(.95);
  const lip=tint.clone().lerp(new THREE.Color(0x756753),cap?.25:.13);
  const underside=tint.clone().multiplyScalar(.38);
  const shift=(random(lane,row,salt+5)-.5)*.012;
  const roll=(random(lane,row,salt+7)-.5)*.014;
  const height=cap?.078+.014*random(lane,row,salt+11):.047;
  const thickness=cap?.017:.013;
  const tAcross=q=> row===0 ? -(cap?.009:.003+.010*Math.max(0,1-q*q)) : t0+(.0005+.0017*random(lane,row,salt))*(cap?q:Math.abs(q));
  const steps=cap?9:6;
  // A circular segment for the covering tile, a broad dish for the bed tile.
  // The lower section forms a real open mouth at each eave.
  const arc=q=>cap ? .028+height*(Math.sqrt(Math.max(.028,1-.972*q*q))-.167) : .002+height*q*q;
  const arr=[];
  for(let i=0;i<=steps;i++){
    const q=cap?-Math.cos(Math.PI*i/steps):-1+2*i/steps;
    arr.push({q,u:center+shift+half*q,h:arc(q)+roll*q,edge:tAcross(q)});
  }
  for(let i=0;i<steps;i++){
    const a=arr[i],b=arr[i+1];
    let band=[[a.u,a.edge],[b.u,b.edge],[b.u,t1],[a.u,t1]];
    if(Math.max(Math.abs(a.u),Math.abs(b.u))>EAVE-taper(face)*t1-.001)band=clipHip(clipHip(band,taper(face),1),taper(face),-1);
    if(band.length<3)continue;
    const points=[],normals=[];
    const calc=(u,t)=>{
      const f=clamp((u-a.u)/(b.u-a.u),0,1),q=lerp(a.q,b.q,f);
      const edge=lerp(a.edge,b.edge,f),along=clamp((t-edge)/(t1-edge),0,1);
      // The pinched nose rides slightly proud of the tile it overlaps.
      const h=lerp(a.h,b.h,f)+thickness*(1-along)+.004*Math.sin(along*Math.PI);
      return {p:point(face,u,t,h),q,along};
    };
    for(const [u,t] of band){
      const {p,q,along}=calc(u,t);points.push(p);
      const profileSlope=(cap?-height*.972*q/Math.sqrt(Math.max(.028,1-.972*q*q)):2*height*q)/half + roll/half;
      const faceRise=RISE*(.68+.64*t)+(Math.PI*.004*Math.cos(Math.PI*along)-thickness)/(t1-t0);
      const n=dummy.set(-profileSlope,1,faceRise/run(face)).normalize();
      normals.push(rotate(face,n.x,n.y,n.z));
    }
    polygon(mesh,points,tint,normals);
    const left=Math.max(a.u,-EAVE+taper(face)*t0),right=Math.min(b.u,EAVE-taper(face)*t0);
    if(right<=left+.00001)continue;
    const lowEdge=u=>lerp(a.edge,b.edge,(u-a.u)/(b.u-a.u));
    const pa=calc(left,lowEdge(left)).p,pb=calc(right,lowEdge(right)).p;
    const below=p=>[p[0],p[1]-thickness,p[2]];
    polygon(mesh,[pa,below(pa),below(pb),pb],lip);
    if(row===0 && cap){
      const deeper=u=>below(calc(u,lowEdge(u)+.031).p);
      polygon(mesh,[below(pa),deeper(left),deeper(right),below(pb)],underside);
    }
  }
}
function pitchSoffit(face,body) {
  const timber=new THREE.Color(0x4a3e33),outer=new THREE.Color(0x675345);
  // Subdivide the sloped deck so it follows the rise and slight corner sweep.
  const strata=[0,.28,.61,1];
  for(let j=0;j<strata.length-1;j++){
    const a=strata[j],b=strata[j+1],ha=EAVE-taper(face)*a,hb=EAVE-taper(face)*b;
    for(let i=0;i<10;i++){
      const f0=2*i/10-1,f1=2*(i+1)/10-1;
      const ring=[[ha*f0,a],[ha*f1,a],[hb*f1,b],[hb*f0,b]];
      if(hb<.00001)ring.pop();
      polygon(body,ring.map(([u,t])=>point(face,u,t,-.026)),timber);
      polygon(body,ring.reverse().map(([u,t])=>point(face,u,t,-.087)),timber);
    }
  }
  for(let i=0;i<22;i++){
    const a=-EAVE+i*WIDTH,b=a+WIDTH;
    polygon(body,[point(face,a,0,-.087),point(face,b,0,-.087),point(face,b,0,-.026),point(face,a,0,-.026)],outer);
  }
}
function ridgeRun(batch,face,side,crest) {
  // Hip centreline follows the same sag as the pitches. Low swept ends read
  // as fitted plain domestic ridge caps, without palace finials.
  const spine=f=>crest ? new THREE.Vector3(lerp(-RIDGE_HALF-.12,RIDGE_HALF+.12,f),EAVE_Y+RISE+.117+.073*(2*f-1)**6,0)
    : new THREE.Vector3(...point(face,side*(EAVE-taper(face)*f),f,.064));
  const count=crest?6:14, clay=new THREE.Color(0x64645c),bedding=new THREE.Color(0x58554b);
  for(let i=0;i<count;i++){
    const a=i/count,b=(i+1)/count;
    const A=spine(a),B=spine(b),cross=new THREE.Vector3(-(B.z-A.z),0,B.x-A.x).normalize();
    const col=clay.clone().multiplyScalar(.72+.33*random(i,side,face));
    const ring=(C,w,h)=>[[-1,-.04],[-1,.032],[-.90,.062],[-.62,.086],[-.24,.10],[.24,.10],[.62,.086],[.90,.062],[1,.032],[1,-.04]].map(([x,y])=>[C.x+cross.x*x*w,C.y+y*h,C.z+cross.z*x*w]);
    // Fitted caps taper into the hub, separated by a modest lime joint.
    const w=crest?.152:.099+.028*a;
    const start=ring(A,w+.009,crest?1.35:1.1),end=ring(B,w,crest?1.19:.96);
    for(let k=0;k<start.length-1;k++) polygon(batch,[start[k],start[k+1],end[k+1],end[k]],col);
    polygon(batch,[...start].reverse(),col.clone().multiplyScalar(.78));polygon(batch,end,col);
    for(const sign of [-1,1]){
      const mortar=(p,x,y)=>[p.x+cross.x*x*sign,p.y+y,p.z+cross.z*x*sign];
      polygon(batch,[mortar(A,w*.94,.009),mortar(A,w+.031,-.041),mortar(B,w+.026,-.046),mortar(B,w*.94,.002)],bedding);
    }
  }
  if(crest){
    // A fitted stop tile caps the open barrel and beds its lifted ends.
    const rim=[[-.143,-.116],[-.163,-.080],[-.163,.020],[-.143,.087],
      [-.082,.131],[0,.149],[.082,.131],[.143,.087],[.163,.020],[.163,-.080],[.143,-.116]];
    for(const sign of [-1,1]){
      const seat=spine(sign>0?1:0);
      const section=(offset,scale)=>rim.map(([z,y])=>[seat.x+sign*offset,seat.y+y*scale,z*scale]);
      const rings=[section(-.035,.98),section(-.006,1.05),section(.012,1.03),section(.019,.94)];
      for(let i=1;i<rings.length;i++)for(let j=0;j<rim.length;j++){
        const next=(j+1)%rim.length;
        polygon(batch,[rings[i-1][j],rings[i-1][next],rings[i][next],rings[i][j]],clay);
      }
      polygon(batch,rings.at(-1),new THREE.Color(0x605e55));
    }
  }
}
export function createTileRoof(parent) {
  const group=new THREE.Group();group.name='Complete hipped clay roof';group.userData.pickThrough=true;parent.add(group);
  const clay=batch(),soffit=batch(),ridge=batch();
  for(let face=0;face<4;face++){
    pitchSoffit(face,soffit);
    for(let i=0;i<=PANS;i++)for(let j=0;j<COURSES;j++){
      coverPiece(clay,face,i,j,false);
      if(i<PANS)coverPiece(clay,face,i,j,true);
    }
  }
  for(const face of [0,2])for(const sign of [-1,1])ridgeRun(ridge,face,sign,false);
  ridgeRun(ridge,0,1,true);
  const materials=kilnMaterials(EAVE,WIDTH);
  const cladding=component(group,'Overlapping blue-grey pan and cover tiles',clay,materials[0]);
  const shell=component(group,'Timber soffit and four fascia boards',soffit,materials[1]);
  const caps=component(group,'Mortared ridge and four tiled hips',ridge,materials[2]);
  cladding.raycast=caps.raycast=()=>{};
  shell.userData.pickThrough=false;parent.userData.tileVisibility=1;
  return function updateTiles(eye,cutaway){
    const elevation=Math.atan2(eye.y-1.75,Math.hypot(eye.x,eye.z));
    const visibility=cutaway?1-THREE.MathUtils.smoothstep(elevation,.60,.90):1;
    if(visibility===parent.userData.tileVisibility)return;
    parent.userData.tileVisibility=visibility;group.visible=visibility>.015;shell.userData.pickThrough=visibility<=.7;
    for(const material of materials){
      const translucent=visibility<.999;
      if(material.transparent!==translucent){material.transparent=translucent;material.needsUpdate=true;}
      material.opacity=visibility;material.depthWrite=!translucent;
    }
  };
}
