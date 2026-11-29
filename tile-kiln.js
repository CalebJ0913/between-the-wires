// Clay finish shared by the portable GLB and the live viewer.
import * as THREE from './vendor/three.module.js';

function hash(x,y) {
  let h = Math.imul(x+11,1597334677) ^ Math.imul(y-7,3812015801);
  h = Math.imul(h^(h>>>15),2246822519);
  return ((h^(h>>>13))>>>0)/4294967296;
}
function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j;
  const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(i,j),hash(i+1,j),sx),
    THREE.MathUtils.lerp(hash(i,j+1),hash(i+1,j+1),sx),sy);
}
function texture(bytes,size,name,colorSpace=THREE.NoColorSpace) {
  const map=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
  map.name=name;map.colorSpace=colorSpace;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  return map;
}

export function kilnMaterials(eave, pitchWidth) {
  const size=512, relief=new Float32Array(size*size), pigment=new Uint8Array(size*size*4);
  const packing=new Uint8Array(size*size*4), normal=new Uint8Array(size*size*4);
  for(let row=0;row<size;row++) for(let col=0;col<size;col++){
    const x=((col+.5)/size*2-1)*eave,z=((row+.5)/size*2-1)*eave;
    const patch=noise(x*2.1+8,z*2.4),scale=noise(x*14,z*13);
    const grit=hash(col+30,row-79),inclusion=Math.max(0,scale-.52)*Math.max(0,grit-.32)*4.0;
    const pit=Math.max(0,.27-scale)*Math.max(0,.56-grit)*5;
    // Iron flecks, darker porous pits and small pale mineral inclusions survive the kiln.
    const lum=219+13*(patch-.5)+17*(scale-.5)+15*(grit-.5)+49*inclusion-48*pit;
    const i=(row*size+col)*4;
    pigment.set([Math.min(255,lum+5.5*patch),Math.min(255,lum),Math.min(255,lum-4*patch),255],i);
    relief[row*size+col]=.48*scale+.14*grit+.42*inclusion-.42*pit;
    // Water collects in the pans and intermittently films an adjacent shoulder.
    const onFront=Math.abs(z)>Math.abs(x)*.84;
    const across=onFront?x:z, flow=onFront?z:x;
    const u=(across+eave)/pitchWidth;
    const channel=(1+Math.cos(2*Math.PI*(u+.025*Math.sin(4.6*flow))))*.5;
    const film=THREE.MathUtils.smoothstep(.63*noise(across*5+2,flow*1.15)+.37*patch+.18*channel,.34,.86);
    packing.set([255, Math.round(255*(.89-.38*film+.07*(grit-.5))),0,255],i);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const idx=y*size+x;
    const slopeX=relief[y*size+Math.min(size-1,x+1)]-relief[y*size+Math.max(0,x-1)];
    const slopeY=relief[Math.min(size-1,y+1)*size+x]-relief[Math.max(0,y-1)*size+x];
    const len=Math.hypot(slopeX,slopeY,1);
    normal.set([Math.round(127.5*(1-slopeX/len)),Math.round(127.5*(1-slopeY/len)),Math.round(127.5*(1+1/len)),255],idx*4);
  }
  const common={vertexColors:true,metalness:0,side:THREE.DoubleSide,forceSinglePass:true};
  const ceramic=new THREE.MeshStandardMaterial({...common,
    map:texture(pigment,size,'Kiln fired clay - mineral and soot',THREE.SRGBColorSpace),
    normalMap:texture(normal,size,'Clay pores and coarse mineral bodies'),
    normalScale:new THREE.Vector2(.55,.55),
    roughnessMap:texture(packing,size,'Capillary films and dry clay'),roughness:1});
  ceramic.name='Rain-washed dark clay and exposed fired edges';
  const wood=new THREE.MeshStandardMaterial({...common,roughness:.83});wood.name='Dark timber backing';
  const ridge=ceramic.clone();ridge.name='Hand set ridge caps and lime bedding';ridge.roughness=.97;
  return [ceramic,wood,ridge];
}
