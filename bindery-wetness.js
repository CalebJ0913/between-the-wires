import * as THREE from 'three';

// The apron and the reflection share the line where runoff actually lands.
// Keep the full eave length, translating its edge to the first measured drip.
export function binderyWetnessUniforms(ends, impacts) {
  const [a,b]=ends;
  const edge=new THREE.Vector2(b.x-a.x,b.z-a.z).normalize();
  const outward=new THREE.Vector2(-edge.y,edge.x);
  const shift=(impacts[0].x-a.x)*outward.x+(impacts[0].y-a.z)*outward.y;
  const dx=outward.x*shift, dz=outward.y*shift;
  return {
    binderyLip:{value:new THREE.Vector4(a.x+dx,a.z+dz,b.x+dx,b.z+dz)},
    dripSites:{value:new THREE.Vector4(impacts[0].x,impacts[0].y,impacts[1].x,impacts[1].y)}
  };
}

export const pavingGLSL=`
  float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float pavingJoint(vec2 tile,out vec2 cell){
    float row=floor(tile.y);
    tile.x+=mod(row,2.)*.5+.14*hash2(vec2(row,3.));
    cell=floor(tile);
    vec2 g=.5-abs(fract(tile)-.5), aa=fwidth(tile);
    float joint=min(smoothstep(.003,.027+aa.x*.45,g.x),smoothstep(.008,.049+aa.y*.45,g.y));
    return mix(joint,.91,smoothstep(.28,.90,max(aa.x,aa.y)));
  }
`;

export const binderyWetnessGLSL=`
  uniform vec4 binderyLip,dripSites;
  // x is the finite footprint of this shopfront, y its sheltered-to-wet gradient.
  vec2 binderyWetness(vec2 p){
    vec2 span=binderyLip.zw-binderyLip.xy, tangent=normalize(span);
    vec2 delta=p-(binderyLip.xy+binderyLip.zw)*.5;
    float along=dot(delta,tangent), across=dot(delta,vec2(-tangent.y,tangent.x));
    float halfSpan=length(span)*.5;
    float footprint=(1.-smoothstep(halfSpan-.12,halfSpan+.20,abs(along)))*
      smoothstep(-1.62,-1.34,across)*(1.-smoothstep(.36,.82,across));
    float toDrip=min(distance(p,dripSites.xy),distance(p,dripSites.zw));
    float splash=1.-smoothstep(.06,.32,toDrip);
    float scallop=.026*sin(9.3*along)+.011*sin(21.5*along);
    float filterWidth=min(.055,fwidth(across));
    float exposure=smoothstep(-.065-filterWidth,.22+filterWidth,across+scallop+.095*splash);
    return vec2(footprint,exposure);
  }
`;
