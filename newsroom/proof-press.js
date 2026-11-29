import * as THREE from '../vendor/three.module.js';
import {createCraft,mergeCraft,profileSlab} from '../workshop/craft.js';

// An interpretive hand cylinder proof press. The bed runs along Z through
// the impression cylinder; the driving wheel shares its transverse axle.
export function buildProofPress(parent,finishes,page) {
  const c=createCraft();
  const root=c.group(parent,'Bench proof press / newsroom',[-1.2,0,-2.75]);
  root.rotation.y=-.23;
  const hardware=c.group(root,'Cast frame, bed and transmission');
  const {casting,castLip,steel,brass,ink,oak}=finishes;
  const bed=1.32, axle=bed+.193, axleZ=-.145;
  function crossShaft(name,x,y,z,profile,mat,segments=32) {
    const shaft=c.lathe(hardware,name,profile,[x,y,z],mat,segments);
    shaft.rotation.z=-Math.PI/2;return shaft;
  }
  function sideCasting(side) {
    // An open casting gives each cheek a load-bearing arch below the slideway.
    // For rotation about Y, local X=-Z, local Y=the actual height.
    const outline=new THREE.Shape();
    outline.moveTo(-.49,.458);outline.lineTo(-.49,.548);
    outline.quadraticCurveTo(-.40,.604,-.393,.683);outline.lineTo(-.372,1.172);
    outline.quadraticCurveTo(-.39,1.217,-.457,1.24);outline.lineTo(-.457,1.329);
    outline.lineTo(-.127,1.329);outline.quadraticCurveTo(-.045,1.34,-.004,1.493);
    outline.quadraticCurveTo(.028,1.61,.144,1.642);
    outline.quadraticCurveTo(.255,1.655,.287,1.534);
    outline.lineTo(.335,1.349);outline.lineTo(.475,1.33);outline.lineTo(.475,1.239);
    outline.quadraticCurveTo(.391,1.216,.377,1.16);outline.lineTo(.405,.66);
    outline.quadraticCurveTo(.416,.59,.489,.54);outline.lineTo(.489,.458);
    outline.lineTo(.32,.458);outline.lineTo(.296,.559);
    outline.quadraticCurveTo(.03,.66,-.30,.55);outline.lineTo(-.318,.458);outline.closePath();
    const opening=new THREE.Path();
    opening.moveTo(-.284,.71);opening.quadraticCurveTo(0,.795,.302,.71);
    opening.lineTo(.27,1.105);opening.quadraticCurveTo(.237,1.195,.14,1.195);
    opening.lineTo(-.12,1.195);opening.quadraticCurveTo(-.239,1.197,-.255,1.125);opening.closePath();
    outline.holes.push(opening);
    const geo=new THREE.ExtrudeGeometry(outline,{depth:.059,bevelEnabled:true,bevelThickness:.008,bevelSize:.009,bevelSegments:2,curveSegments:10});
    const m=new THREE.Mesh(geo,casting);m.name='Arched cast iron cheek '+side;m.rotation.y=Math.PI/2;
    m.position.x=side*.31-.0295;m.castShadow=m.receiveShadow=true;hardware.add(m);
    for(const z of [-.408,.41]){
      c.block(hardware,'Bolted splayed foot',.145,.040,.18,[side*.31,.438,z],castLip,.009);
      c.screw(hardware,'Foot fastener',side*.358,.459,z,steel,.012);
    }
    crossShaft('Split journal brass bush',side*.346,axle,axleZ,
      [[0,-.018],[.098,-.018],[.106,-.009],[.106,.012],[.089,.020],[0,.020]],brass);
    c.block(hardware,'Journal cap',.092,.033,.151,[side*.315,axle+.089,axleZ],castLip,.008);
    for(const z of [axleZ-.051,axleZ+.051])c.screw(hardware,'Cap nut',side*.312,axle+.108,z,steel,.012);
    c.block(hardware,'Machined slideway',.069,.054,.94,[side*.269,bed-.057,0],steel,.009);
  }
  sideCasting(-1);sideCasting(1);
  for(const z of [-.37,.37])
    crossShaft('Frame tie and spacer',0,.77,z,[[0,-.328],[.03,-.328],[.03,.328],[0,.328]],castLip);
  c.part(hardware,'Sliding iron bed',profileSlab([[bed-.065,.545,1.017,.031],[bed-.056,.579,1.052,.030],
    [bed-.011,.579,1.052,.03],[bed,.567,1.042,.032]]),steel);
  c.block(hardware,'Tympan and bearer',.533,.023,.924,[0,bed+.011,0],ink,.008);
  crossShaft('Continuous keyed axle',0,axle,axleZ,[[0,-.398],[.033,-.398],[.033,.465],[0,.465]],steel,28);
  crossShaft('Impression cylinder',0,axle,axleZ,[[0,-.262],[.135,-.262],[.163,-.249],
    [.168,-.237],[.168,.237],[.163,.249],[.135,.262],[0,.262]],castLip,52);
  crossShaft('Packing on cylinder',0,axle,axleZ,[[.165,-.226],[.169,-.226],[.170,-.214],
    [.170,.214],[.169,.226],[.165,.226],[.165,-.226]],ink,52);
  const wheelX=.411,radius=.273;
  crossShaft('Turned handwheel rim',wheelX,axle,axleZ,
    [[radius-.018,-.017],[radius-.010,-.034],[radius+.009,-.034],[radius+.021,-.015],
    [radius+.021,.015],[radius+.009,.034],[radius-.010,.034],[radius-.018,.017],[radius-.018,-.017]],casting,52);
  crossShaft('Flywheel boss with retaining nut',wheelX,axle,axleZ,
    [[0,-.046],[.068,-.046],[.076,-.028],[.076,.029],[.047,.046],[.032,.058],[0,.058]],steel,32);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5+.38;
    const polar=(r,theta,x=wheelX)=>[x,axle+r*Math.sin(theta),axleZ+r*Math.cos(theta)];
    c.sweep(hardware,'Swept cast spoke', [polar(.047,a-.08),polar(.116,a+.09),polar(.191,a+.21),polar(.265,a+.22)],.019,castLip,9);
    if(i===0){
      const [x,y,z]=polar(radius,a+.22);
      crossShaft('Crank shoulder pin',x+.039,y,z,[[0,-.027],[.031,-.027],[.027,.028],[.016,.044],[0,.044]],brass);
      crossShaft('Hand turned wood crank grip',x+.074,y,z,[[0,0],[.018,0],[.023,.014],[.024,.053],[.031,.078],[.025,.092],[0,.097]],oak);
    }
  }
  for(const z of [-.40,.40]) c.block(hardware,'Bed stop',.066,.030,.039,[.238,bed+.030,z],brass,.004);
  mergeCraft(hardware);
  // Retain the newspaper's original document material and object picking id.
  const sheet=page(root,.48,.344,-.012,bed+.031,.205,-.018);
  // Keep the undulating printed face above its backing even at the lowest curl.
  sheet.children[0].position.y=.014;
  return root;
}
