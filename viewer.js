import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { createDiorama } from './scene.js?v=exhibit-lang-1';
import { addDistantBank } from './distant-bank.js';
import { buildStreetCorner } from './street-corner.js?v=layered-rain-1';
import { createReceivingJourney } from './receiving-journey.js';

const viewport = document.getElementById('viewport');
const loading = document.getElementById('loading');
const dialog = document.getElementById('reader-dialog');
const frame = document.getElementById('reader-frame');
const locale = window.WiresLocale;
const text = (zh, en) => locale.get() === 'en' ? en : zh;
const names = {
  codebook: ['1872 · 上海查码室', '1872 · Shanghai telegraph office'],
  network: ['1871 · 国际电报线路', '1871 · International telegraph network'],
  newspaper: ['1919 · 上海报馆', '1919 · Shanghai newsroom']
};
const sourceLinks = [...document.querySelectorAll('[data-reader]')];
const receiverHash = '#receiving-1919';
let visitReceiver = null;
let activeReader = '';
let unavailable = null;

function setReaderTitle(key) {
  activeReader = key;
  document.getElementById('reader-name').textContent = text(...names[key]);
  frame.title = key === 'network' ? text('1871 年国际电报线路说明', 'The 1871 telegraph network') : text('史料原件阅读器', 'Primary source reader');
}

function readSource(key) {
  if (!Object.hasOwn(names, key)) return;
  setReaderTitle(key);
  frame.src = locale.url('./readers/index.html#' + key);
  if (!dialog.open) dialog.showModal();
}
for (const link of sourceLinks) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof dialog.showModal !== 'function') return;
    event.preventDefault();
    readSource(link.dataset.reader);
  });
}
document.getElementById('close-reader').addEventListener('click', () => dialog.close());
frame.addEventListener('load', () => {
  if (!dialog.open) return;
  const child = frame.contentWindow;
  if (!child || !child.document.body || child.location.href === 'about:blank') return;
  child.document.documentElement.classList.toggle('reading-only', !visitReceiver);
  const trim = child.document.createElement('style');
  trim.textContent = '.masthead{display:none} .reader-layout{min-height:100svh}';
  child.document.head.append(trim);
  function showTitle() {
    const key = child.location.hash.slice(1);
    if (key === 'home') dialog.close();
    else if (Object.hasOwn(names, key)) setReaderTitle(key);
  }
  child.addEventListener('hashchange', showTitle);
  child.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); dialog.close(); }
  });
  child.document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-visit-receiver]');
    if (!link || !visitReceiver || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.close();
    visitReceiver();
  });
  showTitle();
});
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    activeReader = '';
    frame.removeAttribute('src');
  }
});

function showUnavailable(reason) {
  unavailable = reason;
  loading.hidden = false;
  loading.textContent = reason === 'assets'
    ? text('部分展品资源载入失败。可从“史料原件”打开扫描。', 'Some exhibit files could not be loaded. The scans are available under Primary sources.')
    : text('当前浏览器未能启动三维展台。仍可阅读史料原件，或下载模型。', 'The 3D exhibit could not start in this browser. You can still read the primary sources or download the model.');
  if (location.hash === receiverHash) {
    const paper = document.createElement('a');
    paper.href = locale.url('./readers/index.html#newspaper');
    paper.textContent = text('直接读《申报》原页', 'Read the Shen Bao facsimile');
    loading.append(' ', paper);
  }
}

function refreshReaderLinks() {
  for (const link of sourceLinks) link.href = locale.url('./readers/index.html#' + link.dataset.reader);
  if (activeReader) setReaderTitle(activeReader);
  if (unavailable) showUnavailable(unavailable);
  else if (!loading.hidden) loading.textContent = text('正在载入街角展台…', 'Loading the street exhibit…');
}
refreshReaderLinks();
locale.onChange(refreshReaderLinks);

function setup() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x0d1824, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.10;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  viewport.append(canvas);

  const query = new URLSearchParams(location.search);
  const view = query.get('view');
  const lightingStudy = view === 'lighting-study';
  const street = !lightingStudy && query.get('edition') !== 'far-bank';
  const model = createDiorama({street, language: locale.get()});
  const updateStreet = street ? buildStreetCorner(model.scene) : null;
  if (!street && !lightingStudy) addDistantBank(model.scene);
  const poster = viewport.querySelector('.initial-frame');
  if (!street) poster.hidden = true;
  const gesture=document.querySelector('.gesture');
  const caption=document.getElementById('station-caption');
  const stationLabel=caption.querySelector('.station-label');
  const stationLinks=[...caption.querySelectorAll('[data-reader]')];
  const captions={
    workshop:['1872 · 查码台', '1872 · Coding desk'],
    newsroom:['1919 · 报馆', '1919 · Newsroom'],
    receiver:['1919 · 收报台', '1919 · Receiving desk'],
    crossing:['1872 → 1919 · 两间工作室相隔 47 年', '1872 → 1919 · The two rooms are 47 years apart']
  };
  function showStation(station) {
    caption.hidden=!station;
    gesture.hidden=Boolean(station);
    caption.dataset.station=station;
    stationLabel.textContent=captions[station] ? text(...captions[station]) : '';
    const inNewsroom=station==='receiver' || station==='newsroom';
    for (const link of stationLinks) {
      link.hidden=link.dataset.reader==='newspaper' ? !inNewsroom : station!=='workshop';
    }
  }
  const touchHints = matchMedia('(max-width:590px), (pointer:coarse)');
  function showGesture(roofOn) {
    if (street && !roofOn) {
      gesture.textContent = touchHints.matches ? text('上下拖动俯看，双指缩放', 'Drag to tilt · Pinch to zoom') : text('上下拖动俯看，左右拖动环看', 'Drag vertically to tilt or sideways to orbit');
      return;
    }
    const drag = street ? text('左右拖动沿街看', 'Drag sideways to explore') : text('拖动旋转', 'Drag to rotate');
    gesture.textContent = drag + (touchHints.matches ? text('，双指缩放', ' · Pinch to zoom') : text('，滚轮缩放', ' · Scroll to zoom'));
  }
  function describeScene() {
    document.getElementById('exhibit-setting').textContent = street ? text('上海街角', 'Shanghai street corner') : text('上海', 'Shanghai');
    canvas.setAttribute('aria-label', street
      ? text('上海街角三维展台。左右拖动或使用左右方向键沿街察看。揭顶后可上下拖动或按上下方向键俯看。加减键缩放，Home 键复位。', 'Shanghai street exhibit. Drag sideways or use the left and right arrow keys to explore. With the roof lifted, drag vertically or use the up and down arrow keys to tilt. Press plus or minus to zoom and Home to reset.')
      : text('可旋转的三维建筑。左右方向键环绕，加减键缩放，Home 键复位。', 'Rotatable 3D model. Use the left and right arrow keys to orbit, plus or minus to zoom, and Home to reset.'));
  }
  describeScene();
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  Object.defineProperty(window, 'wiresModel', { value: model });
  model.setWeather('rain');
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(environment, .025);
  model.scene.environment = target.texture;
  environment.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(34, 1, .08, 120);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.minDistance = 5.8;
  controls.maxDistance = 34;
  controls.minPolarAngle = .2;
  controls.maxPolarAngle = Math.PI / 2 - .035;
  controls.rotateSpeed = .65;
  controls.zoomSpeed = .8;

  const homeTarget = new THREE.Vector3(0, lightingStudy ? 1.85 : 2.20, .18);
  const homeDirection = new THREE.Vector3(.64, lightingStudy ? .34 : .31, .78).normalize();
  const homeDistance = lightingStudy ? 18.6 : street ? 18.5 : 16.7;
  let streetPolar=Math.acos(homeDirection.y);
  function streetAngles(lidded) {
    showGesture(lidded);
    if(!street)return;
    // The pavement runs past the two open faces. Only inspection needs height.
    controls.minAzimuthAngle=THREE.MathUtils.degToRad(0);
    controls.maxAzimuthAngle=THREE.MathUtils.degToRad(94);
    controls.minPolarAngle=lidded ? streetPolar : THREE.MathUtils.degToRad(10);
    controls.maxPolarAngle=lidded ? streetPolar : THREE.MathUtils.degToRad(84);
  }
  streetAngles(true);
  controls.target.copy(homeTarget);
  camera.position.copy(homeTarget).addScaledVector(homeDirection, homeDistance);
  controls.update();
  const state = {
    cutaway: false, partition: true, roof: true, labels: !lightingStudy,
    route: false, inspect: false, weather: 'rain'
  };
  touchHints.addEventListener('change', () => showGesture(state.roof));
  let assetsReady = false;
  let presented = false;
  let sizeDirty = true;
  let dirty = true;
  let raf = 0;
  let timer = 0;
  let lastTick = 0;
  // At this phase the slow eave drop passes a lower pane in both the
  // opening street view and the 45° overview, including in reduced motion.
  const stillRainTime = street ? 2.12 : 2.2;
  let weatherClock = stillRainTime;
  let journey = null;
  let travelTime = 0;
  function queue() {
    dirty = true;
    if (assetsReady && !raf && !document.hidden && !dialog.open) raf = requestAnimationFrame(draw);
  }
  function draw(now) {
    raf = 0;
    if (!dirty || document.hidden || dialog.open) return;
    dirty = false;
    if (sizeDirty) {
      const width = Math.max(1, viewport.clientWidth), height = Math.max(1, viewport.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const widthAllowance = width < 680 ? 1.30 : 1.46;
      camera.fov = THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(17)) * Math.max(1, widthAllowance / camera.aspect)));
      camera.updateProjectionMatrix();
      sizeDirty = false;
    }
    if (journey) {
      if (lastTick) travelTime+=Math.min(120,Math.max(0,now-lastTick));
      const arrived=journey(still.matches ? Infinity : travelTime);
      syncOrbit();
      if (arrived) {
        journey=null;
        markView(newsroomButton);
        showStation('receiver');
      }
    }
    camera.updateMatrixWorld();
    const animate = !lightingStudy && !still.matches;
    if (animate && lastTick) weatherClock += Math.min(.15,(now-lastTick)/1000);
    const clock = animate ? weatherClock : stillRainTime;
    lastTick = now;
    if (model.update(camera, state, clock, null)) renderer.shadowMap.needsUpdate = true;
    updateStreet?.(clock,state.weather,camera,renderer);
    renderer.render(model.scene, camera);
    if (!presented) {
      presented = true;
      poster.hidden = loading.hidden = true;
      for (const button of [...cameraButtons, roofButton]) button.disabled = false;
      window.wiresReady = true;
      window.dispatchEvent(new Event('wires-ready'));
      if (location.hash===receiverHash && !dialog.open && !journey && caption.dataset.station!=='receiver') startVisit();
    }
    clearTimeout(timer);
    if (journey) queue();
    else if (animate) timer=setTimeout(queue,Math.max(0,1000/25-(performance.now()-now)));
  }
  new ResizeObserver(() => { sizeDirty = true; queue(); }).observe(viewport);
  controls.addEventListener('change', () => { if (!journey) queue(); });
  function resume() { lastTick=0; clearTimeout(timer);queue(); }
  document.addEventListener('visibilitychange', resume);
  dialog.addEventListener('close', resume);
  still.addEventListener('change',resume);
  const roofButton = document.getElementById('roof');
  const roofLabel = () => state.roof ? text('揭开屋顶', 'Lift roof') : text('合上屋顶', 'Replace roof');
  roofButton.textContent = roofLabel();
  locale.onChange(lang => {
    describeScene();
    showGesture(state.roof);
    showStation(caption.dataset.station || '');
    roofButton.textContent = roofLabel();
    model.setLanguage(lang, queue);
    queue();
  });
  const resetButton = document.getElementById('reset');
  const workButtons = [...document.querySelectorAll('[data-work-view]')];
  const cameraButtons = [resetButton, ...workButtons];
  const newsroomButton=workButtons.find(button=>button.dataset.workView==='newsroom');
  function markView(active) {
    for (const button of cameraButtons) button.setAttribute('aria-pressed', String(button === active));
  }
  let orbiting = false;
  function cancelJourney() {
    if (!journey) return;
    journey=null;
    showStation('');
  }
  controls.addEventListener('start', () => { cancelJourney(); orbiting = true; });
  controls.addEventListener('change', () => { if (orbiting) markView(null); });
  controls.addEventListener('end', () => { orbiting = false; });
  dialog.addEventListener('beforetoggle', event => { if (event.newState==='open') cancelJourney(); });
  const offset=new THREE.Vector3(),orbit=new THREE.Spherical();
  function syncOrbit() {
    if (street) {
      streetPolar=orbit.setFromVector3(offset.copy(camera.position).sub(controls.target)).phi;
      if (state.roof) controls.minPolarAngle=controls.maxPolarAngle=streetPolar;
    }
    controls.update();
  }
  function startVisit() {
    const joint=model.cable.joint.getWorldPosition(new THREE.Vector3());
    journey=createReceivingJourney(camera,controls,joint,model.anchors.transcription);
    travelTime=0;lastTick=0;
    markView(null);
    if (!still.matches) showStation('crossing');
    const stage=viewport.closest('.stage');
    if (viewport.getBoundingClientRect().top<0 || viewport.getBoundingClientRect().bottom>innerHeight) {
      stage.scrollIntoView({block:'start',behavior:'instant'});
    }
    canvas.focus({preventScroll:true});
    clearTimeout(timer);queue();
  }
  window.addEventListener('hashchange', () => {
    if (location.hash===receiverHash && visitReceiver) {
      if (dialog.open) dialog.close();
      visitReceiver();
    }
  });
  function setRoof(visible) {
    if(street){
      streetAngles(visible);
      if(!visible && state.roof){
        orbit.setFromVector3(offset.copy(camera.position).sub(controls.target));
        orbit.phi=Math.min(orbit.phi,THREE.MathUtils.degToRad(46));
        camera.position.copy(controls.target).add(offset.setFromSpherical(orbit));
      }
      controls.update();
    }
    model.roof.visible = state.roof = visible;
    roofButton.setAttribute('aria-pressed', String(!visible));
    roofButton.textContent = roofLabel();
    renderer.shadowMap.needsUpdate = true;
    queue();
  }
  function reset() {
    cancelJourney();
    showStation('');
    streetPolar=Math.acos(homeDirection.y);
    controls.target.copy(homeTarget);
    camera.position.copy(homeTarget).addScaledVector(homeDirection, homeDistance);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    setRoof(true);
    controls.update();
    markView(resetButton);
  }
  resetButton.addEventListener('click', reset);
  const workViews = {
    workshop: {eye:[.65,3.95,7.95],target:[-1.22,1.68,2.02]},
    newsroom: {eye:[8.48,4.45,1.82],target:[1.52,1.60,-.44]}
  };
  for (const button of workButtons) {
    button.addEventListener('click', () => {
      cancelJourney();
      const pose = workViews[button.dataset.workView];
      controls.target.fromArray(pose.target);
      camera.position.fromArray(pose.eye);
      camera.zoom=1;camera.updateProjectionMatrix();
      syncOrbit();queue();
      markView(button);
      showStation(button.dataset.workView);
    });
  }
  roofButton.addEventListener('click', () => {
    cancelJourney();
    setRoof(!state.roof);
    markView(null);
  });
  canvas.addEventListener('keydown', event => {
    const offset = camera.position.clone().sub(controls.target);
    switch (event.key) {
      case 'ArrowLeft': case 'ArrowRight':
        offset.applyAxisAngle(new THREE.Vector3(0,1,0), event.key === 'ArrowLeft' ? -.17 : .17); break;
      case 'ArrowUp': case 'ArrowDown':
        if(!street || state.roof)return;
        orbit.setFromVector3(offset);
        orbit.phi=THREE.MathUtils.clamp(orbit.phi+(event.key==='ArrowUp'?-.12:.12),controls.minPolarAngle,controls.maxPolarAngle);
        offset.setFromSpherical(orbit);break;
      case '+': case '=': offset.setLength(Math.max(controls.minDistance,offset.length()*.9)); break;
      case '-': offset.setLength(Math.min(controls.maxDistance,offset.length()*1.1)); break;
      case 'Home': event.preventDefault(); reset(); return;
      default: return;
    }
    event.preventDefault();
    cancelJourney();
    markView(null);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  });

  const picks = new Map();
  const picker = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', event => {
    picks.set(event.pointerId, { x:event.clientX, y:event.clientY, dragged:false });
    if (picks.size > 1) for (const entry of picks.values()) entry.dragged = true;
  });
  canvas.addEventListener('pointermove', event => {
    const entry = picks.get(event.pointerId);
    if (entry && Math.hypot(event.clientX-entry.x,event.clientY-entry.y)>5) entry.dragged = true;
  });
  canvas.addEventListener('pointercancel', event => picks.delete(event.pointerId));
  canvas.addEventListener('pointerup', event => {
    const entry = picks.get(event.pointerId);
    picks.delete(event.pointerId);
    if (!entry || entry.dragged || event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    picker.setFromCamera(new THREE.Vector2(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height), camera);
    const hit = picker.intersectObject(model.exhibit,true).find(({object}) => {
      if (!object.isMesh || object.userData.pickThrough) return false;
      for (let p=object; p; p=p.parent) if (!p.visible) return false;
      return !object.material?.transparent || object.material.opacity > .3;
    });
    if (hit) readSource(hit.object.userData.artifact || (hit.object.userData.stop === 'newspaper' ? 'newspaper' : ''));
  });
  Object.defineProperty(window, 'wiresView', { value: { camera, renderer, controls } });
  model.ready.then(() => {
    assetsReady = true;
    visitReceiver=startVisit;
    if (dialog.open) frame.contentDocument?.documentElement.classList.remove('reading-only');
    queue();
  }).catch(error => {
    console.error(error);
    showUnavailable('assets');
  });
  queue();
}

try { setup(); }
catch (error) {
  console.error(error);
  showUnavailable('renderer');
}
