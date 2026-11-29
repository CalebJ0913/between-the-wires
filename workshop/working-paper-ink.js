import {agedPaper} from '../materials.js';

// These are handwritten exhibit slips. Their few glyphs are traced here so
// they keep the same strokes on devices with different Chinese font packs.
const ding = new Path2D(
  'M5 20 Q24 23 69 16 L82 11 Q88 13 96 21 L90 26 ' +
  'Q69 23 25 29 L12 32 Q7 30 5 20 Z ' +
  'M55 23 Q62 21 68 25 L65 35 L65 75 Q65 86 51 94 ' +
  'Q48 83 32 73 Q49 79 53 74 Q57 61 55 23 Z'
);
const circle = new Path2D(
  'M50 8 C75 6 92 25 91 51 C90 78 76 91 50 93 ' +
  'C23 93 8 75 8 51 C7 28 23 11 50 8 Z ' +
  'M48 18 C29 19 19 35 19 52 C19 72 32 84 51 83 ' +
  'C70 82 82 69 81 48 C80 29 69 17 48 18 Z'
);
const twoChinese = new Path2D(
  'M22 28 Q42 30 65 24 L72 20 L83 28 L78 33 Q57 32 27 37 Z ' +
  'M4 68 Q30 70 76 63 L85 59 L96 68 L92 74 Q57 72 12 79 Z'
);
const oneChinese = new Path2D('M6 49 Q40 49 75 41 L84 36 L96 46 L90 52 Q44 55 13 59 Z');
const threeChinese = new Path2D('M20 20 L70 14 L78 10 L86 19 L78 24 L25 28 Z M25 47 L65 41 L74 37 L81 46 L72 51 L30 55 Z M5 76 Q45 75 80 67 L88 62 L98 72 L89 77 L11 86 Z');
const seven = new Path2D('M7 49 L43 42 L39 13 L47 6 L53 13 L53 40 L79 33 L88 26 L97 35 L89 41 L53 49 L55 72 Q57 85 74 81 Q85 79 89 65 L93 78 L91 87 Q80 97 60 93 Q46 92 45 76 L43 51 L14 60 Z');
const zero = new Path2D(
  'M62 5 C84 2 94 20 90 48 C85 77 69 97 44 97 ' +
  'C19 96 9 75 14 48 C19 22 37 5 62 5 Z ' +
  'M59 14 C44 13 34 28 28 49 C22 73 24 88 43 88 ' +
  'C59 88 71 71 77 47 C82 26 77 13 59 14 Z'
);
const two = new Path2D(
  'M15 31 C19 15 32 6 51 5 C72 4 86 16 83 34 ' +
  'C81 49 65 60 51 69 L28 84 Q51 80 73 82 L89 78 ' +
  'L83 93 Q68 98 49 94 Q25 90 12 96 L8 87 ' +
  'Q33 67 49 52 C65 38 72 27 65 19 C56 8 35 15 29 30 ' +
  'L24 38 L15 37 Z'
);

function glyph(ctx, path, x, y, width, height) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 100, height / 100);
  ctx.fill(path);
  ctx.restore();
}

const stationery = {
  note: {
    width: 160, height: 120, stock: '#cfa77969', inkScale: .78,
    write(ctx) {
      glyph(ctx, ding, 45, 10, 94, 99);
    }
  },
  record: {
    width: 240, height: 110, stock: '#cccfb18a', inkScale: 1,
    write(ctx) {
      // Working notes use the first three entries of the actual scanned column.
      // Keep the checked middle line dark enough to follow in the desk view.
      const entries=[[oneChinese,oneChinese],[ding,twoChinese],[seven,threeChinese]];
      for (const [i,[character,ending]] of entries.entries()) {
        const y=12+i*30, inset=[2,0,4][i];
        ctx.fillStyle=i===1?'#443a30':'#746e59';
        glyph(ctx,character,28+inset,y,28,22);
        [circle,circle,circle,ending].forEach((symbol,j)=>
          glyph(ctx,symbol,83+inset+j*30,y+[1,0,1,-1][j],23,19));
      }
      ctx.strokeStyle='#884c3e'; ctx.lineWidth=1.7;
      ctx.beginPath();ctx.ellipse(204,54,4.1,3.2,-.26,0,Math.PI*2);ctx.stroke();
    }
  },
  dispatch: {
    width: 153, height: 80, stock: '#fbf1d6ae', inkScale: .88,
    write(ctx) {
      ctx.fillStyle='#352f26';
      glyph(ctx, zero, 11, 11, 31, 57);
      glyph(ctx, zero, 45, 11, 31, 56);
      glyph(ctx, zero, 79, 10, 31, 57);
      glyph(ctx, two, 112, 11, 32, 57);
    }
  }
};

export function createWorkingPaperInk(kind) {
  const {width, height, stock, inkScale, write} = stationery[kind];
  return agedPaper((ctx, w, h) => {
    ctx.fillStyle = stock;
    ctx.fillRect(0, 0, w, h);
    ctx.scale(w / width, h / height);
    if(kind==='record'){
      ctx.strokeStyle='#965b4978';ctx.lineWidth=.95;
      ctx.beginPath();ctx.moveTo(66,6);ctx.lineTo(65,103);ctx.stroke();
      ctx.strokeStyle='#77775962';ctx.lineWidth=.7;
      for(const y of [38,68,98]){
        ctx.beginPath();ctx.moveTo(14,y);ctx.lineTo(225,y-1);ctx.stroke();
      }
    }
    ctx.translate(width * (1 - inkScale) / 2, height * (1 - inkScale) / 2);
    ctx.scale(inkScale, inkScale);
    const ink = ctx.createLinearGradient(0, 0, width * .3, height);
    ink.addColorStop(0, '#634b35');
    ink.addColorStop(.55, '#4d3928');
    ink.addColorStop(1, '#5e4732');
    ctx.fillStyle = ink;
    write(ctx);
  }, width * 4, height * 4);
}
