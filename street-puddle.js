import * as THREE from 'three';
import {binderyWetnessGLSL,pavingGLSL} from './bindery-wetness.js';

// Only this shallow depression needs a moving reflection. The adjoining shop
// is static; its reflection can be cached while the water surface keeps moving.
export function makeBinderyPuddle(shop,impacts,pavementY,wetness) {
  const cx=4.57,cz=-5.53,rx=.465,rz=1.47,level=pavementY+.004;
  const target=new THREE.WebGLRenderTarget(192,160,{colorSpace:THREE.SRGBColorSpace,depthBuffer:true});
  const reflectedScene=new THREE.Scene();
  reflectedScene.name='Bindery reflection contributors';
  reflectedScene.background=new THREE.Color(0x354a53);
  reflectedScene.add(shop.clone(true));
  const virtual=new THREE.PerspectiveCamera();
  const transform=new THREE.Matrix4();
  const uniforms={...wetness,mirror:{value:target.texture},mirrorPV:{value:transform},time:{value:0},
    rainfall:{value:1},centre:{value:new THREE.Vector2(cx,cz)},radii:{value:new THREE.Vector2(rx,rz)},
    strikes:{value:impacts}};
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      uniform mat4 mirrorPV;
      varying vec3 world;
      varying vec4 lookup;
      void main(){
        vec4 point=modelMatrix*vec4(position,1.);
        world=point.xyz;lookup=mirrorPV*point;
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader:`
      uniform sampler2D mirror;
      uniform mat4 mirrorPV;
      uniform vec4 strikes[${impacts.length}];
      uniform vec2 centre,radii;
      uniform float time,rainfall;
      varying vec3 world;varying vec4 lookup;
      ${pavingGLSL}
      ${binderyWetnessGLSL}
      float uneven(vec2 p){
        return .050*sin(7.*p.x+2.*p.y)+.041*sin(14.*p.y-3.*p.x)+.018*cos(p.x*23.+7.*p.y);
      }
      void main(){
        vec2 u=(world.xz-centre)/radii;
        float edge=length(u)+uneven(u);
        vec2 runoff=binderyWetness(world.xz);
        float water=(1.-smoothstep(.83,1.,edge))*mix(1.,runoff.y,runoff.x);
        vec2 cell;
        float joint=pavingJoint(world.xz/vec2(1.23,.58),cell);
        if(water<.008)discard;
        vec2 slope=vec2(0.);
        float crease=0.;
        for(int i=0;i<${impacts.length};i++){
          vec4 strike=strikes[i];
          float age=mod(time+strike.z,strike.w);
          vec2 delta=world.xz-strike.xy;
          float dist=length(delta), radial=dist-age*.92;
          float width=.018+min(.025,fwidth(dist)*.55);
          float crest=exp(-abs(radial)/width),trough=exp(-abs(radial+.075)/width)*.52;
          float fade=(1.-smoothstep(.31,.83,age))*rainfall;
          slope+=delta/max(.024,dist)*(crest-trough)*fade;
          crease+=(crest*.78+trough*.32)*fade;
        }
        vec2 shimmer=vec2(sin(world.z*21.+time*.67),cos(world.x*27.-time*.46))*.0023*rainfall;
        vec2 perturb=slope*.064+shimmer;
        vec4 disturbed=lookup+mirrorPV*vec4(perturb.x,0.,perturb.y,0.);
        vec2 uv=disturbed.xy/disturbed.w*.5+.5;
        vec3 reflected=texture2D(mirror,clamp(uv,.002,.998)).rgb;
        vec3 eye=normalize(cameraPosition-world);
        float grazing=pow(1.-max(0.,eye.y),1.8);
        vec3 waterColour=mix(vec3(.025,.036,.040),reflected,.81+.15*grazing);
        waterColour+=vec3(.044,.054,.055)*crease;
        float stoneRidges=.5+.5*sin(world.z*19.+3.8*sin(world.x*11.));
        float shallows=smoothstep(.53,1.,edge);
        float opacity=water*mix(.66,.9,grazing)*(1.-.42*shallows*stoneRidges);
        opacity*=mix(.36+.64*joint,1.,.54*water*(1.-shallows));
        gl_FragColor=vec4(waterColour,opacity);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(rx*2.38,rz*2.38),material);
  mesh.name='Bindery puddle below the eave';mesh.rotation.x=-Math.PI/2;
  mesh.position.set(cx,level,cz);mesh.renderOrder=1;mesh.raycast=()=>{};
  mesh.updateMatrixWorld(true);
  const corner=[];
  for(const sx of [-1,1])for(const sz of [-1,1])corner.push(new THREE.Vector3(cx+sx*rx*1.19,level,cz+sz*rz*1.19));
  const frustum=new THREE.Frustum(), pv=new THREE.Matrix4(),crop=new THREE.Matrix4();
  const eyeMatrix=new THREE.Matrix4(),lensMatrix=new THREE.Matrix4();
  const forward=new THREE.Vector3(),ndc=new THREE.Vector3();
  let valid=false;
  function update(time,raining,camera,renderer){
    uniforms.time.value=raining?time:0;uniforms.rainfall.value=raining?1:0;
    if(valid && eyeMatrix.equals(camera.matrixWorld) && lensMatrix.equals(camera.projectionMatrix))return;
    pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    if(camera.position.y<=level+.01 || !frustum.intersectsObject(mesh))return;

    virtual.position.copy(camera.position);virtual.position.y=2*level-camera.position.y;
    camera.getWorldDirection(forward);forward.y=-forward.y;
    virtual.up.set(0,1,0).applyQuaternion(camera.quaternion);virtual.up.y=-virtual.up.y;
    virtual.lookAt(forward.add(virtual.position));virtual.updateMatrixWorld();
    pv.multiplyMatrices(camera.projectionMatrix,virtual.matrixWorldInverse);
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    for(const p of corner){
      ndc.copy(p).applyMatrix4(pv);
      left=Math.min(left,ndc.x);right=Math.max(right,ndc.x);
      bottom=Math.min(bottom,ndc.y);top=Math.max(top,ndc.y);
    }
    const hw=Math.max(.002,(right-left)*.57),hh=Math.max(.002,(top-bottom)*.60);
    crop.set(1/hw,0,0,-(right+left)/(2*hw), 0,1/hh,0,-(top+bottom)/(2*hh), 0,0,1,0, 0,0,0,1);
    virtual.projectionMatrix.multiplyMatrices(crop,camera.projectionMatrix);
    virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
    transform.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse);
    const previous=renderer.getRenderTarget(),pendingShadow=renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate=false;
    try{
      renderer.setRenderTarget(target);
      renderer.render(reflectedScene,virtual);
    }finally{
      renderer.setRenderTarget(previous);
      renderer.shadowMap.needsUpdate=pendingShadow;
    }
    eyeMatrix.copy(camera.matrixWorld);lensMatrix.copy(camera.projectionMatrix);valid=true;
  }
  return {mesh,update};
}
