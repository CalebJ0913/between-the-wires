import * as THREE from 'three';
import {brassSurface,paperSurface} from './surface-library.js';

function random(seed=31){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};}
export function surface(draw,w=1024,h=512,color=true){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'),w,h);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=8;return texture;}

// Procedural, locally generated material maps: no remote images or runtime requests.
const grain=surface((c,w,h)=>{const r=random();c.fillStyle='#6b442c';c.fillRect(0,0,w,h);for(let i=0;i<1250;i++){const y=r()*h,a=r()*6+1;c.strokeStyle=i%3?`rgba(22,11,5,${.04+r()*.16})`:`rgba(205,151,92,${.05+r()*.12})`;c.lineWidth=.3+r()*2.7;c.beginPath();for(let x=0;x<=w;x+=8){const yy=y+Math.sin(x*.008+y*.07)*a+Math.sin(x*.027+y)*a*.3;x===0?c.moveTo(x,yy):c.lineTo(x,yy);}c.stroke();}for(let i=0;i<500;i++){const x=r()*w,y=r()*h;c.strokeStyle=`rgba(223,183,122,${.07+r()*.16})`;c.lineWidth=.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+3+r()*45,y+r()*1.2);c.stroke();}const v=c.createLinearGradient(0,0,0,h);v.addColorStop(0,'#1e0c031f');v.addColorStop(.5,'#ffffff04');v.addColorStop(1,'#1e0c032f');c.fillStyle=v;c.fillRect(0,0,w,h);});
const woodRoughness=surface((c,w,h)=>{const r=random(65);c.fillStyle='#929292';c.fillRect(0,0,w,h);for(let i=0;i<500;i++){c.fillStyle=`rgba(${r()>.5?'230,230,230':'40,40,40'},.09)`;c.fillRect(r()*w,r()*h,8+r()*90,.6+r()*2);}},512,256,false);
const brass=surface((c,w,h)=>{const r=random(83);c.fillStyle='#b89858';c.fillRect(0,0,w,h);for(let i=0;i<1100;i++){const x=r()*w,y=r()*h,s=r()*24;c.fillStyle=`rgba(${i%3?'35,60,46':'67,36,11'},${r()*.14})`;c.beginPath();c.ellipse(x,y,s,s*.6,0,0,Math.PI*2);c.fill();}for(let i=0;i<250;i++){c.strokeStyle='#f4d79635';const x=r()*w,y=r()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+r()*40,y+2);c.stroke();}},512,512);
const brassRoughness=surface((c,w,h)=>{const r=random(81);c.fillStyle='#777777';c.fillRect(0,0,w,h);for(let i=0;i<1200;i++){c.fillStyle=`rgba(230,230,230,${r()*.24})`;c.fillRect(r()*w,r()*h,8+r()*25,2+r()*8);}},256,256,false);
const plaster=surface((c,w,h)=>{const r=random(97);c.fillStyle='#887b66';c.fillRect(0,0,w,h);for(let i=0;i<20000;i++){const n=70+Math.floor(r()*100);c.fillStyle=`rgba(${n},${n-6},${n-16},.16)`;c.fillRect(r()*w,r()*h,1+r()*3,1+r()*3);}for(let i=0;i<38;i++){const x=r()*w,y=r()*h;const g=c.createRadialGradient(x,y,0,x,y,20+r()*85);g.addColorStop(0,'#3f32251c');g.addColorStop(1,'#3f322500');c.fillStyle=g;c.fillRect(0,0,w,h);}},512,512);
const paperBase=surface((c,w,h)=>{const r=random(111);c.fillStyle='#e0cda7';c.fillRect(0,0,w,h);for(let i=0;i<15000;i++){c.fillStyle=i%2?'#fff4ce18':'#80644015';c.fillRect(r()*w,r()*h,1+r()*4,.4+r());}const g=c.createRadialGradient(w*.5,h*.5,w*.12,w*.5,h*.5,w*.75);g.addColorStop(0,'#b3893d00');g.addColorStop(1,'#8e652f60');c.fillStyle=g;c.fillRect(0,0,w,h);});
export const palette={wood:0x6a432c,edge:0x392419,brass:0xb99b59,paper:0xe3d3ae,ink:0x474333,wall:0x887b66,floor:0x705039,teal:0x3d5950,dark:0x242a28};
export const material=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.8,metalness:0,envMapIntensity:.45,...opts});
export const mats={
 wood:material(0xffffff,{map:grain,bumpMap:grain,bumpScale:.018,roughnessMap:woodRoughness,roughness:.72}),
 edge:material(0xb1a095,{map:grain,bumpMap:grain,bumpScale:.015,roughnessMap:woodRoughness,roughness:.7}),
 floor:material(0xd2bca3,{map:grain,bumpMap:grain,bumpScale:.012,roughnessMap:woodRoughness,roughness:.83}),
 brass:material(0xffffff,{map:brass,roughnessMap:brassRoughness,roughness:.62,metalness:.85,envMapIntensity:1.15}),
 paper:material(0xffffff,{map:paperBase,bumpMap:paperBase,bumpScale:.005,roughness:.98}),
 wall:material(0xbcb0a0,{map:plaster,bumpMap:plaster,bumpScale:.025,roughness:.99}),
 ink:material(palette.ink),teal:material(palette.teal,{bumpMap:paperBase,bumpScale:.009}),dark:material(palette.dark,{metalness:.6,roughness:.53})
};
for(const name of ['wood','edge','floor'])mats[name].userData.grained=true;
// Matched fields separate oxidation from exposed brass and paper relief from ink.
Object.assign(mats.brass,brassSurface(),{roughness:1,metalness:1,bumpScale:.006});
const paperChannels=paperSurface();
Object.assign(mats.paper,{bumpMap:paperChannels.bumpMap,roughnessMap:paperChannels.roughnessMap,bumpScale:.004,roughness:1});
export function printTexture(kind='newspaper'){return surface((c,w,h)=>{c.drawImage(paperBase.image,0,0,w,h);c.strokeStyle='#87724c';c.lineWidth=1;c.strokeRect(24,20,w-48,h-40);c.fillStyle='#4b4535';if(kind==='code'){c.font='24px "Noto Serif CJK SC","SimSun",serif';c.textAlign='center';c.fillText('字　碼　對　照',w/2,55);for(let x=0;x<6;x++)for(let y=0;y<9;y++){const xx=42+x*78,yy=85+y*44;c.strokeStyle='#a9926c';c.strokeRect(xx-12,yy-22,72,42);c.fillStyle='#534c3a';c.font='18px serif';c.fillText(['一','丁','七','丈','三','上'][x],xx+8,yy);c.fillStyle='#847252';c.fillRect(xx+26,yy-10,20,2);c.fillRect(xx+26,yy-4,16,2);}return;}
 const r=random(25);c.font='bold 29px "SimSun",serif';c.textAlign='center';c.fillText('電 訊 稿 件 · 示 意',w/2,58);c.fillRect(30,75,w-60,2);for(let col=0;col<6;col++){const xx=34+col*76;c.strokeStyle='#9d8965';c.beginPath();c.moveTo(xx+65,88);c.lineTo(xx+65,h-30);c.stroke();for(let row=0;row<39;row++){c.fillStyle=row%9===0?'#625943':'#6c624c';const len=23+r()*34;c.fillRect(xx,94+row*10,len,1+r());}}if(kind==='proof'){c.strokeStyle='#9c4d3d';c.lineWidth=2;for(let i=0;i<4;i++){c.beginPath();c.ellipse(90+i*85,160+i*48,27,15,-.2,0,Math.PI*2);c.stroke();}}},512,512);}
export function agedPaper(draw,w=512,h=384){return surface((c,cw,ch)=>{c.drawImage(paperBase.image,0,0,cw,ch);draw(c,cw,ch);},w,h);}
