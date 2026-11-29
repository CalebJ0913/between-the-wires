// Shared spatial dimensions: used by the rendered scene and layout checks.
export const HALF=3.6;
export const DIVIDER={length:2.55,height:2.55,x:-2.65,z:-2.65};
export const STATIONS={
  workshop:{x:-.85,z:2.2,w:3.7,d:1.24,rotation:0},
  receiving:{x:2.55,z:.75,w:1.65,d:1.2,rotation:Math.PI/2},
  editor:{x:.85,z:-1.85,w:2.3,d:1.3,rotation:Math.PI/2},
  newspaper:{x:2.8,z:-1.4,w:.7,d:1.12,rotation:0}
};
// These three contact points follow the wire around the front exhibit post.
export const CORNER_SADDLES = [[3.15,1.06,3.64], [3.64,1.06,3.15]];
export const CORNER_BEND = [3.792,1.27,3.792];

// The joint lies on a straight run tangent to the sweep around the corner post.
export const JOINT_START=[3.373,1.15,3.701], JOINT_END=[3.603,1.242,3.770];
export const SENDING_PLINTH=[
 [.95,.79,2.914],
 [.95,.79,3.64],[2.7,.79,3.64],[2.85,.80,3.64],CORNER_SADDLES[0],
 [3.327,1.1316,3.6872],JOINT_START,JOINT_END,[3.649,1.2604,3.7838],
 [3.73,1.27,3.812],CORNER_BEND,[3.82,1.27,3.745],[3.82,1.26,3.68],
 [3.77,1.21,3.48],CORNER_SADDLES[1]
];
export const RECEIVING_PLINTH=[
 [3.64,.96,2.92],[3.64,.83,2.58],[3.64,.79,2.25],[3.64,.79,2.02],
 [3.61,.78,1.85],[3.54,.765,1.70],[3.39,.76,1.51],[3.251,.774,1.392],[3.198,.79,1.353]
];
export const PLINTH_WIRE=[...SENDING_PLINTH,...RECEIVING_PLINTH];
// The light instrument leads leave their binding posts horizontally, settle
// onto the wood outside the working papers, then curl over the desk rims.
export const SENDING_LEAD=[
 [.641,1.815,2.361],[.682,1.815,2.361],[.738,1.790,2.394],
 [.774,1.701,2.449],[.798,1.661,2.496],[.810,1.652,2.524],
 [.825,1.650,2.585],[.854,1.650,2.701],
 [.882,1.650,2.802],[.897,1.645,2.843],[.927,1.611,2.866],
 [.949,1.548,2.867],[.95,1.019,2.881],[.95,.871,2.883],
 [.95,.816,2.888],...SENDING_PLINTH
];
export const RECEIVING_LEAD=[
 ...RECEIVING_PLINTH,[3.198,.816,1.35],[3.192,.871,1.35],
 [3.191,1.035,1.35],[3.178,1.552,1.348],[3.175,1.61,1.316],
 [3.160,1.647,1.281],[3.122,1.651,1.252],[3.021,1.650,1.16],
 [2.916,1.650,1.037],[2.858,1.652,.968],[2.837,1.661,.945],
 [2.795,1.721,.896],[2.750,1.808,.870],
 [2.718,1.836,.866],[2.688,1.836,.866]
];
export const CABLE_POINTS=[...SENDING_LEAD,...RECEIVING_LEAD];
export function footprint(s){const rotated=Math.abs(s.rotation)>1;return {x:s.x,z:s.z,w:rotated?s.d:s.w,d:rotated?s.w:s.d};}
