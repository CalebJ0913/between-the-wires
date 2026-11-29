import {curvedSolid} from './craft.js';

export function buildCodebook(c,root,m){
 const g=c.group(root,'archival-codebook',[-.9,1.637,-.12]);
 const width=.433,depth=.615;
 for(const side of [-1,1]){
  const x=side*.229;
  c.block(g,`cloth-cover:${side}`,.457,.019,.657,[x,.011,0],m.cover,.006);
  const shape=(u,v)=>{
   const t=side<0?1-u:u;
   return .052+.077*Math.exp(-Math.pow((t-.11)/.32,2))+.014*t*t+.008*Math.sin(v*Math.PI)*t;
  };
  const block=curvedSolid(width-.005,depth-.009,(u,v)=>shape(u,v)-.019,{nx:22,nz:10,block:true});
  c.part(g,`page-block:${side}`,block,m.edges,[x,.008,0],24);
  // Three physical gatherings cover the edge block; the sewn gutter is the
  // fixed point from which their fore edges splay in use.
  for(let i=0;i<3;i++){
   const sideOffset=side*(i-1)*.0027;
   const signature=curvedSolid(width-i*.0006,depth+.003*(2-i),(u,v)=>{
    const fore=side<0?1-u:u;
    return shape(u,v)-.015+i*.0045+.0025*fore*Math.sin(v*4.2+i*.6);
   },{nx:18,nz:8,thickness:.0039});
   c.part(g,'curved-signature-'+side+'-'+i,signature,m.paper,[x+sideOffset,.008,.003*(2-i)],27);
  }
  const sheet=curvedSolid(width,depth,shape,{nx:26,nz:14,thickness:.0025});
  const leaf=c.part(g,`historical-leaf:${side}`,sheet,[m.archival,m.paper],[x,.008,0],26);
  leaf.userData.artifact='codebook';
  // Two lightly separated leaf edges add a readable layered silhouette.
  for(let layer=0;layer<2;layer++){
   const edge=[];for(let i=0;i<=24;i++){const u=i/24;edge.push([x+(u-.5)*width,shape(u,1)-.002-layer*.005,.307+layer*.001]);}
   c.sweep(g,`fore-edge:${side}:${layer}`,edge,.0011,m.paper,5);
  }
 }
 c.block(g,'binding-gutter',.025,.035,.63,[0,.043,0],m.cover,.006);
 const seam=[[-.008,.079,-.3],[-.008,.093,-.15],[-.009,.101,0],[-.008,.093,.15],[-.008,.079,.3]];
 c.sweep(g,'binding-thread',seam,.002,m.thread,6);
 // The bookmark is a volumetric strip; it rests on the front cover and tabletop.
 const strip=curvedSolid(.025,.23,(_,v)=>.033+.055*Math.pow(1-v,2),{nx:1,nz:14,thickness:.002});
 c.part(g,'linen-bookmark',strip,m.ribbon,[.015,0,.3],20);
 g.traverse(o=>{o.userData.artifact='codebook';});
 return g;
}
