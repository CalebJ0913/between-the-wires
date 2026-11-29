import {loft} from '../geometry-quality-kit/procedural-mesh.js';
import {profileSlab,roundedLoop} from './craft.js';

// A yoke-back chair drawn from the seat datum: four canted stiles, a floating
// seat, and an S-shaped splat fitted into the top rail rather than across it.
export function scribeChair(c,desk,m) {
  const chair=c.group(desk,'joinered-yoke-back-chair',[-.20,0,1.03]);
  chair.rotation.y=-.10;
  for(const side of [-1,1]) {
    for(const back of [-1,1]) {
      const rear=back===1;
      const sections=rear ? [[.415,.252,.235,.061],[.55,.246,.231,.055],[.86,.220,.208,.068],
        [.94,.215,.205,.060],[1.18,.222,.235,.047],[1.46,.251,.274,.051]]
        : [[.415,.258,.239,.062],[.51,.25,.235,.055],[.82,.226,.214,.063],[.872,.222,.208,.078]];
      const rings=sections.map(([y,x,z,w])=>roundedLoop(w,w,.009,3).map(([a,b])=>[a+side*x,b+back*z,y]));
      c.part(chair,(rear?'raked-rear':'splayed-front')+'-stile-'+side,loft(rings,{closeV:true,capStart:true,capEnd:true}),m.wood);
    }
    c.block(chair,'side-seat-rail-'+side,.053,.106,.363,[side*.221,.829,0],m.wood,.009);
    c.block(chair,'side-stretcher-'+side,.035,.035,.425,[side*.241,.59,0],m.rubbedWood,.007);
  }
  for(const z of [-.211,.211]) c.block(chair,'seat-rail-'+z,.386,.092,.052,[0,.836,z],m.wood,.009);
  c.block(chair,'front-footrest',.454,.048,.047,[0,.556,-.231],m.rubbedWood,.010);
  c.block(chair,'rear-stretcher',.446,.035,.037,[0,.615,.225],m.wood,.007);
  c.part(chair,'seat-frame',profileSlab([[.870,.524,.458,.032],[.884,.553,.488,.041],[.91,.550,.485,.042]]),m.wood,[0,0,-.016]);
  c.part(chair,'fitted-seat-panel',profileSlab([[.910,.48,.408,.028],[.915,.47,.397,.029]]),m.endgrain,[0,0,-.016]);
  const levels=[[.91,.067,.194],[.98,.096,.198],[1.05,.117,.191],[1.17,.152,.203],
    [1.28,.123,.234],[1.385,.096,.254],[1.45,.092,.275]];
  const splat=levels.map(([y,w,z])=>roundedLoop(w,.035,.007,2).map(([a,b])=>[a,b+z,y]));
  c.part(chair,'waisted-back-splat',loft(splat,{closeV:true,capStart:true,capEnd:true}),m.endgrain);
  // The raised ends of this shaped crest connect both posts.
  const section=[[-.021,-.033],[.017,-.033],[.029,-.017],[.029,.019],[.016,.032],[-.020,.032],[-.029,.017],[-.029,-.012]];
  const crest=[-.319,-.297,-.252,-.16,0,.16,.252,.297,.319].map(x=>{
    const t=Math.abs(x)/.319, z=.273+.012*(1-t*t), y=1.459+.061*t**2.4;
    return section.map(([dy,dz])=>[x,z+dz,y+dy]);
  });
  c.part(chair,'shaped-top-yoke',loft(crest,{closeV:true,capStart:true,capEnd:true}),m.rubbedWood);
  return chair;
}
