import * as THREE from '../vendor/three.module.js';
import {createCraft,mergeCraft} from './craft.js';
import {buildDesk} from './desk.js';
import {buildCodebook} from './book.js';
import {buildTelegraph} from './telegraph.js';
import {buildOilLamp} from './lamp.js';
import {buildWorkingPapers} from './papers.js?v=paper-rain-1';
import {scribeChair} from './scribe-chair.js';

export function createWorkshopHero(materials,{audit=false,merge=true}={}){
 const root=new THREE.Group();root.name='crafted-workshop';
 const c=createCraft({audit}),desk=buildDesk(c,root,materials),book=buildCodebook(c,root,materials),telegraph=buildTelegraph(c,root,materials),lamp=buildOilLamp(c,root,materials);
 const papers=buildWorkingPapers(c,root,materials), chair=scribeChair(c,root,materials);
 if(merge){for(const g of [desk,book,telegraph,lamp,chair])mergeCraft(g);}
 book.traverse(o=>{o.userData.artifact='codebook';});
 // Glass stays transparent to ray picking; the book owns only its own parts.
 lamp.traverse(o=>{if(o.material?.transmission>0)o.userData.pickThrough=true;});
 return{root,desk,book,telegraph,lamp,papers};
}
