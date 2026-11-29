import * as THREE from 'three';
import {createColoredBatch} from './orbit-harbor.js?v=bindery-1';

const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const unit=v(1,1,1), identity=new THREE.Quaternion();
const enamel=0x3c514c, nickel=0x99a29b, darkSteel=0x545e5b, rubber=0x303332, leather=0x806344;

function ring(batch,centre,radius,gauge,colour) {
  const g=new THREE.TorusGeometry(radius,gauge,6,40);
  batch.solid(g,centre,unit,identity,colour);
  g.dispose();
}

// The wheel and fork turn together about the inclined steering column.
function wheel(batch,x) {
  const hub=v(x,.348,0);
  ring(batch,hub,.324,.024,rubber);
  ring(batch,hub,.303,.012,nickel);
  batch.beam(v(x,.348,-.065),v(x,.348,.065),.027,darkSteel);
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12, side=i%2 ? 1 : -1;
    const start=v(x+.019*Math.cos(angle+side*.8),.348+.019*Math.sin(angle+side*.8),side*.042);
    const end=v(x+.299*Math.cos(angle),.348+.299*Math.sin(angle),side*.002);
    batch.beam(start,end,.0048,i%3===0?0x818d88:0x747e79);
  }
}

function guard(batch,x,a,b) {
  const point=(angle,across)=>v(x+Math.cos(angle)*(.38-.014*Math.abs(across)),
    .348+Math.sin(angle)*(.38-.014*Math.abs(across)),across*.045);
  for(let i=0;i<19;i++){
    const t=a+(b-a)*i/19, s=a+(b-a)*(i+1)/19;
    for(const j of [-1,0])batch.quad(point(t,j),point(s,j),point(s,j+1),point(t,j+1),
      j<0?0x71807a:0x566c66);
  }
}

export function makeBinderyBicycle(material) {
  const root=new THREE.Group();root.name='Roadster at the bindery';
  const back=createColoredBatch(), steering=createColoredBatch();
  const rear=-.55,front=.58,crank=v(-.095,.305,0),seat=v(-.26,.765,0);
  const head=v(.36,.805,0),headFoot=v(.405,.652,0);
  wheel(back,rear);guard(back,rear,.20,3.44);
  back.beam(seat,head,.025,enamel);back.beam(crank,seat,.030,enamel);
  back.beam(headFoot,crank,.031,enamel);back.beam(headFoot,head,.034,nickel);
  for(const side of [-1,1]){
    const axle=v(rear,.348,side*.063);
    back.beam(crank,axle,.015,enamel);back.beam(seat,axle,.014,enamel);
    back.beam(axle,v(rear-.28,.58,side*.040),.007,darkSteel);
  }
  back.beam(seat,v(-.295,.87,0),.018,nickel);
  // Hand-shaped leather top with a narrow nose and two sprung rear mounts.
  const saddle=[[-.435,.068,.890],[-.385,.115,.924],[-.310,.103,.917],[-.235,.040,.897],[-.145,.023,.894]];
  for(let i=1;i<saddle.length;i++){
    const [xa,wa,ha]=saddle[i-1],[xb,wb,hb]=saddle[i];
    for(const side of [-1,1]){
      back.quad(v(xa,ha,0),v(xa,ha-.013,side*wa),v(xb,hb-.013,side*wb),v(xb,hb,0),leather);
      back.quad(v(xa,ha-.013,side*wa),v(xa,ha-.034,side*wa),v(xb,hb-.034,side*wb),v(xb,hb-.013,side*wb),0x634b39);
    }
  }
  for(const side of [-1,1])back.cord([v(-.394,.888,side*.065),v(-.40,.833,side*.068),v(-.31,.828,side*.043),v(-.19,.873,side*.019)],.008,darkSteel);
  ring(back,v(crank.x,crank.y,.065),.089,.009,nickel);
  for(const phase of [0,Math.PI/2]){
    const dx=Math.cos(phase)*.086,dy=Math.sin(phase)*.086;
    back.beam(v(crank.x-dx,crank.y-dy,.065),v(crank.x+dx,crank.y+dy,.065),.005,darkSteel);
  }
  for(const sign of [-1,1]){
    back.beam(v(rear,.348+sign*.033,.072),v(crank.x,crank.y+sign*.093,.072),.007,darkSteel);
    const pedal=crank.clone().add(v(sign*.085,-sign*.072,sign*.090));
    back.beam(v(crank.x,crank.y,sign*.068),pedal,.012,nickel);
    back.box(pedal.x,pedal.y,sign*.136,.080,.026,.080,rubber);
  }
  wheel(steering,front);guard(steering,front,.44,2.79);
  for(const side of [-1,1])steering.cord([headFoot,v(.47,.60,side*.057),v(.50,.43,side*.064),v(front,.348,side*.064)],.016,enamel);
  steering.beam(head,v(.326,.927,0),.017,nickel);
  steering.beam(v(.326,.927,0),v(.374,.944,0),.018,nickel);
  for(const side of [-1,1]){
    const hand=v(.272,.936,side*.234);
    steering.cord([v(.374,.944,0),v(.377,.955,side*.131),v(.338,.944,side*.201),hand],.012,nickel);
    steering.beam(hand,v(.202,.936,side*.259),.020,0x594f41);
  }
  const frame=back.mesh(material), fork=steering.mesh(material);
  const steerRotation=new THREE.Quaternion().setFromAxisAngle(head.clone().sub(headFoot).normalize(),-.19);
  fork.quaternion.copy(steerRotation);
  fork.position.copy(head).sub(head.clone().applyQuaternion(steerRotation));
  // A parked rear stand meets the flagstones; tyres bear on the same plane.
  const stand=createColoredBatch();
  for(const side of [-1,1])stand.beam(v(rear,.347,side*.065),v(rear-.135,.006,side*.118),.009,darkSteel);
  stand.beam(v(rear-.135,.006,-.118),v(rear-.135,.006,.118),.009,darkSteel);
  root.add(frame,fork,stand.mesh(material));
  return root;
}
