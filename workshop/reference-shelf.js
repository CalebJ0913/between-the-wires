import * as THREE from '../vendor/three.module.js';
import {material, mats} from '../materials.js';

const cloth = color => material(color, {
  roughness: .96, bumpMap: mats.paper.bumpMap, bumpScale: .0009
});
const covers = [cloth(0x334a50), cloth(0x79806a), cloth(0x967454), cloth(0x646f76)];
const leaves = mats.paper.clone();
leaves.color.setHex(0xdfd1ae);
const thread = material(0x9c8560, {roughness: 1});
const bookmark = cloth(0x805846);

// The book's binding runs along its left edge. The same assembly can lie flat
// on the table or stand spine-out on the shelf.
function closedVolume(parent, box, width, height, thickness, cover) {
  const volume = new THREE.Group();
  parent.add(volume);
  const board = .009;
  box(volume, width - .016, thickness - 2 * board, height - .018,
    .002, 0, 0, leaves);
  for (const face of [-1, 1]) {
    box(volume, width, board, height, 0, face * (thickness - board) / 2, 0, cover);
  }
  box(volume, .018, thickness, height - .002, -(width - .018) / 2, 0, 0, cover);
  return volume;
}

export function placeClosedReferenceBook(stand, box) {
  const width = .48, height = .56, thickness = .078;
  const volume = closedVolume(stand, box, width, height, thickness, covers[0]);
  volume.name = 'Closed reference volume';
  volume.position.set(.055, 1.637 + thickness / 2, -.012);
  volume.rotation.y = -.09;
  const spine = -width / 2;
  for (const z of [-.205, -.067, .067, .205]) {
    box(volume, .039, .003, .004, spine + .019, thickness / 2 + .001, z, thread);
    box(volume, .004, thickness + .003, .004, spine - .001, 0, z, thread);
  }
  const tab = box(volume, .041, .004, .061, .075, -.005, height / 2 + .012, bookmark);
  tab.rotation.x = .13;
  return volume;
}

const spineOut = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0)
));

function rollDrawing(parent, box, era, shelfTop) {
  const roll = new THREE.Group();
  roll.name = 'Tied drawing roll';
  parent.add(roll);
  const length = .81, radius = .112, core = .045;
  roll.position.set(.035, shelfTop + radius, .029);
  roll.rotation.y = .15;
  const profile = [
    [core, -length / 2], [radius, -length / 2], [radius, length / 2],
    [core, length / 2], [core, -length / 2]
  ].map(([r,y]) => new THREE.Vector2(r,y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), leaves);
  body.rotation.z = Math.PI / 2;
  body.castShadow = body.receiveShadow = true;
  roll.add(body);

  // The hollow end and one spiral distinguish a drawing roll from a flat folio.
  const coil = [];
  for (let i = 0; i <= 52; i++) {
    const t = i / 52, angle = t * Math.PI * 4.5, r = core + (radius - core) * t;
    coil.push(new THREE.Vector3(-length / 2 - .0018, Math.cos(angle) * r, Math.sin(angle) * r));
  }
  const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 52, .0019, 4), thread);
  roll.add(edge);
  const tie = new THREE.TorusGeometry(radius + .001, .006, 6, 32);
  for (const x of [.018, .031]) {
    const loop = new THREE.Mesh(tie, thread);
    loop.position.x = x;
    loop.rotation.y = Math.PI / 2;
    roll.add(loop);
  }
  // A pair of low wooden stops catches the roll at the back and front.
  for (const side of [-1, 1]) {
    const stop = box(roll, .38, .027, .028, 0, -radius + .0135, side * .082, era.workshopWood);
    stop.castShadow = false;
  }
}

export function buildReferenceShelf(parent, box, era) {
  const shelf = new THREE.Group();
  shelf.name = 'Workshop reference shelf';
  shelf.position.set(-3.35, 2.85, -2.15);
  shelf.rotation.y = Math.PI / 2;
  parent.add(shelf);
  const width = 1.3, height = 1.65, board = .056;
  const bottom = -height / 2 + board / 2, middle = -.135, top = -bottom;
  box(shelf, width, height, .045, 0, 0, -.178, era.workshopEdge);
  for (const side of [-1, 1]) {
    box(shelf, board, height, .38, side * (width - board) / 2, 0, .01, era.workshopWood);
  }
  for (const y of [bottom, middle, top]) {
    box(shelf, width - 2 * board, board, .40, 0, y, .018, era.workshopWood);
  }

  // Leave the right end of the upper tier clear. The slight lean of the
  // last volume rests it against the upright one immediately to its left.
  const shelfTop = middle + board / 2;
  const volumes = [
    [-.52, .69, .122, .27, 0, 0], [-.393, .75, .128, .29, 3, 0],
    [-.27, .57, .110, .25, 2, 0], [-.131, .65, .158, .28, 1, 0],
    [.0415, .61, .095, .265, 3, .153]
  ];
  for (const [x,h,t,depth,cover,tilt] of volumes) {
    const volume = closedVolume(shelf, box, depth, h, t, covers[cover]);
    volume.quaternion.copy(spineOut);
    volume.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), tilt);
    volume.position.set(x, shelfTop + (h * Math.cos(tilt) + t * Math.sin(tilt)) / 2, .065);
    for (const z of [-h * .32, h * .32]) {
      box(volume, .004, t + .002, .009, -depth / 2 - .001, 0, z, thread);
    }
  }
  rollDrawing(shelf, box, era, bottom + board / 2);
  return shelf;
}
