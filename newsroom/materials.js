import * as THREE from '../vendor/three.module.js';
import {surface} from '../materials.js';
import {benchMaps,joineryMaps} from '../captured-surfaces.js';
import {PENCIL_MARK} from './papers.js';

// These two working forms are exhibit drawings. Only the sheet on the rack
// and the historical record use the scanned newspaper.
function formFooter(ctx, w, h, proof, language) {
  ctx.fillStyle = proof ? '#e8ddc5' : '#ddd3ad';
  ctx.fillRect(0, h - 51, w, 51);
  ctx.fillStyle = '#736955';
  ctx.textAlign = 'right';
  ctx.font = '20px SimSun, Georgia, serif';
  ctx.fillText(language === 'en' ? 'Exhibit reconstruction' : '流程示意', w - 38, h - 22);
}

function workingForm(proof, language) {
  return surface((ctx, w, h) => {
    ctx.fillStyle = proof ? '#e8ddc5' : '#ddd3ad';
    ctx.fillRect(0, 0, w, h);
    const left = 38, right = w - 38, top = 104, bottom = h - 57;
    ctx.strokeStyle = proof ? '#9e6550' : '#717f71';
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, right - left, bottom - top);
    ctx.fillStyle = '#3c392e';
    ctx.textAlign = 'center';
    ctx.font = 'bold 53px SimSun, "Songti SC", serif';
    ctx.fillText(proof ? '校　樣' : '收 電 稿', w / 2, 72);

    const columns = proof ? 8 : 6;
    const pitch = (right - left) / columns;
    const lines = proof
      ? ['展陳校樣','來電交編者查閱','逐項核對字句','以朱筆圈出待校處',
         '核對段落次序','檢視版面行款','訂正後覆核','交付排印']
      : ['展陳示意','收電時刻','來電地點','收電字數','抄錄','交編'];
    for (let col = 0; col < columns; col++) {
      const x = right - (col + 0.5) * pitch;
      ctx.fillStyle = '#9b927a';
      if (col) ctx.fillRect(x + pitch / 2, top, 1, bottom - top);
      ctx.fillStyle = proof ? '#484437' : '#4c5145';
      ctx.font = (proof ? '27px SimSun' : '28px KaiTi') + ', SimSun, serif';
      [...lines[col]].forEach((glyph,row)=>ctx.fillText(glyph,x,top+39+row*34));
      if (!proof) {
        ctx.strokeStyle='#b8b09a';
        ctx.beginPath(); ctx.moveTo(x,top+205); ctx.lineTo(x,bottom-18); ctx.stroke();
      }
    }
    if (proof) {
      ctx.strokeStyle = '#a43e2d';
      const marks=[PENCIL_MARK,{u:0.56,v:0.59,rx:17/w,ry:26/h},{u:0.33,v:0.47,rx:17/w,ry:26/h}];
      for (const mark of marks) {
        const {u:x,v:y,rx,ry}=mark;
        ctx.lineWidth = mark===PENCIL_MARK ? 6.5 : 5;
        ctx.beginPath();
        ctx.ellipse(w*x, h*y, w*rx, h*ry, 0.12, 0, 2*Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(w*x+15,h*y-15);
        ctx.quadraticCurveTo(w*x+40,h*y-36,w*x+50,h*y-29);
        ctx.stroke();
      }
    }
    formFooter(ctx,w,h,proof,language);
  }, 448, 640);
}

export function newsroomMaterials(era, paper, newsTexture, language='zh') {
  function timber(maps, tint) {
    const mat = new THREE.MeshStandardMaterial({...maps,color:tint,roughness:.88,
      normalScale:new THREE.Vector2(.32,.32),vertexColors:true});
    mat.userData.timber=true;
    return mat;
  }
  const oak=timber(joineryMaps(),0xf1dfc0), topWood=timber(benchMaps(),0xf5e7cd);
  const green = era.newsPaint.clone();
  green.color.set(0xcfdbce);
  green.clearcoat = 0.25;
  const metal = (color, roughness, metalness=0.8) =>
    new THREE.MeshStandardMaterial({color, roughness, metalness});
  const printed = (map, color) => new THREE.MeshStandardMaterial({
    map, color, roughness:1, bumpMap:paper.bumpMap,
    roughnessMap:paper.roughnessMap, bumpScale:0.0014
  });
  const tape = surface((ctx,w,h) => {
    ctx.fillStyle = '#f1e4c4';
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = '#3c3732';
    for (const [index,t] of [0.48,0.51,0.56,0.61,0.66,0.72,0.75,0.81,0.86,0.93].entries()) {
      ctx.fillRect(w*t,h*0.43,index%3===1?10:4,h*0.14);
    }
  },512,32);
  const copy = printed(workingForm(false,language),0xe7dbc3);
  const proof = printed(workingForm(true,language),0xe1d8c8);
  return {
    setFormLanguage(next) {
      for (const mat of [copy,proof]) {
        const canvas=mat.map.image;
        formFooter(canvas.getContext('2d'),canvas.width,canvas.height,mat===proof,next);
        mat.map.needsUpdate=true;
      }
    },
    oak, topWood, green, iron:era.newsMetal, steel:era.nickel,
    casting:metal(0x42504a,.69,.44), castLip:metal(0x69746b,.58,.49),
    brass:metal(0xc4a168,0.45,.75), copper:metal(0x985536,0.4), ink:metal(0x222521,0.34,0.4),
    paper:printed(null,0xe2d5b8), edges:printed(null,0xc1ae8d),
    roll:printed(null,0xf2e6ca), tape:printed(tape,0xffffff), copy, proof, news:printed(newsTexture,0xf5efdf),
    blotter:metal(0x344842,0.94,0), red:metal(0x943e2a,0.65,0.02), cord:metal(0x816b48,0.98,0),
    lining:metal(0xe8d4a5,0.52,0.22),
    bulb:new THREE.MeshBasicMaterial({color:0xffe6b4,toneMapped:false})
  };
}

