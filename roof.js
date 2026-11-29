import {HALF, STATIONS, footprint} from './layout.js';
import {createTileRoof} from './tile-roof.js?v=street-market-1';

const railHeight = 4.49;
const protectedAreas = Object.values(STATIONS).map(station => ({
  ...footprint(station),
  y: station === STATIONS.newspaper ? 1.98 : 1.68
}));

// The tops of the codebook, telegraph and upright paper reel sit above their tables.
protectedAreas.push(
  {x: -1.75, z: 2.08, w: 1.0, d: 0.70, y: 1.91},
  {x: 0.25, z: 2.17, w: 0.72, d: 0.55, y: 2.05},
  {x: 2.55, z: 0.83, w: 0.65, d: 0.72, y: 2.12}
);

// At a fixed beam elevation the sightlines to a horizontal tabletop form
// a smaller rectangle. Measure its clearance from the finite timber.
function opacityFor(rail, eye) {
  let clearance = Infinity;
  for (const area of protectedAreas) {
    for (const height of rail.heights) {
      if (eye.y <= height) continue;
      const t = (height - area.y) / (eye.y - area.y);
      const scale = 1 - t;
      const x = scale * area.x + t * eye.x;
      const z = scale * area.z + t * eye.z;
      const dx = Math.max(0, Math.abs(x - rail.x) - rail.halfWidth - scale * area.w / 2);
      const dz = Math.max(0, Math.abs(z - rail.z) - rail.halfDepth - scale * area.d / 2);
      clearance = Math.min(clearance, Math.hypot(dx, dz));
    }
  }
  const blend = Math.min(1, clearance / 0.44);
  return 0.055 + 0.945 * blend * blend * (3 - 2 * blend);
}

export function createRoofFrame(roof, box, mats) {
  const rails = [];
  for (const alongX of [true, false]) {
    for (const side of [-1, 1]) {
      // X rails lap over the ends of the Z rails without intersecting end faces.
      const length = alongX ? 2 * HALF + 0.19 : 2 * HALF - 0.19;
      const width = alongX ? length : 0.19;
      const depth = alongX ? 0.19 : length;
      const x = alongX ? 0 : side * HALF;
      const z = alongX ? side * HALF : 0;
      const [timber, lip, brass] = [mats.wood, mats.edge, mats.brass].map(m => m.clone());
      const materials = [timber, lip, brass];
      const members = [];
      for (const material of materials) material.transparent = true;
      const part = (w, h, d, ox, y, oz, material) => {
        const mesh = box(roof, w, h, d, x + ox, y, z + oz, material);
        mesh.userData.pickThrough = true;
        members.push(mesh);
      };
      part(width, 0.164, depth, 0, railHeight, 0, timber);
      part(width - 0.022, 0.036, depth - 0.022, 0, railHeight - 0.100, 0, lip);
      for (const end of [-1, 1]) {
        const along = end * (length / 2 - 0.125);
        const out = side * 0.097;
        part(alongX ? 0.205 : 0.013, 0.105, alongX ? 0.013 : 0.205,
          alongX ? along : out, railHeight, alongX ? out : along, brass);
      }
      rails.push({x, z, halfWidth: width / 2, halfDepth: depth / 2,
        heights: [railHeight - 0.118, railHeight, railHeight + 0.082],
        materials, members, solid: true});
    }
  }
  const updateTiles = createTileRoof(roof);
  let lastX, lastY, lastZ, lastCutaway;
  return function updateRoof(eye, cutaway) {
    if (eye.x === lastX && eye.y === lastY && eye.z === lastZ && cutaway === lastCutaway) return false;
    lastX = eye.x;
    lastY = eye.y;
    lastZ = eye.z;
    lastCutaway = cutaway;
    updateTiles(eye, cutaway);
    let shadowsChanged = false;
    for (const rail of rails) {
      const opacity = cutaway ? opacityFor(rail, eye) : 1;
      for (const material of rail.materials) {
        material.opacity = opacity;
        material.depthWrite = opacity > 0.98;
      }
      // Refresh the cached shadow map only as a timber enters/leaves the cut.
      const solid = opacity > (rail.solid ? 0.40 : 0.60);
      if (solid !== rail.solid) {
        for (const mesh of rail.members) mesh.castShadow = solid;
        rail.solid = solid;
        shadowsChanged = true;
      }
    }
    return shadowsChanged;
  };
}
