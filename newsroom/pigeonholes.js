import * as THREE from '../vendor/three.module.js';
import {material, mats} from '../materials.js';
import {createCraft, curvedSolid, mergeCraft, roundedLoop} from '../workshop/craft.js';
import {tubeAlong} from '../geometry-quality-kit/procedural-mesh.js';

export function buildPigeonholes(parent, box, era) {
  const craft = createCraft();
  const rack = craft.group(parent, 'wall-copy-pigeonholes', [1.4, 3.05, -3.36]);
  const back = era.newsPaint.clone();
  back.color.set(0x79897c);
  back.clearcoat = 0.12;
  const paper = mats.paper.clone();
  paper.color.set(0xb8b0a0);
  const edge = paper.clone();
  edge.color.set(0x9e9484);
  const wrapper = material(0x9c967b, {roughness: 0.97});
  const twine = material(0x625341, {roughness: 1});

  box(rack, 2.86, 1.40, 0.046, 0, 0, -0.145, back);
  for (const side of [-1, 1]) {
    box(rack, 0.068, 1.385, 0.378, side * 1.416, -0.0325, 0.012, era.newsWood);
    box(rack, 0.044, 1.265, 0.337, side * 0.465, 0.0275, 0.030, era.newsPaint);
  }
  // The thick lower rail also backs the three existing enamel filing labels.
  box(rack, 2.835, 0.12, 0.40, 0, -0.665, 0.018, era.newsWood);
  box(rack, 2.835, 0.10, 0.036, 0, -0.67, 0.225, era.newsPaint);
  box(rack, 2.91, 0.075, 0.378, 0, 0.6975, 0.012, era.newsWood);

  const centers = [-0.935, 0, 0.935];
  const floor = -0.605;
  // Shelf heights follow the material being sorted in each bay. A deeper
  // compartment on the right takes bound files, the middle fits thin proofs.
  const levels = [[-0.22, 0.22], [-0.31, -0.035, 0.245], [-0.065, 0.305]];
  for (const [column, heights] of levels.entries()) {
    const width = column === 1 ? 0.886 : 0.897;
    for (const height of heights) {
      box(rack, width, 0.043, 0.345, centers[column], height - 0.0215, 0.047, era.newsWood);
    }
  }

  function packet(column, shelf, width, height, layers, offset, yaw, tied = false) {
    const depth = 0.31;
    const packet = craft.group(rack, 'manuscript-packet', [centers[column] + offset, shelf, 0.045]);
    packet.rotation.y = yaw;
    const step = height / layers;
    for (let i = 0; i < layers; i++) {
      const stagger = 0.012 * Math.sin(i * 2.4);
      box(packet, width - Math.abs(stagger), step, depth, stagger, (i + 0.5) * step,
        0.008 * Math.sin(i * 1.8), i % 2 ? edge : paper);
    }
    if (tied) {
      const wrapHeight = 0.009;
      box(packet, width + 0.014, wrapHeight, depth + 0.016, 0, height + wrapHeight / 2, 0, wrapper);
      const cordRadius = 0.008;
      const section = Array.from({length: 6}, (_, i) => {
        const a = i * Math.PI / 3;
        return [cordRadius * Math.cos(a), cordRadius * Math.sin(a)];
      });
      const totalHeight = height + wrapHeight;
      const loop = roundedLoop(depth + 0.032, totalHeight + 0.012, 0.013, 3)
        .map(([z, y]) => [width * 0.16, z, y + totalHeight / 2]);
      craft.part(packet, 'linen-file-tie', tubeAlong(loop, section, {closePath: true}), twine);
    }
  }

  function looseSheet(column, height, offset, yaw, exposed = false) {
    const sheet = curvedSolid(0.615, exposed ? 0.405 : 0.35, (u, v) => {
      const freeEdge = Math.max(0, (v - 0.78) / 0.22);
      const turnedCorner = Math.max(0, (u - 0.59) / 0.41);
      // The unsupported lip sags; only one dog-eared corner turns back up.
      return 0.006 + freeEdge * freeEdge * ((exposed ? 0.085 : 0.037) * turnedCorner - (exposed ? 0.053 : 0.014));
    }, {nx: 6, nz: 8, thickness: 0.005});
    const page = craft.part(rack, 'loose-working-sheet', sheet, paper,
      [centers[column] + offset, height, exposed ? 0.14 : 0.106]);
    page.rotation.y = yaw;
  }

  // Plain working papers are scenery. The original scanned sheets above
  // the cabinet keep their separate meshes and archival picking identity.
  looseSheet(0, floor, -0.045, -0.065);
  packet(0, levels[0][1], 0.64, 0.072, 3, -0.038, 0.03);
  packet(1, floor, 0.69, 0.135, 4, -0.035, 0.025);
  looseSheet(1, levels[1][1], 0.048, -0.045);
  packet(1, levels[1][2], 0.64, 0.05, 2, 0.057, -0.055);
  packet(2, floor, 0.71, 0.255, 5, 0.007, -0.025, true);
  packet(2, levels[2][0], 0.60, 0.122, 4, -0.07, 0.047);
  looseSheet(2, levels[2][0] + 0.122, -0.063, -0.11, true);
  return mergeCraft(rack);
}
