import {TAU} from './craft.js';
import {loft} from '../geometry-quality-kit/procedural-mesh.js';

export function buildOilLamp(c,root,m){
 const g=c.group(root,'oil-lamp',[-1.45,1.637,-.3]);
 c.lathe(g,'turned-foot',[[0,0],[.072,0],[.08,.012],[.08,.026],[.066,.04],[.057,.056],[.049,.073],[0,.073]],[0,0,0],m.brass,40);
 // The pressed tank has a shallow fanned lower bowl, a rolled joining seam
 // and a smooth shoulder. They catch the work light at different angles.
 const reservoirProfile=[[.049,0,0],[.052,.025,0],[.080,.060,.005],[.119,.105,.009],
   [.133,.136,.004],[.134,.146,0],[.130,.177,0],[.112,.209,0],[.073,.226,0],[.049,.238,0]];
 const sections=reservoirProfile.map(([radius,y,flute])=>Array.from({length:96},(_,i)=>{
   const theta=TAU*i/96, r=radius-flute*(.5+.5*Math.cos(12*theta));
   return [r*Math.cos(theta),r*Math.sin(theta),y];
 }));
 c.part(g,'pressed-fluted-oil-font',loft(sections,{closeV:true,capStart:true,capEnd:true}),
   m.brass,[0,.073,0],34);
 c.lathe(g,'reservoir-seam',[[.128,0],[.136,.004],[.136,.012],[.129,.016],[.128,0]],[0,.21,0],m.polished,48);
 const fill=c.group(g,'oil-fill-neck',[-.079,.276,.022]);fill.rotation.z=.47;
 c.lathe(fill,'filler-collar',[[0,0],[.032,0],[.033,.006],[.025,.012],[.023,.020],[0,.020]],[0,0,0],m.patina,24);
 c.lathe(fill,'filler-cap',[[0,0],[.029,0],[.032,.004],[.032,.014],[.027,.018],[0,.018]],[0,.017,0],m.brass,14);
 c.sweep(fill,'cap-bridge',[[-.015,.035,0],[-.012,.045,0],[.011,.045,0],[.015,.035,0]],.004,m.polished,7);
 c.lathe(g,'burner-neck',[[0,0],[.048,0],[.052,.012],[.052,.042],[.067,.053],[.068,.071],[.063,.085],[0,.085]],[0,.311,0],m.patina,32);
 const vent=c.group(g,'burner-vents',[0,.366,0]);
 for(let i=0;i<12;i++){
  const a=i*TAU/12,r=.066;const louvre=c.block(vent,`vent:${i}`,.017,.036,.006,[r*Math.cos(a),0,r*Math.sin(a)],m.brass,.002);louvre.rotation.y=Math.PI/2-a;
 }
 c.lathe(g,'wick-holder',[[0,0],[.021,0],[.023,.016],[.018,.027],[0,.027]],[0,.397,0],m.iron,16);
 const outer=[[.065,0],[.082,.045],[.091,.12],[.087,.19],[.073,.25],[.052,.30],[.049,.41],[.056,.468]];
 const shell=[...outer,...outer.slice().reverse().map(([r,y])=>[r-.0045,y])];shell.push(outer[0]);
 const chimney=c.lathe(g,'glass-chimney',shell,[0,.386,0],m.glass,48);chimney.castShadow=false;chimney.userData.pickThrough=true;
 const lip=c.lathe(g,'rolled-chimney-rim',[[.052,0],[.055,-.002],[.058,0],[.058,.004],
   [.056,.007],[.052,.005],[.051,.002],[.052,0]],[0,.853,0],m.glass,48);
 lip.castShadow=false;lip.userData.pickThrough=true;
 for(let i=0;i<3;i++){
  const a=i*TAU/3;const points=[[.07,.377],[.079,.397],[.082,.433]].map(([r,y])=>[r*Math.cos(a),y,r*Math.sin(a)]);
  c.sweep(g,`chimney-clip:${i}`,points,.004,m.brass,8);
 }
 const knob=c.lathe(g,'wick-wheel',[[0,0],[.027,0],[.031,.007],[.031,.018],[.025,.022],[0,.022]],[.065,.351,0],m.polished,20);knob.rotation.z=-Math.PI/2;
 c.lathe(g,'flame-envelope',[[0,0],[.018,.015],[.024,.04],[.014,.075],[.008,.106],[0,.142]],[0,.42,0],m.flame,20).castShadow=false;
 c.lathe(g,'flame-heart',[[0,0],[.012,.016],[.012,.035],[0,.076]],[.002,.423,.015],m.flameCore,16).castShadow=false;
 g.userData.flameDatum=[0,.47,0];
 return g;
}
