import * as THREE from 'three';
import {HALF,DIVIDER,STATIONS,CORNER_BEND,CORNER_SADDLES,footprint} from './layout.js';
import {buildLineCable} from './cable.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {palette,material,mats,printTexture,agedPaper} from './materials.js';
import {artifacts} from './history/catalog.js';
import {createEraMaterials} from './era-materials.js';
import {buildExhibitFloors} from './exhibit-floor.js?v=street-market-1';
import {capturedSurfacesReady} from './captured-surfaces.js';
import {createRoofFrame} from './roof.js?v=street-market-1';
import {createHarborWindowLayers,createClearingWindowLayers,addHarborGround,addFurnitureContact} from './atmosphere.js';
import {buildHarborWindow} from './harbor-window.js?v=sash-water-1';
import {buildHarborRain} from './harbor-rain.js?v=layered-rain-1';
import {createQuayStones} from './quay-stones.js?v=layered-rain-1';
import {createWorkshopHero} from './workshop/index.js?v=paper-rain-1';
import {createWorkshopMaterials} from './workshop/materials.js?v=paper-rain-1';
import {buildReferenceShelf,placeClosedReferenceBook} from './workshop/reference-shelf.js';
import {buildNewsroom} from './newsroom/index.js?v=paper-rain-1';
import {buildProofPress} from './newsroom/proof-press.js';
import {buildPigeonholes} from './newsroom/pigeonholes.js?v=street-market-1';
import {newsroomMaterials} from './newsroom/materials.js?v=exhibit-lang-1';
import {makeHarborFacade, addEaveJoinery} from './harbor-joinery.js';
import {createHouseFinishes, buildColumnFrame, addLintels, addHouseInteriors} from './house-carpentry.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function box(parent,w,h,d,x,y,z,mat=mats.wood){
 const textured=!!mat.userData.grained;const rounded=(textured||mat===mats.brass)&&Math.min(w,h,d)>.045;
 const geometry=rounded?new RoundedBoxGeometry(w,h,d,2,Math.min(.024,Math.min(w,h,d)*.16)):new THREE.BoxGeometry(w,h,d);
 if(textured){const pos=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;const dims=[w,h,d],rank=[0,1,2].sort((a,b)=>dims[b]-dims[a]);for(let i=0;i<pos.count;i++){const p=[pos.getX(i),pos.getY(i),pos.getZ(i)],nn=[Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i))];const face=nn.indexOf(Math.max(...nn));const a=rank.find(k=>k!==face),b=[0,1,2].find(k=>k!==face&&k!==a);uv.setXY(i,p[a]/2.6+x*.13+z*.21,p[b]/.7+y*.17+z*.39);}}
 const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function cyl(parent,r,h,x,y,z,mat=mats.brass){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function group(parent,x=0,y=0,z=0,rotation=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g);return g;}
function canvasTexture(draw,w=512,h=384){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
const textureLoader=new THREE.TextureLoader();
const documentImagePromises=[];
let missingDocument=false;
function reportDocumentStatus(lang) {
  const status=document.getElementById('history-status');
  if(missingDocument && status) status.textContent=lang==='en'
    ? 'Some source images could not be loaded. Open the source notes for links to the originals.'
    : '部分史料图像加载失败，可点开说明中的原始来源。';
}
globalThis.WiresLocale?.onChange(reportDocumentStatus);
function documentTexture(path,onReady) {
  let finish;
  documentImagePromises.push(new Promise(resolve=>{finish=resolve;}));
  const map=textureLoader.load(path,()=>{finish();onReady?.();},undefined,()=>{
    missingDocument=true;
    reportDocumentStatus(globalThis.WiresLocale?.get());
    finish();
  });
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}
const paperTexture=documentTexture(artifacts.newspaper.image);
const coverTexture=documentTexture(artifacts.newspaper.alternate.image);
const codeTexture=documentTexture(artifacts.codebook.image);
const proofTexture=printTexture('proof');
function documentMaterial(map){return material(0xf5eddb,{map,bumpMap:mats.paper.bumpMap,roughnessMap:mats.paper.roughnessMap,bumpScale:.003,roughness:1,side:THREE.DoubleSide});}
function identify(g,id){g.traverse(o=>{o.userData.artifact=id;});return g;}
function page(parent,w,d,x,y,z,rotation=0,proof=false,texture=null){const p=box(parent,w,.014,d,x,y,z,mats.paper);p.rotation.y=rotation;const geo=new THREE.PlaneGeometry(w*.96,d*.96,12,12);const positions=geo.attributes.position;for(let i=0;i<positions.count;i++){const px=positions.getX(i),py=positions.getY(i);positions.setZ(i,.004*Math.sin(px*17+py*13)+.006*Math.pow(Math.abs(px)/(w/2),5));}geo.computeVertexNormals();const plane=new THREE.Mesh(geo,documentMaterial(texture||(proof?proofTexture:paperTexture)));plane.rotation.x=-Math.PI/2;plane.position.y=.01;p.add(plane);if(!proof)identify(p,'newspaper');return p;}
function desk(parent,x,z,w=2,d=1,rotation=0){const g=group(parent,x,0,z,rotation);box(g,w,.14,d,0,1.55,0);box(g,w-.05,.022,d-.04,0,1.626,0);for(const a of [-1,1])for(const b of [-1,1])box(g,.1,1.14,.1,a*(w/2-.12),.91,b*(d/2-.12),mats.edge);box(g,w-.16,.27,d*.86,0,1.35,0);for(let i=0;i<3;i++){const xx=-w/3+i*w/3;box(g,w/3-.06,.2,.025,xx,1.37,d*.44,mats.edge);box(g,w/3-.13,.13,.01,xx,1.37,d*.455,mats.wood);box(g,.15,.025,.03,xx,1.37,d*.46,mats.brass);for(const s of [-1,1]){const rivet=cyl(g,.018,.018,xx+s*.085,1.37,d*.475,mats.brass);rivet.rotation.x=Math.PI/2;}}return g;}
function sign(parent,text,w,h,x,y,z,rotation=0){const map=canvasTexture((c,cw,ch)=>{c.fillStyle='#dac9a3';c.fillRect(0,0,cw,ch);c.strokeStyle='#9c885d';c.lineWidth=8;c.strokeRect(7,7,cw-14,ch-14);c.fillStyle='#454d45';c.font='52px Georgia, serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,cw/2,ch/2);},512,160);const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,roughness:1}));p.position.set(x,y,z);p.rotation.y=rotation;parent.add(p);return p;}

export function createDiorama({street=false,language='zh'}={}){
const era=createEraMaterials(mats);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x1a3038,32,65);
const exhibit=new THREE.Group();scene.add(exhibit);
box(exhibit,7.9,.4,7.9,0,.05,0,mats.edge);box(exhibit,7.62,.1,7.62,0,.28,0,mats.brass);
const floorBed=box(exhibit,7.41,.064,7.41,0,.352,0,material(0x392d24));floorBed.name='Timber and mortar bedding';
buildExhibitFloors(exhibit);
const floorLeft=material(0x978366),floorRight=material(0x81958b);
function floorTriangle(points,mat){const s=new THREE.Shape();s.moveTo(points[0][0],-points[0][1]);points.slice(1).forEach(p=>s.lineTo(p[0],-p[1]));s.closePath();const m=new THREE.Mesh(new THREE.ShapeGeometry(s),mat);m.rotation.x=-Math.PI/2;m.position.y=.415;exhibit.add(m);return m;}
const leftFloor=floorTriangle([[-3.58,-3.58],[-3.58,3.58],[3.58,3.58]],floorLeft);const rightFloor=floorTriangle([[-3.58,-3.58],[3.58,-3.58],[3.58,3.58]],floorRight);leftFloor.visible=rightFloor.visible=false;
leftFloor.position.y=rightFloor.position.y=.426;
addFurnitureContact(exhibit,STATIONS);
const houseFinish=createHouseFinishes();
const shell=group(exhibit);buildColumnFrame(shell,houseFinish);
const roof=group(exhibit);
const updateRoof=createRoofFrame(roof,box,mats);
const wallMat=era.workshopWall.clone();wallMat.transparent=true;const backMat=era.newsWall.clone();backMat.transparent=true;
const walls=group(exhibit);box(walls,.1,1.2,7.2,-HALF,1.01,0,wallMat);box(walls,.1,.5,7.2,-HALF,4.18,0,wallMat);box(walls,.1,2.35,3.6,-HALF,2.78,-1.8,wallMat);box(walls,.1,2.35,.8,-HALF,2.78,3.2,wallMat);
const backJoinery=makeHarborFacade(walls,box,backMat,mats,era);
const dadoMat=era.newsPaint.clone();dadoMat.transparent=true;
box(walls,7.18,1.16,.024,0,1.02,-3.533,dadoMat);
box(walls,7.18,.045,.045,0,1.62,-3.515,dadoMat);
box(walls,7.18,.12,.055,0,.49,-3.51,dadoMat);
for(const x of [-2.7,-.9,.9,2.7])box(walls,.035,1.1,.035,x,1.01,-3.51,dadoMat);
const oldSkirt=box(walls,.04,.13,7.18,-3.532,.49,0,era.workshopEdge.clone());oldSkirt.material.transparent=true;
const {frame:window,update:updateHarborWindow,setWeather,lampScatter}=buildHarborWindow(
  walls,box,mats,createHarborWindowLayers(!street),()=>createClearingWindowLayers(!street)
);
addEaveJoinery(roof,box,mats);
addLintels(roof,houseFinish);
// The original divider footprint and top height are retained; its upper part is now an exhibition pane.
const divider=group(exhibit);const partitionMat=era.workshopWall.clone();partitionMat.side=THREE.DoubleSide;
const plinthHeight=1.08,glassHeight=DIVIDER.height-plinthHeight-.08;
const partition=box(divider,DIVIDER.length,plinthHeight,.08,DIVIDER.x,.415+plinthHeight/2,DIVIDER.z,partitionMat);partition.rotation.y=-Math.PI/4;
const timeFrame=group(divider,DIVIDER.x,.415+plinthHeight,DIVIDER.z,-Math.PI/4);
const glassMat=new THREE.MeshPhysicalMaterial({color:0xc6deda,transparent:true,opacity:.12,roughness:.09,metalness:0,clearcoat:1,clearcoatRoughness:.13,ior:1.5,side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true});
const timeGlass=box(timeFrame,DIVIDER.length-.09,glassHeight,.025,0,glassHeight/2+.035,0,glassMat);timeGlass.castShadow=false;timeGlass.userData.exhibitGlass=true;timeGlass.userData.pickThrough=true;
const glassEdgeMat=material(0x79988c,{roughness:.26,metalness:.1,transparent:true,opacity:.4,depthWrite:false});
for(const x of [-(DIVIDER.length-.09)/2,(DIVIDER.length-.09)/2]){const edge=box(timeFrame,.012,glassHeight,.028,x,glassHeight/2+.035,0,glassEdgeMat);edge.castShadow=false;edge.userData.pickThrough=true;}
for(const x of [-.9,.9])for(const y of [.09,glassHeight-.015]){box(timeFrame,.085,.055,.043,x,y,.007,era.nickel);const screw=cyl(timeFrame,.012,.01,x,y,.035,era.nickel);screw.rotation.x=Math.PI/2;}
for(const x of [-(DIVIDER.length-.035)/2,(DIVIDER.length-.035)/2])box(timeFrame,.028,glassHeight+.075,.045,x,(glassHeight+.075)/2,0,era.nickel);
for(const y of [.02,glassHeight+.06])box(timeFrame,DIVIDER.length,.028,.045,0,y,0,era.nickel);
const paneEdges=new THREE.LineSegments(new THREE.EdgesGeometry(timeGlass.geometry),new THREE.LineBasicMaterial({color:0xb8d9d4,transparent:true,opacity:.35,depthWrite:false}));paneEdges.position.copy(timeGlass.position);timeFrame.add(paneEdges);
function drawEtching(c,w,h) {
  c.clearRect(0,0,w,h);c.fillStyle='#d6e4d7b0';c.textAlign='center';c.font='25px serif';
  c.fillText(language==='en'?'From character codes to printed news':'文字适配  →  新闻传播',w/2,h*.45,w*.95);
  c.font='17px Georgia,serif';c.fillText('1870s   /   1910s',w/2,h*.82);
}
const etching=canvasTexture(drawEtching,512,96);
const etched=new THREE.Mesh(new THREE.PlaneGeometry(1.65,.31),new THREE.MeshBasicMaterial({map:etching,transparent:true,opacity:.65,side:THREE.DoubleSide,depthWrite:false}));etched.position.set(0,glassHeight-.19,.012);etched.userData.pickThrough=true;timeFrame.add(etched);
const mapFiles={zh:artifacts.network.image,en:'./history/network-1871-en.svg'};
const networkMaps={[language]:documentTexture(mapFiles[language])};
const workshopWall=group(exhibit);
addHouseInteriors(workshopWall,backJoinery,walls,wallMat,backMat,houseFinish,era.newsPaint);
const mapPlane=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.25),new THREE.MeshStandardMaterial({map:networkMaps[language]}));mapPlane.rotation.y=Math.PI/2;mapPlane.position.set(-3.52,2.95,-.7);workshopWall.add(mapPlane);
identify(mapPlane,'network');
buildReferenceShelf(workshopWall,box,era);

const workshop=group(exhibit);const workshopHero=createWorkshopHero(createWorkshopMaterials(codeTexture));const leftDesk=workshopHero.root;leftDesk.position.set(STATIONS.workshop.x,0,STATIONS.workshop.z);leftDesk.rotation.y=STATIONS.workshop.rotation;workshop.add(leftDesk);const primaryCodebook=workshopHero.book;
const referenceStand=desk(workshop,-2.65,.45,1.1,.66);
placeClosedReferenceBook(referenceStand,box);
const newsroom=group(exhibit);
const newsFinishes=newsroomMaterials(era,mats.paper,paperTexture,language);
const news=buildNewsroom(newsFinishes);
newsroom.add(news.root);
const {receiving:receiver,editor,newspaper:rack,sheet:rackPaper}=news;
buildPigeonholes(newsroom,box,era);
for(const [i,label]of ['电讯','校样','存档'].entries())sign(newsroom,label,.37,.105,.45+i*.95,2.38,-3.105);
for(let i=0;i<3;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(.65,.8),documentMaterial(i===0?coverTexture:paperTexture));p.position.set(.3+i*.85,3.92,-3.15);newsroom.add(p);identify(p,'newspaper');}
buildProofPress(newsroom,newsFinishes,page);
// Refinish existing objects; transforms, artifact IDs and station footprints stay intact.
era.apply(workshop,'workshop');era.apply(workshopWall,'workshop');era.apply(newsroom,'newsroom');
box(newsroom,2.65,.045,.07,1.4,4.36,-3.3,era.newsMetal);
for(const x of [.45,1.4,2.35]){const lightCase=box(newsroom,.23,.045,.11,x,4.32,-3.27,era.newsMetal);const lightFace=box(newsroom,.19,.008,.075,x,4.294,-3.25,new THREE.MeshBasicMaterial({color:0xffdda5}));lightFace.castShadow=false;}
// Gilt numerals are printed directly on the two upright walnut faces.
const eraLettering=group(exhibit);
const dateFace=new THREE.PlaneGeometry(1.24,.31);
for(const [date,x,z,angle] of [['1870s',1.95,3.954,0],['1910s',3.954,1.95,Math.PI/2]]){
  const ink=canvasTexture((ctx,w,h)=>{
    ctx.font='126px Georgia, "Times New Roman", serif';
    ctx.textAlign='center';
    ctx.textBaseline='alphabetic';
    const metrics=ctx.measureText(date);
    const baseline=(h+metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
    ctx.fillStyle='#e1c796';
    ctx.fillText(date,w/2,baseline);
  },512,128);
  ink.anisotropy=8;
  const leaf=new THREE.MeshStandardMaterial({map:ink,metalness:.22,roughness:.76,transparent:true,depthWrite:false});
  const dateMark=new THREE.Mesh(dateFace,leaf);
  dateMark.name='Plinth inscription '+date;
  dateMark.position.set(x,.064,z);
  dateMark.rotation.y=angle;
  dateMark.receiveShadow=true;
  eraLettering.add(dateMark);
}

const routeGroup=group(exhibit);
const {cable}=buildLineCable(routeGroup);
for(const p of [[.95,.73,3.64],[2.7,.73,3.64]])cyl(routeGroup,.065,.11,...p,mats.paper);
const glaze=material(0xe1dbbe,{roughness:.27,metalness:0});
const spoolGeometry=new THREE.LatheGeometry([
  [.024,-.13],[.066,-.13],[.081,-.118],[.078,-.093],
  [.053,-.080],[.048,-.044],[.065,-.029],[.053,-.020],
  [.036,-.010],[.036,.014],[.053,.024],[.066,.028],
  [.062,.052],[.044,.063],[.020,.064],[0,.064]
].map(([r,h])=>new THREE.Vector2(r,h)),24);
function addPorcelainSpool(x,y,z,size) {
  const spool=new THREE.Mesh(spoolGeometry,glaze);
  spool.name='Corner wire insulator';
  spool.scale.setScalar(size);
  spool.position.set(x,y,z);
  spool.castShadow=spool.receiveShadow=true;
  routeGroup.add(spool);
}
for (const [index,[x,y,z]] of CORNER_SADDLES.entries()) {
  const pinX=x-(index===1?.058:0), pinZ=z-(index===0?.058:0);
  const bottom=.685, top=y-.108;
  cyl(routeGroup,.034,top-bottom,pinX,(top+bottom)/2,pinZ,mats.dark);
  cyl(routeGroup,.065,.028,pinX,.708,pinZ,mats.brass);
  addPorcelainSpool(pinX,y,pinZ,1);
}
// A narrow iron angle, bolted to the post, carries the wider turning spool.
// The wire rests in its side groove as it curves around the outside quadrant.
const turnPin=CORNER_BEND[0]-.062;
box(routeGroup,.125,.135,.125,HALF,1.025,HALF,mats.dark);
const armLength=(turnPin-HALF)*Math.SQRT2;
const arm=box(routeGroup,.095,.050,armLength+.10,(turnPin+HALF)/2,1.006,(turnPin+HALF)/2,mats.dark);
arm.rotation.y=Math.PI/4;
cyl(routeGroup,.042,.080,turnPin,1.065,turnPin,mats.brass);
addPorcelainSpool(turnPin,CORNER_BEND[1],turnPin,1.7);
const guideCues=group(routeGroup);
guideCues.name='Manuscript guide cues';
guideCues.visible=false;
const cueInk=new THREE.LineBasicMaterial({color:0xc2d9c8,transparent:true,opacity:.88,depthWrite:false});
for (const [margin,destination] of news.guides) {
  // Keep each small arrow on its own desk, pointing from the paper towards the next handoff.
  const heading=destination.clone().sub(margin).setY(0).normalize();
  const side=V(0,1,0).cross(heading).multiplyScalar(.029);
  const start=margin.clone().addScaledVector(heading,.018);
  const tip=start.clone().addScaledVector(heading,.18);
  const neck=tip.clone().addScaledVector(heading,-.053);
  const segments=[start,tip, neck.clone().add(side),tip, neck.clone().sub(side),tip];
  guideCues.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segments),cueInk));
}
const supports=group(exhibit);
box(supports,2.8,.1,.12,2.3,.65,3.64,mats.edge);box(supports,.12,.1,1.75,3.64,.65,2.855,mats.edge);
for(const z of [2.25,2.02])cyl(routeGroup,.047,.065,3.64,.735,z,glaze);
box(supports,.06,.95,.06,.95,1.24,2.82,mats.edge);box(supports,.06,.95,.06,3.13,1.24,1.35,mats.edge);
if(!street) addHarborGround(scene);
const quayRain=buildHarborRain(exhibit,{localVeil:!street,lampScatter});
const updateQuay=createQuayStones(exhibit,lampScatter);
const ambient=new THREE.HemisphereLight(0xa0bddf,0x947860,.32);scene.add(ambient);
const nightKey=0xe7dfd0;
const key=new THREE.DirectionalLight(nightKey,.72);key.position.set(-2,8,7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-5.8,right:5.8,top:5.8,bottom:-5.8,near:2,far:25});key.shadow.bias=-.00015;key.shadow.normalBias=.014;key.shadow.radius=3;key.shadow.intensity=.76;scene.add(key);
const cool=new THREE.DirectionalLight(0x98bedf,.42);cool.position.set(-7,5,-2);scene.add(cool);
// A reflected exhibition light at eye level reveals the aprons and iron legs
// below the worktops; keep the warm pools of the practical lamps on the paper.
const faceFill=new THREE.DirectionalLight(0xe8d2b8,.23);
faceFill.name='Exhibit / low reflected fill';
faceFill.position.set(5,3.4,6.5);scene.add(faceFill);
const windowLight=new THREE.SpotLight(0x96c8ff,8.2,13,.62,.70,2);windowLight.position.set(-6,4.3,1.8);windowLight.target.position.set(-.5,.7,1.5);windowLight.castShadow=true;windowLight.shadow.mapSize.set(1024,1024);windowLight.shadow.normalBias=.018;windowLight.shadow.bias=-.0003;scene.add(windowLight,windowLight.target);

const flame=workshopHero.lamp.localToWorld(new THREE.Vector3().fromArray(workshopHero.lamp.userData.flameDatum));
const bookCenter=primaryCodebook.localToWorld(V(.03,.10,.04));
function taskLamp(name, origin, target, color, intensity, range, angle, shadowSize) {
  const light=new THREE.SpotLight(color,intensity,range,angle,.79,2);
  light.name=name;
  light.position.copy(origin);
  light.target.position.copy(target);
  if(shadowSize) {
    light.castShadow=true;
    light.shadow.mapSize.set(shadowSize,shadowSize);
    light.shadow.camera.near=.045;
    light.shadow.normalBias=.002;
    light.shadow.bias=-.00015;
    light.shadow.intensity=.84;
  }
  scene.add(light,light.target);
  return light;
}
// Aim the receiver shade between the fold and the landing, so the strip
// stays legible above the copy as well as where the two papers touch.
const copyCenter=news.copy.getWorldPosition(new THREE.Vector3());
const ribbonFold=receiver.localToWorld(V(.28,1.92,-.12));
const warmLights=[
  taskLamp('Oil flame / codebook',flame,bookCenter,0xffce8c,4.4,2.10,.91,1024),
  taskLamp('Receiving lamp / tape and copy',news.lamps[0],ribbonFold.lerp(copyCenter,.36),0xffe5c1,1.86,1.70,.97,0),
  taskLamp('Editor lamp / proof',news.lamps[1],news.proof.getWorldPosition(new THREE.Vector3()),0xf1d8bc,.72,1.65,.76,1024)
];
const lampBounce=new THREE.PointLight(0xffad65,.67,2.30,2);
lampBounce.name='Oil chimney / amber spill';
lampBounce.position.copy(flame);scene.add(lampBounce);
// The leaves return a little lamplight onto the rubbed wood at the near edge.
const deskBounce=new THREE.PointLight(0xffb36d,.38,1.40,2);
deskBounce.name='Workshop tabletop / indirect light';
deskBounce.position.copy(bookCenter).add(V(-.24,.22,.38));
const proofBounce=new THREE.PointLight(0xffcc9c,.16,1.95,2);
proofBounce.name='Editor tabletop / indirect light';
proofBounce.position.copy(news.lamps[1]).add(V(-.20,-.35,-.28));
scene.add(deskBounce,proofBounce);
const exhibitionEnvironment=.29;
scene.environmentIntensity=exhibitionEnvironment;
const inspectionLight=new Map([[ambient,2.7],[key,2.2],[cool,.45]]);
const lightModes=[ambient,key,cool,faceFill,windowLight,lampBounce,deskBounce,proofBounce,...warmLights].map(light=>({
  light,mood:light.intensity,inspection:inspectionLight.get(light)??0
}));
const halo=canvasTexture((c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'#ffe9b9a0');g.addColorStop(.18,'#ffc37652');g.addColorStop(.5,'#ff9e2f12');g.addColorStop(1,'#ff9e2f00');c.fillStyle=g;c.fillRect(0,0,w,h);},128,128);
const halos=[];for(const [i,p]of [flame,...news.lamps].entries()){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:i===0?.48:.27}));s.position.copy(p);s.scale.setScalar(i===0?.39:.30);exhibit.add(s);halos.push(s);}
const anchors={workshop:V(-1.4,2.05,2.25),receiving:V(2.53,2.47,.94),transcription:copyCenter,editor:V(.85,2.2,-1.85),newspaper:V(2.66,2.14,-1.4)};
const artifactAnchors={codebook:{anchor:V(-1.75,1.74,2.08),object:primaryCodebook},network:{anchor:V(-3.47,3.63,-.7),object:mapPlane},newspaper:{anchor:rackPaper.localToWorld(V(.04,.045,.51)),object:rackPaper}};
const targets={workshop:leftDesk,receiving:receiver,editor,newspaper:rack};for(const [id,g]of Object.entries(targets))g.traverse(o=>{o.userData.stop=id;});
const selected=new THREE.Box3Helper(new THREE.Box3(),0xdfbe7e);scene.add(selected);selected.visible=false;
let shadowState='';
const footprints=Object.entries(STATIONS).map(([id,s])=>({id,...footprint(s)}));
return {scene,exhibit,roof,walls,divider,wallMat,backMat,window,partitionMat,routeGroup,cable,flow:guideCues,anchors,artifactAnchors,workingPapers:workshopHero.papers,targets,footprints,selected,leftFloor,rightFloor,ambient,key,cool,warmLights,ready:Promise.all([...documentImagePromises,capturedSurfacesReady()]),
setWeather,
setLanguage(next,onMapReady){
  if(next===language || !Object.hasOwn(mapFiles,next))return;
  language=next;
  const paper=etching.image;
  drawEtching(paper.getContext('2d'),paper.width,paper.height);
  etching.needsUpdate=true;
  newsFinishes.setFormLanguage(next);
  networkMaps[next]??=documentTexture(mapFiles[next],onMapReady);
  mapPlane.material.map=networkMaps[next];
},
select(id){selected.box.setFromObject(targets[id]);selected.box.min.y=.43;selected.box.max.y=.45;},
lighting(inspect){
  for(const entry of lightModes)entry.light.intensity=inspect?entry.inspection:entry.mood;
  key.color.set(inspect?0xffffff:nightKey);
  scene.environmentIntensity=inspect?.6:exhibitionEnvironment;
  halos.forEach(h=>h.visible=!inspect);
  leftFloor.visible=rightFloor.visible=inspect;
},
update(camera,state,time,guideStation){
  eraLettering.visible=state.labels;
  const fadeX=state.cutaway&&camera.position.x<-.7;
  const fadeZ=state.cutaway&&camera.position.z<-.7;
  wallMat.opacity=fadeX?.08:1;
  backMat.opacity=dadoMat.opacity=fadeZ?.08:1;
  backJoinery.visible=!fadeZ;
  oldSkirt.material.opacity=fadeX?.08:1;
  window.visible=workshopWall.visible=!fadeX;
  updateHarborWindow(camera,time);
  for(const child of walls.children) {
    if(!child.material)continue;
    child.material.depthWrite=child.castShadow=child.material.opacity>.5;
  }
  const roofShadowChanged=updateRoof(camera.position,state.cutaway);
  const eaveVisibility=roof.visible ? roof.userData.tileVisibility : 0;
  quayRain.update(time,state.weather,eaveVisibility);
  updateQuay(state.weather,time,eaveVisibility);
  guideCues.visible=state.route&&guideStation==='newsroom';
  selected.visible=state.inspect;
  const next=[fadeX,fadeZ,state.roof,state.partition,state.inspect].join('|');
  const dirty=next!==shadowState;
  shadowState=next;
  return dirty||roofShadowChanged;
}
};
}

