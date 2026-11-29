import * as THREE from './vendor/three.module.js';

const sets = new Map();
const loads = [];
const loader = new THREE.TextureLoader();

function surfaceSet(finish) {
  if (sets.has(finish)) return sets.get(finish);
  function texture(channel) {
    const url = new URL('./surfaces/' + finish + '-' + channel + '.jpg', import.meta.url);
    let loaded, failed;
    loads.push(new Promise((resolve, reject) => { loaded = resolve; failed = reject; }));
    const map = loader.load(url.href, loaded, undefined, () => failed(new Error('纹理加载失败：' + url.pathname)));
    map.name = finish + ' / ' + channel;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    if (channel === 'color') map.colorSpace = THREE.SRGBColorSpace;
    map.userData.mimeType = 'image/jpeg';
    return map;
  }
  const maps = {map:texture('color'), normalMap:texture('normal'), roughnessMap:texture('rough')};
  sets.set(finish,maps);
  return maps;
}

export const joineryMaps = () => surfaceSet('joinery');
export const benchMaps = () => surfaceSet('bench');
export const plasterMaps = () => surfaceSet('plaster');
export const limewashMaps = () => surfaceSet('limewash');
export const boardMaps = () => surfaceSet('boards');
export const capturedSurfacesReady = () => Promise.all(loads);
