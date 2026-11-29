import {profileSlab,roundedLoop} from './craft.js';
import {loft} from '../geometry-quality-kit/procedural-mesh.js';

export const DESK_TOP=1.637;

function rubbedTabletop(wood) {
 const top = wood.clone();
 // Oiled walnut has a broad reflection. The bright, narrow highlight belongs
 // on the rubbed front lip rather than on the flat beside the book.
 top.clearcoat=.07;
 top.clearcoatRoughness=.65;
 top.specularIntensity=.48;
 top.roughness=.97;
 // The slab is authored in desk coordinates. The desk's material batch retains that frame.
 // A forearm rests between the codebook and the lookup record and wraps over the front bevel.
 top.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 vDeskPosition;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeskPosition = position;');
  shader.fragmentShader = shader.fragmentShader
   .replace('#include <common>', '#include <common>\nvarying vec3 vDeskPosition;')
   .replace('#include <color_fragment>', `#include <color_fragment>
    float inFromEdge = max(0.60 - vDeskPosition.z, 0.0);
    float belowRim = max(${DESK_TOP} - vDeskPosition.y, 0.0);
    float alongGrain = vDeskPosition.x + 0.58 + 0.50 * inFromEdge;
    float reach = 0.26 + 0.026 * sin(11.0 * alongGrain);
    vec3 contactDistance = vec3(alongGrain / 0.57, inFromEdge / reach, belowRim / 0.112);
    float rubbed = 1.0 - smoothstep(0.09, 1.0, dot(contactDistance, contactDistance));
    diffuseColor.rgb *= mix(vec3(1.0), vec3(1.55, 1.78, 1.91), rubbed);
   `)
   .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    roughnessFactor *= 1.0 - 0.32 * rubbed;
   `);
 };
 return top;
}

export function buildDesk(c,root,m){
 const g=c.group(root,'workshop-desk');
 c.part(g,'moulded-tabletop-base',profileSlab([[1.475,3.52,1.06,.022],[1.492,3.6,1.14,.025],[1.515,3.63,1.17,.032],[1.535,3.7,1.24,.035],[1.595,3.7,1.24,.035],[1.606,3.655,1.195,.025]]),m.wood);
 const panelFinish=rubbedTabletop(m.bench);
 for(let i=0;i<4;i++) {
  const z=(i-1.5)*.272;
  c.block(g,'quarter-sawn-table-panel-'+i,3.391,.031,.269,[0,1.6215,z],i===1||i===3?m.honeyBench:panelFinish,.005);
 }
 for(const s of [-1,1]){
  c.block(g,'front-and-back-lipping-'+s,3.395,.031,.05,[0,1.6215,s*.571],m.rubbedWood,.006);
  c.block(g,'breadboard-end-'+s,.126,.031,1.192,[s*1.761,1.6215,0],m.endgrain,.006);
 }
 // Narrow routed beads make the broad table edge read at the overall camera.
 c.block(g,'front-edge-bead',3.59,.018,.024,[0,1.514,.588],m.rubbedWood,.007);
 c.block(g,'back-apron',3.245,.238,.07,[0,1.355,-.49],m.darkWood);
 for(const sx of [-1,1]){
  c.block(g,`side-apron:${sx}`,.075,.238,.914,[sx*1.66,1.355,-.033],m.wood);
  c.block(g,`side-inset:${sx}`,.012,.126,.72,[sx*1.703,1.36,0],m.darkWood,.004);
  c.block(g,`side-bottom-bead:${sx}`,.025,.022,.84,[sx*1.71,1.264,0],m.rubbedWood,.007);
 }
 for(const x of [-1.62,1.62])for(const z of [-.47,.47]){
  const name=`leg:${x}:${z}`;
  const sections=[[.455,.106],[.49,.121],[.54,.111],[.67,.114],[.93,.154],[.97,.175],[1.01,.175],[1.035,.155],[1.075,.162],[1.105,.19],[1.196,.19]];
  const rings=sections.map(([y,w])=>roundedLoop(w,w,.012,3).map(([a,b])=>[a,b,y]));
  c.part(g,name,loft(rings,{closeV:true,capStart:true,capEnd:true}),m.darkWood,[x,0,z]);
  c.block(g,`ferrule:${x}:${z}`,.1,.04,.1,[x,.435,z],m.patina,.009);
  c.block(g,`leg-cap:${x}:${z}`,.19,.04,.19,[x,1.216,z],m.wood,.012);
 }
 for(const x of [-1.65,-.565,.565,1.65])c.block(g,`drawer-stile:${x}`,.07,.196,.10,[x,1.36,.474],m.darkWood);
 c.block(g,'drawer-upper-rail',3.245,.025,.08,[0,1.4625,.49],m.darkWood,.007);
 c.block(g,'drawer-lower-rail',3.245,.032,.085,[0,1.252,.49],m.rubbedWood,.007);
 for(const [i,x]of [-1.11,0,1.11].entries()){
  const face=c.group(g,`drawer:${i}`,[x,1.36,.503]);
  c.block(face,'drawer-front',1.01,.175,.038,[0,0,0],m.wood,.009);
  c.block(face,'recessed-panel',.855,.118,.012,[0,0,.023],m.darkWood,.009);
  for(const s of [-1,1]){
   c.block(face,`panel-horizontal:${s}`,.91,.013,.016,[0,s*.074,.034],m.rubbedWood,.005);
   c.block(face,`panel-vertical:${s}`,.014,.153,.016,[s*.46,0,.034],m.rubbedWood,.005);
  }
  drawerHandle(c,face,m);
 }
 // A shallow open drawer stays below the original tabletop footprint.
 const lower=c.group(g,'open-drawer',[-1.035,1.015,.035]);
 c.block(g,'drawer-left-cheek',.04,.274,.92,[-1.505,1.1035,0],m.wood);
 c.block(g,'drawer-right-cheek',.055,.274,.92,[-.56,1.1035,0],m.wood);
 for(const x of [-1.455,-.6175])c.block(g,`drawer-runner:${x}`,.06,.035,.86,[x,.984,.035],m.darkWood,.004);
 c.block(lower,'drawer-bottom',.84,.027,.874,[0,0,0],m.darkWood,.005);
 for(const sx of [-1,1])c.block(lower,`drawer-side:${sx}`,.026,.14,.874,[sx*.433,.0835,0],m.endgrain,.005);
 c.block(lower,'drawer-back',.84,.14,.026,[0,.0835,-.424],m.endgrain,.005);
 c.block(lower,'drawer-front',.89,.18,.042,[0,.08,.458],m.wood,.008);
 c.block(lower,'drawer-raised-panel',.74,.115,.014,[0,.08,.487],m.darkWood,.006);
 const pull=c.group(lower,'drawer-pull',[0,.08,.469]);drawerHandle(c,pull,m);
 c.block(lower,'folded-note',.47,.014,.35,[-.18,.026,.19],m.paper,.002);
 c.block(lower,'folded-note-upper',.39,.01,.26,[-.14,.04,.22],m.paper,.002);
 // A shallow frame-and-panel cupboard on the drawer side gives the long
 // bench its working mass. The recess beside it stays clear for the chair.
 const cabinet=c.group(g,'writing-supplies-cabinet',[-1.035,0,0]);
 for(const side of [-1,1]) {
  c.block(cabinet,'case-side-'+side,.049,.444,.835,[side*.433,.745,0],m.wood,.008);
  c.block(cabinet,'door-stile-'+side,.054,.35,.039,[side*.393,.75,.424],m.rubbedWood,.005);
 }
 c.block(cabinet,'cabinet-foot-rail',.929,.061,.87,[0,.523,0],m.darkWood,.011);
 c.block(cabinet,'cabinet-back',.82,.397,.029,[0,.754,-.404],m.darkWood,.003);
 for(const y of [.574,.921])c.block(cabinet,'door-rail-'+y,.734,.042,.039,[0,y,.424],m.rubbedWood,.006);
 c.block(cabinet,'floating-door-panel',.739,.311,.026,[0,.748,.42],m.endgrain,.007);
 for(const y of [.639,.865])c.block(cabinet,'strap-hinge-'+y,.093,.022,.008,[-.393,y,.446],m.patina,.003);
 const escutcheon=c.lathe(cabinet,'cupboard-escutcheon',[[0,0],[.026,0],[.034,.005],[.029,.012],[0,.013]],[.274,.809,.437],m.brass,20);
 escutcheon.rotation.x=Math.PI/2;
 c.sweep(cabinet,'cabinet-drop-ring',[[.274,.809,.453],[.251,.79,.47],[.251,.768,.47],[.275,.751,.47],[.297,.77,.47],[.295,.790,.47],[.274,.804,.454]],.005,m.brass,7);
 // The knee space remains open; a low rear stretcher explains the frame.
 c.block(g,'rear-stretcher',3.14,.07,.08,[0,.64,-.47],m.darkWood,.012);
 return g;
}

function drawerHandle(c,g,m){
 for(const x of [-.108,.108]){
  const rose=c.lathe(g,`pull-rose:${x}`,[[0,0],[.033,0],[.037,.006],[.032,.013],[0,.013]],[x,0,.025],m.brass,20);rose.rotation.x=Math.PI/2;
  const pin=c.lathe(g,`pull-pivot:${x}`,[[0,0],[.012,0],[.012,.067],[0,.067]],[x,0,.025],m.polished,12);pin.rotation.x=Math.PI/2;
 }
 const points=Array.from({length:17},(_,i)=>{const t=i/16*Math.PI;return[.108*Math.cos(t),-.061*Math.sin(t),.09+.012*Math.sin(t)];});
 c.sweep(g,'drop-bail',points,.012,m.brass,10);
}
