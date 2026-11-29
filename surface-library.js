import * as THREE from 'three';

const TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y,seed){let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;}
function noise(u,v,nx,ny,seed){const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);const h=(a,b)=>hash((a%nx+nx)%nx,(b%ny+ny)%ny,seed);return mix(mix(h(ix,iy),h(ix+1,iy),sx),mix(h(ix,iy+1),h(ix+1,iy+1),sx),sy);}
function texture(bytes,w,h,color=false){const t=new THREE.DataTexture(bytes,w,h,THREE.RGBAFormat);t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}

// Every channel is derived from the same seeded physical field. RGB is display
// color; height and packed roughness/metalness are linear data, never sRGB.
function surface(name,w,h,sample){const color=new Uint8Array(w*h*4),height=new Uint8Array(w*h*4),orm=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,s=sample(x/w,y/h);for(let k=0;k<3;k++){color[i+k]=clamp(s.color[k],0,255);height[i+k]=clamp(s.height)*255;}orm[i]=255;orm[i+1]=clamp(s.roughness)*255;orm[i+2]=clamp(s.metalness||0)*255;color[i+3]=height[i+3]=orm[i+3]=255;}const result={map:texture(color,w,h,true),bumpMap:texture(height,w,h),roughnessMap:texture(orm,w,h),metalnessMap:null};result.map.name=name+' / albedo';result.bumpMap.name=name+' / height';result.roughnessMap.name=name+' / roughness-metalness';return result;}

export function timberSurface({seed=71,base=[112,73,44],finished=false}={}){return surface(finished?'finished walnut':'worn walnut',768,384,(u,v)=>{const broad=noise(u,v,3,7,seed),warp=.013*Math.sin(u*TAU)+.009*Math.sin(u*TAU*3+v*TAU*2),vv=v+warp;const grain=Math.pow(.5+.5*Math.sin(vv*TAU*54+2*Math.sin(u*TAU)),6),pores=Math.pow(noise(u,v,64,128,seed+1),6),wear=noise(u,v,4,11,seed+3);const variation=(broad-.5)*29-grain*15-pores*22+(wear-.5)*(finished?5:17);return{color:base.map((c,i)=>c+variation*[1,.79,.53][i]),height:.52-grain*.12-pores*.14,roughness:finished?.34+grain*.13+pores*.12:.65+grain*.12+wear*.13};});}

export function mineralSurface({seed=92,base=[174,163,140],coarse=true}={}){return surface(coarse?'lime plaster':'fine plaster',384,384,(u,v)=>{const cloud=noise(u,v,4,4,seed),pore=noise(u,v,96,96,seed+9),n=(cloud-.5)*(coarse?15:6)+(pore-.5)*5;return{color:base.map(c=>c+n),height:.5+(pore-.5)*(coarse?.5:.15),roughness:coarse?.91+pore*.08:.83+pore*.1};});}

export function lacquerSurface(){return surface('green lacquer',384,384,(u,v)=>{const brush=noise(u,v,9,96,204),wear=noise(u,v,5,8,207),n=(brush-.5)*5+(wear-.5)*7;return{color:[48+n,76+n,65+n],height:.5+(brush-.5)*.1,roughness:.28+wear*.15};});}

export function brassSurface(){const s=surface('antique brass',384,384,(u,v)=>{const age=noise(u,v,8,10,83),patina=clamp((age-.48)*2.6),brush=noise(u,v,5,140,84),n=(brush-.5)*6;return{color:[mix(180,70,patina)+n,mix(137,91,patina)+n,mix(65,64,patina)+n],height:.5+(brush-.5)*.1-patina*.07,roughness:.25+patina*.44,metalness:1-patina*.74};});s.metalnessMap=s.roughnessMap;return s;}

export function paperSurface(){return surface('paper fibres',384,384,(u,v)=>{const fibre=noise(u,v,100,36,111),age=noise(u,v,5,5,115);return{color:[222+(age-.5)*12,207+(age-.5)*13,175+(age-.5)*15],height:.5+(fibre-.5)*.2,roughness:.9+fibre*.09};});}

export function tileSurface(){return surface('newsroom tile',512,512,(u,v)=>{const x=u*4,y=v*4,fx=x-Math.floor(x),fy=y-Math.floor(y),edge=Math.min(fx,1-fx,fy,1-fy),grout=clamp((.022-edge)/.012),alt=(Math.floor(x)+Math.floor(y))%2,cloud=noise(u,v,14,14,291);const base=alt?[105,125,116]:[122,137,123];return{color:base.map((c,i)=>mix(c+(cloud-.5)*10,[92,96,81][i],grout)),height:.55-grout*.3,roughness:mix(.58+cloud*.13,.96,grout)};});}

export const SURFACE_SEEDS=Object.freeze({workshop:71,newsroom:113,plaster:92,paint:204,brass:83,paper:111,tile:291});
