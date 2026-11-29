import * as THREE from '../vendor/three.module.js';
import {brassSurface,paperSurface} from '../surface-library.js';
import {benchMaps,joineryMaps} from '../captured-surfaces.js';
import {createWorkingPaperInk} from './working-paper-ink.js?v=paper-rain-1';

export function createWorkshopMaterials(codeTexture){
 const paper=paperSurface(),brass=brassSurface();
 const slip=kind=>new THREE.MeshStandardMaterial({
  map:createWorkingPaperInk(kind),color:0xd7c6a9,bumpMap:paper.bumpMap,bumpScale:.0007,roughness:.98
 });
 const timber=(color,roughness=.85,maps=joineryMaps())=>{
  const m=new THREE.MeshPhysicalMaterial({...maps,color,roughness,normalScale:new THREE.Vector2(.32,.32),clearcoat:.08,clearcoatRoughness:.62,vertexColors:true});
  m.userData.timber=true;
  return m;
 };
 const metal=(color,roughness=.6)=>new THREE.MeshStandardMaterial({...brass,color,metalness:1,roughness,bumpScale:.003});
 const edgeData=new Uint8Array(64*256*4);
 for(let j=0;j<256;j++)for(let i=0;i<64;i++){const k=(j*64+i)*4,d=(j%7===0?27:0)+Math.sin(j*.5)*4+Math.sin(i*.2+j)*2;edgeData.set([213-d,193-d,156-d,255],k);}
 const edgeMap=new THREE.DataTexture(edgeData,64,256);edgeMap.colorSpace=THREE.SRGBColorSpace;edgeMap.magFilter=THREE.LinearFilter;edgeMap.minFilter=THREE.LinearMipmapLinearFilter;edgeMap.generateMipmaps=true;edgeMap.needsUpdate=true;
 return{
  note:slip('note'),record:slip('record'),dispatch:slip('dispatch'),
  wood:timber(0xe9d4b8),endgrain:timber(0xf6e5ca,.93),darkWood:timber(0xc9b29a,.96),rubbedWood:timber(0xf5e3c9,.80),
  bench:timber(0xf6e6d3,.9,benchMaps()),honeyBench:timber(0xf0d7b9,.88,benchMaps()),
  brass:metal(0xffedc3,.7),polished:metal(0xfff1c8,.42),patina:metal(0xccbd95,.90),
  iron:new THREE.MeshStandardMaterial({color:0x242721,metalness:.72,roughness:.43}),
  copper:new THREE.MeshStandardMaterial({color:0x7e4a28,metalness:.83,roughness:.48}),
  ebony:new THREE.MeshPhysicalMaterial({color:0x201b16,roughness:.36,clearcoat:.3}),
  cover:new THREE.MeshStandardMaterial({color:0x534534,roughness:.84,bumpMap:paper.bumpMap,bumpScale:.006}),
  paper:new THREE.MeshStandardMaterial({...paper,color:0xeadfc9,roughness:1,bumpScale:.002}),
  edges:new THREE.MeshStandardMaterial({map:edgeMap,color:0xffefd6,roughness:.98}),
  archival:new THREE.MeshStandardMaterial({map:codeTexture,color:0xf6e9d4,roughnessMap:paper.roughnessMap,bumpMap:paper.bumpMap,bumpScale:.0015,roughness:1}),
  thread:new THREE.MeshStandardMaterial({color:0xc4a77a,roughness:1}),
  ribbon:new THREE.MeshStandardMaterial({color:0x64402e,roughness:.9}),
  glass:new THREE.MeshPhysicalMaterial({color:0xe1e8de,transmission:.96,thickness:.008,ior:1.46,roughness:.04,metalness:0,clearcoat:.12,attenuationColor:0xe5d7ba,attenuationDistance:1.6,side:THREE.FrontSide}),
  flame:new THREE.MeshBasicMaterial({color:0xffb64d,toneMapped:false}),
  flameCore:new THREE.MeshBasicMaterial({color:0xfff0bd,toneMapped:false})
 };
}
