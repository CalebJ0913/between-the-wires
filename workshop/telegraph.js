import {TAU,profileSlab} from './craft.js';
import {fitLineTerminal} from '../cable.js';
import {Vector3} from '../vendor/three.module.js';

export function buildTelegraph(c,root,m){
 const g=c.group(root,'telegraph-assembly',[1.1,1.637,-.03]);
 c.part(g,'walnut-instrument-plinth',profileSlab([[0,.77,.48,.04],[.012,.79,.5,.04],[.057,.79,.5,.04],[.078,.75,.46,.035]]),m.darkWood);
 c.block(g,'brass-instrument-bed',.665,.018,.385,[0,.087,0],m.patina,.016);
 for(const x of [-.295,.295])for(const z of [-.15,.15])c.screw(g,`bed-fastener:${x}:${z}`,x,.096,z,m.polished,.016);
 for(const x of [-.155,.155]){
  const bobbin=c.group(g,`electromagnet:${x}`,[x,.096,-.084]);
  c.lathe(bobbin,'winding-spool',[[0,0],[.09,0],[.098,.014],[.098,.03],[.071,.036],[.071,.233],[.098,.239],[.098,.258],[.09,.267],[0,.267]],[0,0,0],m.ebony);
  c.lathe(bobbin,'iron-pole',[[0,0],[.043,0],[.043,.047],[.035,.054],[0,.054]],[0,.267,0],m.iron,24);
  c.lathe(bobbin,'brass-flange',[[.045,0],[.093,0],[.093,.009],[.045,.009],[.045,0]],[0,.267,0],m.brass,28);
  const wire=[];for(let i=0;i<=280;i++){const t=i/280;wire.push([.079*Math.cos(t*TAU*19),.043+t*.181,.079*Math.sin(t*TAU*19)]);}
  c.sweep(bobbin,'continuous-copper-winding',wire,.0042,m.copper,6);
  c.sweep(g,`coil-lead:${x}`,[[x+.079,.14,-.084],[x+.102,.13,-.04],[x+.12,.125,.08],[x+.12,.13,.146]],.006,m.ebony,8);
 }
 for(const x of [-.285,.285]){
  c.lathe(g,`support-column:${x}`,[[0,0],[.029,0],[.036,.013],[.025,.027],[.018,.3155],[.027,.3275],[.027,.3455],[0,.3455]],[x,.096,-.082],m.brass,20);
  c.screw(g,`column-nut:${x}`,x,.4705,-.082,m.polished,.027);
 }
 c.block(g,'armature-crosshead',.61,.029,.065,[0,.456,-.082],m.brass,.009);
 c.block(g,'armature-iron-strip',.398,.018,.067,[0,.4325,-.082],m.iron,.007);
 const pivot=c.lathe(g,'lever-pivot',[[0,0],[.029,0],[.029,.11],[0,.11]],[.06,.198,.042],m.brass,20);pivot.rotation.x=Math.PI/2;
 for(const z of [.04,.14])c.block(g,`key-pedestal:${z}`,.063,.108,.029,[.06,.15,z],m.brass,.008);
 const arm=c.block(g,'key-lever',.445,.021,.044,[-.08,.218,.09],m.polished,.008);arm.rotation.z=-.035;
 c.lathe(g,'ebony-key-knob',[[0,0],[.045,0],[.06,.014],[.062,.036],[.05,.049],[0,.052]],[-.276,.223,.09],m.ebony,28);
 c.lathe(g,'adjustable-contact',[[0,0],[.027,0],[.027,.027],[.012,.031],[.012,.094],[.025,.097],[.025,.111],[0,.111]],[.18,.096,.09],m.brass,18);
 const spring=[];for(let i=0;i<=90;i++){const t=i/90;spring.push([.023*Math.cos(t*TAU*6)-.03,.114+t*.087,.09+.023*Math.sin(t*TAU*6)]);}
 c.sweep(g,'return-spring',spring,.003,m.iron,6);
 c.lathe(g,'spare-binding-post',[[0,0],[.023,0],[.023,.025],[.014,.03],[.014,.075],[.028,.079],[.028,.099],[0,.103]],[-.288,.096,.17],m.brass,18);
 c.screw(g,'spare-terminal-nut',-.288,.196,.17,m.polished,.022);
 const contact=fitLineTerminal(c,g,[.288,.096,.17],0,m);
 g.userData.cableDatum=g.worldToLocal(contact.getWorldPosition(new Vector3())).toArray();
 return g;
}
