import * as THREE from './vendor/three.module.js';
import {boardMaps} from './captured-surfaces.js';

// Both floor finishes meet along the diagonal partition on the same joists.
const half = 3.70;
const deck = .415;
function clip(poly, distance) {
  const result = [];
  for(let i=0;i<poly.length;i++) {
    const a=poly[i],b=poly[(i+1)%poly.length],da=distance(...a),db=distance(...b);
    if(da>=0)result.push(a);
    if((da<0)!==(db<0)){
      const t=da/(da-db);
      result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    }
  }
  return result;
}
function finishBatch() {
  const positions=[],colors=[],uv=[];
  function triangle(a,b,c,tint) {
    for(const v of [a,b,c]){
      positions.push(v[0],v[1],v[2]);uv.push(v[3],v[4]);colors.push(tint.r,tint.g,tint.b);
    }
  }
  function slab(poly,bevel,depth,tint,mapUV) {
    // A tile corner exactly on the wall can be emitted by both clipped edges.
    poly=poly.filter(([x,z],i)=>{const p=poly[(i+1)%poly.length];return Math.hypot(x-p[0],z-p[1])>1e-6;});
    if(poly.length<3)return;
    const area=poly.reduce((sum,[x,z],i)=>{const p=poly[(i+1)%poly.length];return sum+x*p[1]-z*p[0];},0);
    if(area<1e-7)return;
    const cx=poly.reduce((s,v)=>s+v[0],0)/poly.length,cz=poly.reduce((s,v)=>s+v[1],0)/poly.length;
    const vertices=(y,shrink)=>poly.map(([x,z])=>{
      const dx=cx-x,dz=cz-z,len=Math.hypot(dx,dz)||1;
      return [x+shrink*dx/len,y,z+shrink*dz/len,...mapUV(x,z)];
    });
    const top=vertices(deck,bevel),edge=vertices(deck-bevel,0),bottom=vertices(deck-depth,0);
    for(let i=1;i<poly.length-1;i++)triangle(top[0],top[i+1],top[i],tint);
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length;
      triangle(top[i],top[j],edge[j],tint);triangle(top[i],edge[j],edge[i],tint);
      triangle(edge[i],edge[j],bottom[j],tint);triangle(edge[i],bottom[j],bottom[i],tint);
    }
  }
  function add(parent,name,material) {
    const g=new THREE.BufferGeometry();
    for(const [k,data,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])
      g.setAttribute(k,new THREE.Float32BufferAttribute(data,n));
    g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,material);mesh.name=name;mesh.receiveShadow=true;parent.add(mesh);
  }
  return {slab,add};
}
export function buildExhibitFloors(parent) {
  const boards=finishBatch(),ceramic=finishBatch();
  const tint=new THREE.Color();
  const rows=23,step=half*2/rows;
  for(let row=0;row<rows;row++) {
    const z=-half+row*step, far=z+step-.008;
    const split=-1.65+(row*1.317)%3.30;
    for(const [i,[left,right]] of [[-half,split-.004],[split+.004,half]].entries()){
      const polygon=clip([[left,z],[right,z],[right,far],[left,far]],(x,z)=>z-x);
      const strip=(row*7+i*3)%12;
      tint.setRGB(.55+.05*Math.sin(row*13+i),.45+.03*Math.cos(row),.36);
      boards.slab(polygon,.008,.064,tint,(x,z0)=>[x/5.4+row*.241+i*.53,(strip+.20+.54*(z0-z)/step)/12]);
    }
  }
  boards.add(parent,'Workshop | staggered wide floorboards',new THREE.MeshStandardMaterial({
    ...boardMaps(),vertexColors:true,normalScale:new THREE.Vector2(.54,.54),roughness:.94
  }));
  const side=half*2/15,cut=side*.165,gap=.006;
  const tileTones=[0x5b675f,0x626b62,0x5e6961,0x666d64,0x616b63];
  const boundTile=poly=>clip(clip(clip(clip(clip(poly,(x,z)=>x-z),x=>x+half),x=>half-x),(x,z)=>z+half),(x,z)=>half-z);
  const flatUV=(x,z)=>[x,z];
  for(let i=0;i<=15;i++)for(let j=0;j<=15;j++){
    const x=-half+i*side,z=-half+j*side;
    if(i<15&&j<15){
      const a=side-gap;
      const oct=[[cut,gap],[side-cut,gap],[a,cut],[a,side-cut],[side-cut,a],[cut,a],[gap,side-cut],[gap,cut]];
      tint.setHex(tileTones[(i*7+j*13+i*j)%5]);
      ceramic.slab(boundTile(oct.map(([u,v])=>[x+u,z+v])),.008,.042,tint,flatUV);
    }
    const c=cut-gap;
    tint.setHex((i+j)%3?0x394843:0x404d48);
    ceramic.slab(boundTile([[x,z-c],[x+c,z],[x,z+c],[x-c,z]]),.004,.042,tint,flatUV);
  }
  ceramic.add(parent,'Newsroom | pressed octagonal tiles with inset dark squares',new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.79,metalness:0
  }));
}
