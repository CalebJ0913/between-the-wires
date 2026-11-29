import {curvedSolid} from './craft.js';
import {DESK_TOP} from './desk.js';

// Positions are in tabletop coordinates. The note sits just in front of the
// book, the record beside its fore-edge, and the dispatch beside the key.
const slips = [
  {kind:'note',     x:-1.48, z: .39, width:.39, depth:.33, angle:-.14, cornerLift:.008},
  {kind:'record',   x: -.01, z: .31, width:.70, depth:.32, angle: .10, cornerLift:.006},
  {kind:'dispatch', x:  .30, z:-.23, width:.51, depth:.26, angle: .23, cornerLift:.006}
];

// A pressed crease stands up between two flat panels. The ridge runs just
// left of the character, with a slightly softer slope on its open side.
function noteFold(u,v) {
  const distance=u-(.32+.065*(v-.5));
  const span=distance<0 ? .23 : .38;
  const shoulder=Math.max(0,1-Math.abs(distance)/span);
  return .032*shoulder**1.65*(.93+.07*v);
}

export function buildWorkingPapers(c, desk, materials) {
  const papers = c.group(desk,'working-papers');
  const thickness = .0024;
  for (const {kind,x,z,width,depth,angle,cornerLift} of slips) {
    const folded=kind==='note';
    const top=(u,v)=>thickness+cornerLift*u**4*(1-v)**3+(folded?noteFold(u,v):0);
    const sheet=curvedSolid(width,depth,top,{nx:folded?28:8,nz:6,thickness});
    const paper = c.part(papers,kind,sheet,[materials[kind],materials.paper],[x,DESK_TOP+.0008,z]);
    paper.rotation.y = angle;
  }
  return papers;
}
