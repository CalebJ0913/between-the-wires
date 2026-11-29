import * as THREE from 'three';

// Two narrow open drains at the foot of the actual shop kerbs. The road
// cutouts, stone cross-sections, water, bridge slabs and rain collisions all
// use the same dimensions in world space.
export function marketRunnels(stone,walks,road,lamps) {
  const width=.36, waterHeight=road-.041;
  const slabLength=index=>index===2?.53:.36;
  const wearAt=index=>.007*(1+Math.sin(index*2.63));
  const runs=[walks[0],walks[2]].map(([x,z,w,d],i)=>{
    const kerbWidth=i===0?.22:.17, left=x+w/2+kerbWidth/2-.007;
    const start=z-d/2+.20, end=z+d/2-.20;
    const covers=i===0?[-8.7,-3.36,3.38,end-.22]:[start+.22,-6.47,3.82,end-.24];
    return {left,start,end,covers};
  });
  const bounds=runs.map(r=>new THREE.Vector4(r.left,r.start,r.left+width,r.end));
  const positions=[],uvs=[];
  const colours=[0x6b7371,0x84908a,0x717c77,0x7c8179];
  for(const {left,start,end,covers} of runs){
    const point=(s,t,h)=>new THREE.Vector3(left+t,road+h,s);
    const count=Math.ceil((end-start)/.87), pitch=(end-start)/count;
    for(let i=0;i<count;i++){
      const a=start+i*pitch,b=a+pitch,wear=wearAt(i);
      const rim=width-.05-wear;
      const cut=(t0,h0,t1,h1,shade,from=a,to=b)=>{
        stone.quad(point(from,t0,h0),point(to,t0,h0),point(to,t1,h1),point(from,t1,h1),shade);
      };
      // The flecked inside faces slope towards the bed. The outer lip is
      // nearly flush with the carriageway and has individually worn stones.
      cut(0,.014,.073,-.083,0x687571);
      cut(.073,-.083,width-.103,-.083,0x455652);
      cut(width-.103,-.083,rim,.006+wear,0x65736f);
      cut(rim,.006+wear,width+.045,.003,0x566560,a,a+.016);
      cut(rim,.006+wear,width+.045,.003,colours[i%colours.length],a+.016,b);
    }
    for(const s of [start,end]){
      stone.quad(point(s,0,.012),point(s+.001,width+.045,.003),
        point(s+.001,width+.045,-.087),point(s,0,-.087),0x626e68);
    }
    for(const [index,s] of covers.entries()){
      if(index===1){
        // Bars and bearings straddle the opening. Their gaps show water.
        for(const lip of [.019,width-.016])stone.box(left+lip,road+.012,s,.052,.055,.54,0x4f5b57);
        for(let j=-2;j<=2;j++)stone.box(left+width/2,road+.027,s+j*.107,width+.03,.033,.037,0x6d766d);
      }else{
        const length=slabLength(index);
        stone.box(left+width*.46,road+.027,s,width+.14,.078,length,0x81867a);
      }
    }
    // The water meets the sloped walls at the depth of its free surface.
    const inner=.041,outer=width-.079;
    for(const [s,t] of [[start,inner],[end,inner],[end,outer],[start,inner],[end,outer],[start,outer]]){
      positions.push(left+t,waterHeight,s);uvs.push((t-inner)/(outer-inner),s);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  const uniforms={lamps:{value:lamps},time:{value:0},rain:{value:1}};
  const material=new THREE.ShaderMaterial({
    uniforms,toneMapped:false,
    vertexShader:`
      varying vec2 channel;varying vec3 world;
      void main(){
        channel=uv;world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform vec3 lamps[${lamps.length}];uniform float time,rain;
      varying vec2 channel;varying vec3 world;
      float grain(vec2 p){
        return fract(sin(dot(p,vec2(43.53,87.11)))*16381.73);
      }
      float variation(vec2 p){
        vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(grain(cell),grain(cell+vec2(1,0)),f.x),
          mix(grain(cell+vec2(0,1)),grain(cell+1.),f.x),f.y);
      }
      void main(){
        float across=channel.x,along=channel.y;
        float sweep=variation(vec2(across*1.6,along*2.7));
        float fine=variation(vec2(across*3.2+along*1.3,along*13.1-time*.57));
        float wave=sin(along*16.3-time*1.48+6.1*sweep);
        float ripple=sin(along*31.1-time*2.35+3.8*fine);
        float resolved=1.-smoothstep(.075,.31,fwidth(along));
        float movement=(.20+.80*rain)*resolved;
        vec3 normal=normalize(vec3(.074*movement*(fine-.5),1.,
          movement*(.044*wave+.027*ripple)));
        vec3 eye=normalize(cameraPosition-world);
        vec3 ray=reflect(-eye,normal);
        float fresnel=pow(1.-max(dot(normal,eye),0.),2.4);
        vec3 water=mix(vec3(.016,.028,.030),vec3(.071,.105,.122),fresnel);
        float broken=mix(.56,.19+.81*smoothstep(.23,.78,.65*fine+.35*sweep),resolved);
        for(int j=0;j<${lamps.length};j++){
          vec3 source=lamps[j]-world;
          vec2 offset=ray.xz*(source.y/max(.035,ray.y))-source.xz;
          float mirror=exp(-dot(offset,offset)*.64);
          float spill=exp(-dot(source.xz,source.xz)*.30);
          water+=vec3(.215,.114,.054)*(mirror*(.62+.38*fresnel)+.18*spill)*broken;
        }
        float bank=smoothstep(0.,.17,across)*(1.-smoothstep(.83,1.,across));
        water*=.69+.31*bank;
        gl_FragColor=vec4(water,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Water between the cut stone gutter walls';mesh.raycast=()=>{};
  function surfaceAt(x,z){
    for(const run of runs){
      if(x<=run.left || x>=run.left+width || z<=run.start || z>=run.end)continue;
      const t=x-run.left;
      for(const [index,s] of run.covers.entries()){
        const along=Math.abs(z-s);
        if(index!==1 && along<=slabLength(index)*.5)return road+.066;
        if(index===1 && along<=.27){
          if(t<.045 || t>width-.042)return road+.0395;
          if(Math.abs(along-.107*Math.round(along/.107))<=.0185 && along<=.233)return road+.0435;
        }
      }
      const length=run.end-run.start, count=Math.ceil(length/.87);
      const wear=wearAt(Math.floor((z-run.start)*count/length)),rim=width-.05-wear;
      if(t<.073)return Math.max(waterHeight,road+.014-.097*t/.073);
      if(t>width-.103){
        const up=THREE.MathUtils.clamp((t-width+.103)/(rim-width+.103),0,1);
        return Math.max(waterHeight,road-.083+(.089+wear)*up);
      }
      return waterHeight;
    }
    return null;
  }
  return {mesh,bounds,surfaceAt,update(t,raining){
    uniforms.time.value=raining?t:0;uniforms.rain.value=raining?1:0;
  }};
}
