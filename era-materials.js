import * as THREE from 'three';
import {material} from './materials.js';
import {joineryMaps,plasterMaps,limewashMaps} from './captured-surfaces.js';
import {lacquerSurface} from './surface-library.js';

export function createEraMaterials(base){
 const oldWood=joineryMaps(),newsWood=joineryMaps(),paint=lacquerSurface();
 const physical=opts=>new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:1,...opts});
 const e={
  workshopWood:physical({...oldWood,color:0xe6d6c4,normalScale:new THREE.Vector2(.48,.48),clearcoat:.12,clearcoatRoughness:.56}),
  workshopEdge:physical({...oldWood,color:0xa58c70,bumpScale:.015,clearcoat:.08,clearcoatRoughness:.6}),
  workshopWall:material(0xffffff,{...plasterMaps(),color:0xebd5bb,normalScale:new THREE.Vector2(.62,.62),roughness:1}),
  newsWood:physical({...newsWood,color:0xe8ddd3,normalScale:new THREE.Vector2(.36,.36),clearcoat:.38,clearcoatRoughness:.33}),
  newsPaint:physical({...paint,bumpScale:.004,clearcoat:.46,clearcoatRoughness:.28,metalness:0}),
  newsWall:material(0xffffff,{...limewashMaps(),color:0xcad0c3,normalScale:new THREE.Vector2(.35,.35),roughness:1}),
  newsMetal:material(0x26332f,{metalness:.72,roughness:.38}),
  nickel:material(0xb8b5a0,{metalness:1,roughness:.3}),
  oldBrass:base.brass.clone()
 };
 for(const name of ['workshopWood','workshopEdge','newsWood','newsPaint'])e[name].userData.grained=true;
 function apply(root,era){const map=era==='workshop'?new Map([[base.wood,e.workshopWood],[base.edge,e.workshopEdge],[base.brass,e.oldBrass]]):new Map([[base.wood,e.newsWood],[base.edge,e.newsPaint],[base.dark,e.newsMetal],[base.brass,e.nickel]]);root.traverse(o=>{if(o.isMesh&&map.has(o.material))o.material=map.get(o.material);});}
 return {...e,apply};
}
