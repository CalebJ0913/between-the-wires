import * as THREE from './vendor/three.module.js';
import {joineryMaps} from './captured-surfaces.js';

const mix = THREE.MathUtils.lerp;
const fract = x => x - Math.floor(x);
function noise(x,y) {
  const ix=Math.floor(x), iy=Math.floor(y);
  const hash=(i,j)=>{
    let n=Math.imul(i,1597334677)^Math.imul(j,3812015801);
    n=Math.imul(n^(n>>>15),2246822519);
    return ((n^(n>>>13))>>>0)/4294967295;
  };
  const fx=fract(x),fy=fract(y);
  const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return mix(mix(hash(ix,iy),hash(ix+1,iy),u),mix(hash(ix,iy+1),hash(ix+1,iy+1),u),v);
}

// All three glTF-standard maps come from the same colour, height and polish samples.
function finish(name,w,h,field,normalStrength,wrap) {
  const albedo=new Uint8ClampedArray(w*h*4), packed=new Uint8ClampedArray(w*h*4), normal=new Uint8ClampedArray(w*h*4);
  const heights=new Float32Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    const k=i+j*w;
    const [r,g,b,z,roughness]=field(i/w,j/h);
    const gain=255*roughness;
    albedo.set([r,g,b,255],k*4);packed.set([255,gain,0,255],k*4);heights[k]=z;
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const l=Math.max(0,i-1)+j*w,r=Math.min(w-1,i+1)+j*w;
    const t=i+Math.max(0,j-1)*w,b=i+Math.min(h-1,j+1)*w;
    // Canvas rows descend; the sampled texture's V axis points upwards.
    const x=(heights[l]-heights[r])*normalStrength,y=(heights[b]-heights[t])*normalStrength;
    const nz=1/Math.hypot(x,y,1);
    normal.set([127.5*(1+x*nz),127.5*(1+y*nz),127.5*(1+nz),255],(i+j*w)*4);
  }
  function map(data,kind) {
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    canvas.getContext('2d').putImageData(new ImageData(data,w,h),0,0);
    const tex=new THREE.CanvasTexture(canvas);
    if(kind==='base colour')tex.colorSpace=THREE.SRGBColorSpace;
    if(wrap)tex.wrapS=tex.wrapT=THREE.MirroredRepeatWrapping;
    tex.anisotropy=4;tex.name=name+' / '+kind;
    return tex;
  }
  return new THREE.MeshStandardMaterial({name,map:map(albedo,'base colour'),normalMap:map(normal,'normal'),
    roughnessMap:map(packed,'roughness'),roughness:1,metalness:0});
}

export function createHouseFinishes() {
  const wood=new THREE.MeshStandardMaterial({name:'Mortised chestnut post / timber and sash',...joineryMaps(),color:0xfff7ee,roughness:.83,metalness:0});
  const endGrain=wood.clone();endGrain.name='Worn edges / dark wax';endGrain.color.set(0xdfccaf);endGrain.roughness=.94;
  const stone=finish('Dressed blue limestone / column plinth',256,256,(u,v)=>{
    const bed=noise(u*9+8,v*29+.41*u),aggregate=noise(u*112,v*104),weather=noise(u*3+17,v*4);
    const inclusions=Math.max(0,(aggregate-.66))*40;
    const value=16*(bed-.5)+22*(aggregate-.5)+20*(weather-.5)-inclusions;
    return [116+value,121+value,115+value,.45+.16*bed+.24*aggregate,.74+.20*aggregate];
  },1.0,true);
  const pins=new THREE.MeshStandardMaterial({name:'End-grain fastening pegs',color:0x6f4d30,roughness:.73});

  return {wood,edge:endGrain,stone,pins};
}

export function finishPlaster(walls,material,side) {
  const study=side==='study';
  walls.traverse(o=>{
    if(o.material!==material)return;
    const p=o.geometry.attributes.position,uv=o.geometry.attributes.uv;
    for(let i=0;i<p.count;i++){
      const along=study ? -o.position.z-p.getZ(i) : o.position.x+p.getX(i);
      uv.setXY(i,(along+3.6)/7.2,(o.position.y+p.getY(i)-.42)/4);
    }
  });

}
