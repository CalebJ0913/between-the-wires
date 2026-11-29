import * as THREE from './vendor/three.module.js';
import { createHouseFinishes, finishPlaster } from './house-finishes.js';


function octagon(x,z,cut) {
  const a=x/2,b=z/2,c=Math.min(cut,a*.63,b*.63);
  return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]];
}

// Rows describe the real ledges, sloping shoulders and reveals in a profile.
function shapedStock(rows) {
  const points=[], a=new THREE.Vector3(),b=new THREE.Vector3(),n=new THREE.Vector3();
  const normals=[];
  function tri(p,q,r) {
    a.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);b.set(r[0]-p[0],r[1]-p[1],r[2]-p[2]);
    n.crossVectors(a,b).normalize();
    points.push(...p,...q,...r);for(let i=0;i<3;i++)normals.push(n.x,n.y,n.z);
  }
  const loops=rows.map(([y,w,d,c])=>octagon(w,d,c).map(([x,z])=>[x,y,z]));
  for(let i=1;i<loops.length;i++){
    const lo=loops[i-1],hi=loops[i];
    for(let j=0;j<8;j++){
      const k=(j+1)%8;tri(lo[j],hi[j],hi[k]);tri(lo[j],hi[k],lo[k]);
    }
  }
  for(let i=1;i<7;i++){
    tri(loops[0][0],loops[0][i],loops[0][i+1]);
    tri(loops.at(-1)[0],loops.at(-1)[i+1],loops.at(-1)[i]);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  return g;
}

function joinery(parent,name){
  const bins=new Map(),p=new THREE.Vector3(),n=new THREE.Vector3(),identity=new THREE.Matrix4();
  const m=new THREE.Matrix4(),basis=new THREE.Matrix3(),orient=new THREE.Quaternion(),unit=new THREE.Vector3(1,1,1);
  const position=new THREE.Vector3(),euler=new THREE.Euler();
  function place(geo,material,x,y,z,rotX=0,rotY=0,rotZ=0,world=identity) {
    const binsForMat=bins.get(material)??{point:[],normal:[],uv:[]};
    bins.set(material,binsForMat);
    const g=geo.index?geo.toNonIndexed():geo;
    g.computeBoundingBox();
    const size=g.boundingBox.getSize(new THREE.Vector3()).toArray();
    const long=[0,1,2].sort((a,b)=>size[b]-size[a]);
    position.set(x,y,z);orient.setFromEuler(euler.set(rotX,rotY,rotZ));
    m.compose(position,orient,unit).premultiply(world);basis.getNormalMatrix(m);
    const ps=g.attributes.position,ns=g.attributes.normal;
    for(let i=0;i<ps.count;i++){
      p.fromBufferAttribute(ps,i);n.fromBufferAttribute(ns,i);
      const face=Math.abs(n.y)>.85?1:Math.abs(n.x)>Math.abs(n.z)?0:2;
      const u=long.find(axis=>axis!==face),v=long.find(axis=>axis!==face&&axis!==u);
      binsForMat.uv.push(p.getComponent(u)/2.8+x*.17+y*.11+z*.13,p.getComponent(v)/.67+(.17*x+.24*z));
      p.applyMatrix4(m);n.applyMatrix3(basis).normalize();
      binsForMat.point.push(p.x,p.y,p.z);binsForMat.normal.push(n.x,n.y,n.z);
    }
    if(g!==geo)g.dispose();geo.dispose();
  }
  function rail(mat,w,h,d,x,y,z,rot=0) {
    const cut=Math.min(w*.08,h*.22,d*.19,.011),top=h/2,lip=Math.min(cut,top*.24);
    const g=shapedStock([[-top,w-lip,d-lip,cut],[-top+lip,w,d,cut],[top-lip,w,d,cut],[top,w-lip,d-lip,cut]]);
    place(g,mat,x,y,z,0,rot);
  }
  function finish(){
    for(const [material,a] of bins){
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.point,3));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(a.normal,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(a.uv,2));
      g.computeBoundingSphere();
      const mesh=new THREE.Mesh(g,material);mesh.name=name+' / '+material.name;
      mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
    }
  }
  return {place,rail,finish};
}

function makeProfile(out,depth,curve) {
  out.closePath();
  const g=new THREE.ExtrudeGeometry(out,{depth,curveSegments:curve,bevelEnabled:true,
    bevelSize:.008,bevelThickness:.006,bevelSegments:1});
  return g.translate(0,0,-depth/2);
}

export function buildColumnFrame(parent,mat) {
  const set=joinery(parent,'Mortised post frame');
  const corners=[[-3.60,-3.60],[-3.60,3.60],[3.60,-3.60],[3.60,3.60]];
  for(const [x,z] of corners){
    const corner=x>0&&z>0, w=corner?.236:.270;
    const foot=corner?.40:.46;
    // The post sits in a rebated stone seat. Its top clears the existing cable saddles.
    set.place(shapedStock([[.413,foot-.03,foot-.03,.025],[.434,foot,foot,.035],
      [.555,foot,foot,.035],[.582,foot-.045,foot-.045,.038],
      [.644,foot-.055,foot-.055,.045],[.74,foot-.105,foot-.105,.044],
      [.767,foot-.075,foot-.075,.027],[.793,foot-.075,foot-.075,.027]]),mat.stone,x,0,z);
    set.place(shapedStock([[.793,w+.018,w+.018,.027],[.842,w+.018,w+.018,.027],
      [.86,w,w,.023],[1.14,w-.008,w-.008,.023],[3.915,w,w,.022],
      [4.28,w+.028,w+.028,.025],[4.38,w+.028,w+.028,.025]]),mat.wood,x,0,z);
    set.place(shapedStock([[3.995,w+.017,w+.017,.015],[4.018,w+.065,w+.065,.020],
      [4.077,w+.065,w+.065,.020],[4.109,w+.087,w+.087,.022],[4.181,w+.124,w+.124,.022],
      [4.206,w+.142,w+.142,.019],[4.299,w+.142,w+.142,.019],[4.329,w+.105,w+.105,.015]]),mat.edge,x,0,z);
    for(const side of [0,1]){
      // The rectangular through-tenon end is dressed proud, held by a hardwood peg.
      const world=new THREE.Matrix4().makeTranslation(x,0,z).multiply(new THREE.Matrix4().makeRotationY(side*Math.PI/2));
      const sign=(side===0?z:x)>0?1:-1;
      const end=shapedStock([[-.052,.104,.018,.006],[-.044,.116,.023,.006],[.041,.116,.023,.006],[.053,.104,.018,.006]]);
      set.place(end,mat.wood,0,4.259,sign*(w/2+.083),0,0,0,world);
      set.place(new THREE.CylinderGeometry(.019,.018,.012,10),mat.pins,.06,3.95,sign*(w/2+.013),Math.PI/2,0,0,world);
    }
  }
  set.finish();
}

export function addLintels(parent,mat) {
  const parts=joinery(parent,'Windowed lintels of the two open bays');
  // The open spans carry one deep beam and two pierced end-brackets. Their centre stays high.
  for(let axis=0;axis<2;axis++){
    const world=new THREE.Matrix4().makeRotationY(axis*Math.PI/2);
    const beam=new THREE.Shape();
    beam.moveTo(-3.56,4.369);beam.lineTo(3.56,4.369);beam.lineTo(3.56,4.252);
    beam.lineTo(3.008,4.252);beam.quadraticCurveTo(2.88,4.252,2.68,4.288);
    beam.lineTo(-2.68,4.288);beam.quadraticCurveTo(-2.88,4.252,-3.00,4.252);
    beam.lineTo(-3.56,4.252);
    parts.place(makeProfile(beam,.206,3),mat.wood,0,0,3.614,0,0,0,world);
    for(const side of [-1,1]){
      const profile=new THREE.Shape();
      const x=(u)=>side*(3.486-u);
      profile.moveTo(x(0),4.248);profile.lineTo(x(.848),4.248);
      profile.lineTo(x(.848),4.175);profile.quadraticCurveTo(x(.806),4.113,x(.704),4.130);
      profile.quadraticCurveTo(x(.648),4.151,x(.602),4.102);
      profile.quadraticCurveTo(x(.547),4.02,x(.451),4.003);
      profile.quadraticCurveTo(x(.31),3.968,x(.247),3.824);
      profile.quadraticCurveTo(x(.186),3.678,x(.096),3.694);
      profile.lineTo(x(.071),3.627);profile.lineTo(x(0),3.627);
      const cut=new THREE.Path();
      cut.moveTo(x(.135),4.165);cut.lineTo(x(.505),4.165);
      cut.quadraticCurveTo(x(.26),4.093,x(.135),3.881);cut.closePath();profile.holes.push(cut);
      parts.place(makeProfile(profile,.139,5),mat.wood,0,0,3.629,0,0,0,world);
      const pin=new THREE.CylinderGeometry(.025,.025,.017,12);
      parts.place(pin,mat.pins,x(.075),4.13,3.706,Math.PI/2,0,0,world);
    }
  }
  parts.finish();
}

function raisedPanel(set,w,h,x,y,z,mat) {
  // A raised field with a bevel all around. The panel floats in rail and stile grooves.
  const g=shapedStock([[0,w,h,.016],[.018,w,h,.016],[.048,w-.074,h-.074,.014],[.061,w-.085,h-.085,.014]]);
  set.place(g,mat,x,y,z,Math.PI/2);
}

function lining(group,materials,side) {
  const set=joinery(group,'Frame and floating panels of the '+side+' wall');
  const isStudy=side==='study',stile=isStudy?materials.wood:materials.edge;
  const face=isStudy?materials.edge:materials.newsPaint, centre=1.047, span=6.98, bays=isStudy?6:5;
  set.rail(stile,7.03,.145,.132,0,.513,.107);
  set.rail(stile,7.03,.095,.116,0,1.554,.100);
  set.rail(stile,7.10,.061,.184,0,1.622,.116);
  for(let i=0;i<=bays;i++){
    const x=-span/2+i*span/bays;
    set.rail(stile,.096,.913,.102,x,centre,.088);
    if(i<bays)raisedPanel(set,span/bays-.09,.865,x+span/(2*bays),centre,.058,face);
  }
  if(isStudy) {
    // Recessed glazing and a fret transom read as a fitted window when seen from either open face.
    const mid=-1.4,low=1.63,high=3.855;
    for(const x of [mid-1.465,mid+1.465]){
      set.rail(stile,.125,high-low+.17,.183,x,(high+low)/2,.085);
      set.rail(materials.edge,.045,high-low+.01,.072,x+(x<mid?.076:-.076),(high+low)/2,.177);
    }
    set.rail(stile,3.13,.132,.191,mid,3.933,.082);
    set.rail(materials.edge,3.20,.050,.229,mid,4.010,.101);
    set.rail(stile,2.77,.049,.068,mid,3.458,.124);
    for(let i=0;i<4;i++) {
      const cx=mid-1.05+i*.70;
      for(const sign of [-1,1]){
        set.rail(stile,.031,.214,.045,cx+sign*.227,3.701,.124);
        set.rail(stile,.086,.031,.046,cx+sign*.254,3.593,.124);
      }
      set.rail(stile,.454,.034,.045,cx,3.747,.127);
    }
    // Small stud framing is deliberately kept to the edges of the wall map and reference shelf.
    for(const x of [-3.26,1.438,3.33])set.rail(stile,.112,2.65,.117,x,2.948,.073);
    set.rail(stile,7.12,.121,.142,0,4.276,.078);
    // The network sheet has two rod hems and hangs from a single wooden pin.
    const mapU=.7;
    for(const y of [2.303,3.598]){
      set.place(new THREE.CylinderGeometry(.024,.024,1.267,12),materials.wood,mapU,y,.092,0,0,Math.PI/2);
      for(const side of [-1,1])set.place(new THREE.CylinderGeometry(.032,.032,.042,10),
        materials.edge,mapU+side*.647,y,.092,0,0,Math.PI/2);
    }
    for(const side of [-1,1]){
      const width=.515,rise=.231,len=Math.hypot(width,rise);
      set.place(new THREE.CylinderGeometry(.009,.009,len,6),materials.pins,
        mapU+side*width/2,3.60+rise/2,.100,0,0,side*Math.atan2(width,rise));
    }
    set.place(new THREE.CylinderGeometry(.022,.022,.067,10),materials.pins,mapU,3.838,.078,Math.PI/2);
    for(const x of [mid-.995,mid+.995]){
      const sillBracket=new THREE.Shape();
      sillBracket.moveTo(-.045,0);sillBracket.lineTo(.18,0);
      sillBracket.quadraticCurveTo(.148,-.086,.10,-.104);sillBracket.lineTo(.044,-.175);
      sillBracket.lineTo(-.045,-.175);
      set.place(makeProfile(sillBracket,.079,4),materials.edge,x,1.589,.138,0,-Math.PI/2);
    }
  } else {
    // The ledger supports the existing type-case shelving and document boards.
    for(const x of [-3.22,-.235,3.26])set.rail(stile,.104,2.63,.115,x,2.95,.077);
    set.rail(materials.wood,7.08,.134,.146,0,4.264,.085);
    set.rail(stile,2.50,.11,.21,-1.574,2.492,.135);
    for(const x of [-2.765,-.384])set.rail(stile,.088,1.51,.198,x,3.262,.064);
    // The three existing proof sheets hang from the same ledge above the case.
    set.rail(materials.edge,2.42,.074,.078,1.15,4.288,.403);
    for(const x of [.30,1.15,2.00]){
      set.rail(stile,.060,.064,.28,x,4.303,.270);
      for(const offset of [-.228,.228])set.place(new THREE.CylinderGeometry(.023,.016,.031,12),
        materials.pins,x+offset,4.29,.45,Math.PI/2);
    }
  }
  set.finish();
}

export function addHouseInteriors(studySide,newsSide,walls,wallMat,backMat,mat,newsPaint) {
  finishPlaster(walls,wallMat,'study');
  finishPlaster(walls,backMat,'news');
  const left=new THREE.Group();left.name='Study recessed panel lining and transom';
  left.position.x=-3.6;left.rotation.y=Math.PI/2;studySide.add(left);
  const back=new THREE.Group();back.name='Editorial window and lower panel lining';
  back.position.z=-3.6;newsSide.add(back);
  const palette={...mat,newsPaint};
  lining(left,palette,'study');lining(back,palette,'news');
}

export {createHouseFinishes};
