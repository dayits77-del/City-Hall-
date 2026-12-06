import * as THREE from 'three';
import { MaterialPalette } from './materials';
import { TileData } from '../sim/types';

export const TILE_SIZE = 2.0;

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const CONE = new THREE.ConeGeometry(0.6, 1, 5);

function part(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  sx: number,
  sy: number,
  sz: number,
  px: number,
  py: number,
  pz: number,
  ry = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(px, py, pz);
  if (ry !== 0) m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function buildTreeGroup(mats: MaterialPalette, variant: number): THREE.Group {
  const g = new THREE.Group();
  const count = 2 + (variant % 2);
  const offsets = [
    [-0.35, -0.3, 1.0],
    [0.38, 0.25, 0.85],
    [-0.15, 0.42, 0.72],
  ];
  for (let i = 0; i < count; i++) {
    const [ox, oz, sc] = offsets[i];
    g.add(part(CYL, mats.trunk, 0.14 * sc, 0.45 * sc, 0.14 * sc, ox, 0.22 * sc, oz));
    g.add(part(CONE, i % 2 === 0 ? mats.foliageDark : mats.foliageLight, 0.55 * sc, 0.8 * sc, 0.55 * sc, ox, 0.72 * sc, oz));
    g.add(part(CONE, mats.foliageLight, 0.4 * sc, 0.65 * sc, 0.4 * sc, ox, 1.1 * sc, oz));
  }
  return g;
}

export function buildHillPeak(mats: MaterialPalette, elevation: number, variant: number): THREE.Group {
  const g = new THREE.Group();
  const h = Math.max(1.2, elevation * 1.9);
  g.add(part(CONE, mats.hill, 2.3, h, 2.3, 0, h * 0.5, 0, (variant * Math.PI) / 4));
  if (h > 1.8) {
    g.add(part(CONE, mats.snowCap, 0.95, h * 0.38, 0.95, 0, h * 0.84, 0, (variant * Math.PI) / 4));
  }
  g.add(part(CONE, mats.foliageDark, 0.5, 0.7, 0.5, 0.55, 0.35, 0.55));
  return g;
}

export function buildResidential(mats: MaterialPalette, tier: number, variant: number): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.sidewalk, 1.82, 0.06, 1.82, 0, 0.03, 0));

  if (tier <= 1) {
    const rot = (variant % 4) * (Math.PI / 2);
    const house = new THREE.Group();
    house.rotation.y = rot;
    house.add(part(BOX, mats.resWall1, 1.05, 0.62, 0.9, -0.1, 0.36, 0));
    house.add(part(CONE, variant % 2 === 0 ? mats.roofRed : mats.roofSlate, 1.15, 0.55, 1.15, -0.1, 0.92, 0, Math.PI / 4));
    house.add(part(BOX, mats.indBrick, 0.16, 0.4, 0.16, 0.18, 0.95, -0.2));
    house.add(part(BOX, mats.litWindow, 0.28, 0.26, 0.06, -0.2, 0.36, 0.46));
    house.add(part(CYL, mats.trunk, 0.1, 0.26, 0.1, 0.6, 0.18, 0.45));
    house.add(part(CONE, mats.foliageLight, 0.4, 0.55, 0.4, 0.6, 0.52, 0.45));
    g.add(house);
  } else if (tier === 2) {
    g.add(part(BOX, mats.resWall2, 1.38, 1.55, 1.3, 0, 0.82, 0));
    g.add(part(BOX, mats.roofSlate, 1.44, 0.12, 1.36, 0, 1.62, 0));
    g.add(part(BOX, mats.litWindow, 1.12, 0.22, 1.34, 0, 0.65, 0));
    g.add(part(BOX, mats.litWindow, 1.12, 0.22, 1.34, 0, 1.15, 0));
    g.add(part(BOX, mats.concrete, 0.45, 0.28, 0.45, -0.25, 1.8, -0.2));
    g.add(part(CYL, mats.foliageLight, 0.28, 0.2, 0.28, 0.35, 1.76, 0.25));
  } else {
    g.add(part(BOX, mats.concrete, 1.55, 0.45, 1.55, 0, 0.28, 0));
    g.add(part(BOX, mats.resWall1, 1.24, 2.75, 1.24, 0, 1.85, 0));
    g.add(part(BOX, mats.litWindow, 1.28, 0.25, 1.28, 0, 1.05, 0));
    g.add(part(BOX, mats.litWindow, 1.28, 0.25, 1.28, 0, 1.75, 0));
    g.add(part(BOX, mats.litWindow, 1.28, 0.25, 1.28, 0, 2.45, 0));
    g.add(part(BOX, mats.resWall2, 0.85, 0.85, 0.85, -0.1, 3.62, -0.1));
    g.add(part(BOX, mats.foliageLight, 0.65, 0.16, 0.65, 0.22, 3.3, 0.22));
    g.add(part(CYL, mats.darkSteel, 0.06, 0.65, 0.06, -0.1, 4.35, -0.1));
  }
  return g;
}

export function buildCommercial(mats: MaterialPalette, tier: number, variant: number): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.sidewalk, 1.86, 0.06, 1.86, 0, 0.03, 0));

  if (tier <= 1) {
    g.add(part(BOX, mats.comWall, 1.25, 0.72, 1.15, 0, 0.42, 0));
    g.add(part(BOX, mats.litWindow, 1.0, 0.34, 1.2, 0, 0.34, 0));
    g.add(part(BOX, variant % 2 === 0 ? mats.comAccent : mats.indYellow, 1.32, 0.16, 1.24, 0, 0.82, 0));
    g.add(part(BOX, mats.comAccent, 0.6, 0.22, 0.14, 0, 0.98, 0.42));
  } else if (tier === 2) {
    g.add(part(BOX, mats.comWall, 1.48, 0.7, 1.48, 0, 0.4, 0));
    g.add(part(BOX, mats.litWindow, 1.3, 1.35, 1.3, 0, 1.4, 0));
    g.add(part(BOX, mats.darkSteel, 1.36, 0.12, 1.36, 0, 2.1, 0));
    g.add(part(BOX, mats.comAccent, 0.55, 0.28, 0.55, 0.25, 2.28, 0.25));
  } else {
    g.add(part(BOX, mats.darkSteel, 1.58, 0.5, 1.58, 0, 0.3, 0));
    g.add(part(BOX, mats.litWindow, 1.26, 3.35, 1.26, 0, 2.2, 0));
    g.add(part(BOX, mats.comWall, 1.32, 0.14, 1.32, 0, 1.3, 0));
    g.add(part(BOX, mats.comWall, 1.32, 0.14, 1.32, 0, 2.4, 0));
    g.add(part(BOX, mats.comWall, 1.32, 0.14, 1.32, 0, 3.5, 0));
    g.add(part(BOX, mats.glassCyan, 0.72, 0.9, 0.72, 0, 4.3, 0));
    g.add(part(CYL, mats.turbineWhite, 0.08, 0.8, 0.08, 0, 5.1, 0));
  }
  return g;
}

export function buildIndustry(mats: MaterialPalette, tier: number): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.concrete, 1.88, 0.08, 1.88, 0, 0.04, 0));

  if (tier <= 1) {
    g.add(part(BOX, mats.indBrick, 1.35, 0.68, 1.15, -0.08, 0.42, 0));
    g.add(part(BOX, mats.roofSlate, 1.4, 0.14, 1.2, -0.08, 0.8, 0));
    g.add(part(BOX, mats.indYellow, 0.45, 0.38, 0.3, 0.5, 0.27, 0.45));
    g.add(part(CYL, mats.darkSteel, 0.16, 0.65, 0.16, -0.45, 1.12, -0.3));
  } else if (tier === 2) {
    g.add(part(BOX, mats.concrete, 1.62, 0.85, 1.45, 0, 0.5, 0));
    g.add(part(BOX, mats.indYellow, 1.66, 0.14, 1.49, 0, 0.96, 0));
    g.add(part(BOX, mats.darkSteel, 0.32, 0.45, 0.1, -0.45, 0.32, 0.74));
    g.add(part(BOX, mats.darkSteel, 0.32, 0.45, 0.1, 0.0, 0.32, 0.74));
    g.add(part(BOX, mats.containerTeal, 0.42, 0.3, 0.65, 0.52, 0.22, 0.58));
  } else {
    g.add(part(BOX, mats.indBrick, 1.56, 1.05, 1.38, 0, 0.6, -0.1));
    g.add(part(BOX, mats.darkSteel, 1.6, 0.18, 1.42, 0, 1.18, -0.1));
    g.add(part(CYL, mats.darkSteel, 0.24, 1.45, 0.24, -0.48, 1.85, -0.4));
    g.add(part(CYL, mats.indYellow, 0.26, 0.22, 0.26, -0.48, 2.38, -0.4));
    g.add(part(CYL, mats.darkSteel, 0.24, 1.3, 0.24, 0.0, 1.78, -0.4));
    g.add(part(CYL, mats.concrete, 0.44, 0.95, 0.44, 0.52, 0.55, 0.45));
  }
  return g;
}

export function buildAgriculture(mats: MaterialPalette, variant: number): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.farmSoil, 1.88, 0.06, 1.88, 0, 0.03, 0));
  const cropMat = variant % 2 === 0 ? mats.cropGreen : mats.cropGold;
  // Crop furrows
  for (let i = -1; i <= 1; i++) {
    g.add(part(BOX, cropMat, 1.55, 0.12, 0.34, 0, 0.1, i * 0.52));
  }
  // Small farm shed / greenhouse on corner
  if (variant % 2 === 0) {
    g.add(part(BOX, mats.resWall1, 0.56, 0.36, 0.52, -0.52, 0.24, -0.52));
    g.add(part(CONE, mats.roofRed, 0.64, 0.28, 0.64, -0.52, 0.55, -0.52, Math.PI / 4));
  } else {
    g.add(part(BOX, mats.glassCyan, 0.65, 0.3, 0.48, 0.46, 0.2, -0.55));
  }
  return g;
}

export function buildRoadMesh(
  mats: MaterialPalette,
  t: TileData,
  neighbors: { n: boolean; s: boolean; e: boolean; w: boolean },
  overlayTraffic: boolean
): THREE.Group {
  const g = new THREE.Group();
  const isDirt = t.structure === 'dirt_road';
  const isAve = t.structure === 'avenue';
  const isHwy = t.structure === 'highway';
  const isBridge = t.terrain === 'water';

  const width = isHwy ? 1.74 : isAve ? 1.54 : isDirt ? 0.98 : 1.18;

  let surfaceMat = isHwy
    ? mats.highwayAsphalt
    : isAve
    ? mats.avenueAsphalt
    : isDirt
    ? mats.dirtRoad
    : mats.asphalt;

  if (overlayTraffic && t.roadLoad > 0) {
    if (t.congestion >= 1.0) surfaceMat = mats.trafficRed;
    else if (t.congestion >= 0.65) surfaceMat = mats.trafficAmber;
    else surfaceMat = mats.trafficGreen;
  }

  // Bridge deck & support piers over water
  if (isBridge) {
    g.add(part(BOX, mats.concrete, 1.98, 0.24, 1.98, 0, 0.0, 0));
    g.add(part(CYL, mats.concrete, 0.32, 0.6, 0.32, -0.65, -0.35, -0.65));
    g.add(part(CYL, mats.concrete, 0.32, 0.6, 0.32, 0.65, -0.35, 0.65));
  } else if (!isDirt) {
    g.add(part(BOX, mats.sidewalk, 1.96, 0.05, 1.96, 0, 0.025, 0));
  }

  const yRoad = isBridge ? 0.14 : 0.05;
  g.add(part(BOX, surfaceMat, width, 0.06, width, 0, yRoad, 0));

  const lineMat = isHwy || isAve ? mats.medianAmber : mats.laneWhite;
  const armLen = (TILE_SIZE - width) * 0.5 + 0.04;
  if (neighbors.n) {
    g.add(part(BOX, surfaceMat, width, 0.06, armLen, 0, yRoad, -(width * 0.5 + armLen * 0.5 - 0.02)));
    if (!isDirt) g.add(part(BOX, lineMat, 0.08, 0.015, armLen * 0.7, 0, yRoad + 0.035, -(width * 0.5 + armLen * 0.4)));
  }
  if (neighbors.s) {
    g.add(part(BOX, surfaceMat, width, 0.06, armLen, 0, yRoad, width * 0.5 + armLen * 0.5 - 0.02));
    if (!isDirt) g.add(part(BOX, lineMat, 0.08, 0.015, armLen * 0.7, 0, yRoad + 0.035, width * 0.5 + armLen * 0.4));
  }
  if (neighbors.e) {
    g.add(part(BOX, surfaceMat, armLen, 0.06, width, width * 0.5 + armLen * 0.5 - 0.02, yRoad, 0));
    if (!isDirt) g.add(part(BOX, lineMat, armLen * 0.7, 0.015, 0.08, width * 0.5 + armLen * 0.4, yRoad + 0.035, 0));
  }
  if (neighbors.w) {
    g.add(part(BOX, surfaceMat, armLen, 0.06, width, -(width * 0.5 + armLen * 0.5 - 0.02), yRoad, 0));
    if (!isDirt) g.add(part(BOX, lineMat, armLen * 0.7, 0.015, 0.08, -(width * 0.5 + armLen * 0.4), yRoad + 0.035, 0));
  }

  if (isAve || isHwy) {
    g.add(part(CYL, mats.darkSteel, 0.06, 0.62, 0.06, -0.86, yRoad + 0.3, -0.86));
    g.add(part(BOX, mats.litWindow, 0.14, 0.06, 0.14, -0.8, yRoad + 0.6, -0.86));
  }
  if (isHwy) {
    g.add(part(CYL, mats.darkSteel, 0.06, 0.62, 0.06, 0.86, yRoad + 0.3, 0.86));
    g.add(part(BOX, mats.litWindow, 0.14, 0.06, 0.14, 0.8, yRoad + 0.6, 0.86));
  }

  return g;
}

export function buildRailTrack(
  mats: MaterialPalette,
  neighbors: { n: boolean; s: boolean; e: boolean; w: boolean },
  isCrossing: boolean,
  isBridge = false
): THREE.Group {
  const g = new THREE.Group();
  const yBase = isBridge ? 0.16 : isCrossing ? 0.085 : 0.04;
  const horiz = neighbors.e || neighbors.w || (!neighbors.n && !neighbors.s);
  const vert = neighbors.n || neighbors.s;

  if (isBridge) {
    g.add(part(BOX, mats.concrete, 1.35, 0.24, 1.35, 0, 0.0, 0));
    g.add(part(CYL, mats.concrete, 0.28, 0.6, 0.28, 0, -0.35, 0));
  }

  if (horiz) {
    if (!isCrossing && !isBridge) g.add(part(BOX, mats.railBallast, 2.0, 0.04, 0.9, 0, 0.02, 0));
    for (let i = -3; i <= 3; i++) {
      g.add(part(BOX, mats.railSleeper, 0.12, 0.03, 0.72, i * 0.28, yBase, 0));
    }
    g.add(part(BOX, mats.railSteel, 2.0, 0.04, 0.07, 0, yBase + 0.03, -0.22));
    g.add(part(BOX, mats.railSteel, 2.0, 0.04, 0.07, 0, yBase + 0.03, 0.22));
  }
  if (vert) {
    if (!isCrossing && !isBridge) g.add(part(BOX, mats.railBallast, 0.9, 0.04, 2.0, 0, 0.02, 0));
    for (let i = -3; i <= 3; i++) {
      g.add(part(BOX, mats.railSleeper, 0.72, 0.03, 0.12, 0, yBase, i * 0.28));
    }
    g.add(part(BOX, mats.railSteel, 0.07, 0.04, 2.0, -0.22, yBase + 0.03, 0));
    g.add(part(BOX, mats.railSteel, 0.07, 0.04, 2.0, 0.22, yBase + 0.03, 0));
  }

  if (isCrossing) {
    g.add(part(CYL, mats.darkSteel, 0.06, 0.55, 0.06, -0.78, 0.3, -0.78));
    g.add(part(BOX, mats.containerRed, 0.32, 0.08, 0.08, -0.62, 0.52, -0.78));
  }
  return g;
}

export function buildTrainStation(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cx = TILE_SIZE * 0.5;
  g.add(part(BOX, mats.concrete, 3.85, 0.14, 1.85, cx, 0.07, 0));
  g.add(part(BOX, mats.railSteel, 3.9, 0.05, 0.07, cx, 0.16, -0.2));
  g.add(part(BOX, mats.railSteel, 3.9, 0.05, 0.07, cx, 0.16, 0.2));
  g.add(part(BOX, mats.indBrick, 1.8, 0.75, 0.65, cx - 0.4, 0.5, -0.58));
  g.add(part(BOX, mats.roofSlate, 1.9, 0.14, 0.72, cx - 0.4, 0.94, -0.58));
  g.add(part(BOX, mats.indBrick, 0.45, 1.45, 0.45, cx + 0.9, 0.85, -0.58));
  g.add(part(CONE, mats.roofSlate, 0.56, 0.45, 0.56, cx + 0.9, 1.8, -0.58, Math.PI / 4));
  g.add(part(BOX, mats.glassBlue, 3.2, 0.12, 1.05, cx, 0.95, 0.15));
  g.add(part(CYL, mats.darkSteel, 0.08, 0.85, 0.08, cx - 1.3, 0.52, 0.55));
  g.add(part(CYL, mats.darkSteel, 0.08, 0.85, 0.08, cx + 1.3, 0.52, 0.55));
  return g;
}

export function buildMetroStation(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.sidewalk, 1.8, 0.08, 1.8, 0, 0.04, 0));
  g.add(part(BOX, mats.darkSteel, 1.35, 0.48, 1.05, 0, 0.3, 0));
  g.add(part(BOX, mats.glassCyan, 1.42, 0.14, 1.15, 0, 0.62, 0));
  g.add(part(CYL, mats.darkSteel, 0.08, 0.95, 0.08, 0.66, 0.5, 0.66));
  g.add(part(BOX, mats.metroNode, 0.32, 0.32, 0.14, 0.66, 1.05, 0.66));
  return g;
}

export function buildPark(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.grassAlt, 1.85, 0.05, 1.85, 0, 0.025, 0));
  g.add(part(BOX, mats.sidewalk, 1.6, 0.06, 0.35, 0, 0.04, 0));
  g.add(part(BOX, mats.sidewalk, 0.35, 0.06, 1.6, 0, 0.04, 0));
  g.add(part(CYL, mats.concrete, 0.72, 0.16, 0.72, 0, 0.12, 0));
  g.add(part(CYL, mats.water, 0.54, 0.08, 0.54, 0, 0.2, 0));
  g.add(part(CYL, mats.concrete, 0.14, 0.35, 0.14, 0, 0.32, 0));
  g.add(part(CYL, mats.trunk, 0.09, 0.28, 0.09, -0.58, 0.16, -0.58));
  g.add(part(CONE, mats.foliageLight, 0.42, 0.6, 0.42, -0.58, 0.52, -0.58));
  g.add(part(CYL, mats.trunk, 0.09, 0.28, 0.09, 0.58, 0.16, 0.58));
  g.add(part(CONE, mats.foliageDark, 0.42, 0.6, 0.42, 0.58, 0.52, 0.58));
  return g;
}

export function buildStadium(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cx = TILE_SIZE * 0.5;
  const cz = TILE_SIZE * 0.5;
  g.add(part(BOX, mats.concrete, 3.85, 0.14, 3.85, cx, 0.07, cz));
  g.add(part(BOX, mats.stadiumTurf, 2.5, 0.1, 1.75, cx, 0.14, cz));
  // Tiered stands on 4 sides
  g.add(part(BOX, mats.comWall, 3.3, 0.72, 0.55, cx, 0.45, cz - 1.35));
  g.add(part(BOX, mats.comWall, 3.3, 0.72, 0.55, cx, 0.45, cz + 1.35));
  g.add(part(BOX, mats.comWall, 0.55, 0.72, 2.2, cx - 1.4, 0.45, cz));
  g.add(part(BOX, mats.comWall, 0.55, 0.72, 2.2, cx + 1.4, 0.45, cz));
  // 4 Floodlight towers
  for (const [lx, lz] of [[cx - 1.55, cz - 1.55], [cx + 1.55, cz - 1.55], [cx - 1.55, cz + 1.55], [cx + 1.55, cz + 1.55]]) {
    g.add(part(CYL, mats.darkSteel, 0.09, 1.35, 0.09, lx, 0.8, lz));
    g.add(part(BOX, mats.litWindow, 0.3, 0.16, 0.16, lx, 1.52, lz));
  }
  return g;
}

export function buildPowerPlant(mats: MaterialPalette): { group: THREE.Group; rotors: THREE.Object3D[] } {
  const g = new THREE.Group();
  const cx = TILE_SIZE * 0.5;
  const cz = TILE_SIZE * 0.5;
  const rotors: THREE.Object3D[] = [];

  g.add(part(BOX, mats.concrete, 3.85, 0.12, 3.85, cx, 0.06, cz));
  for (let row = 0; row < 2; row++) {
    const panel = part(BOX, mats.solarBlue, 1.5, 0.08, 0.85, cx - 0.85, 0.32, cz - 0.8 + row * 1.4);
    panel.rotation.x = 0.35;
    g.add(panel);
  }
  g.add(part(BOX, mats.darkSteel, 0.85, 0.65, 0.75, cx - 0.9, 0.44, cz + 1.1));
  g.add(part(BOX, mats.indYellow, 0.45, 0.22, 0.45, cx - 0.9, 0.84, cz + 1.1));

  for (const [tx, tz] of [[cx + 1.0, cz - 0.85], [cx + 1.0, cz + 0.9]]) {
    g.add(part(CYL, mats.turbineWhite, 0.16, 2.2, 0.16, tx, 1.18, tz));
    const hub = new THREE.Group();
    hub.position.set(tx, 2.28, tz + 0.1);
    for (let b = 0; b < 3; b++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (b * Math.PI * 2) / 3;
      bladeWrap.add(part(BOX, mats.turbineWhite, 0.1, 0.85, 0.04, 0, 0.45, 0));
      hub.add(bladeWrap);
    }
    rotors.push(hub);
    g.add(hub);
  }
  return { group: g, rotors };
}

export function buildWaterTower(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.concrete, 1.6, 0.08, 1.6, 0, 0.04, 0));
  for (const [lx, lz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) {
    g.add(part(CYL, mats.darkSteel, 0.08, 1.15, 0.08, lx, 0.62, lz));
  }
  g.add(part(CYL, mats.glassBlue, 0.95, 0.72, 0.95, 0, 1.5, 0));
  g.add(part(CONE, mats.turbineWhite, 1.02, 0.36, 1.02, 0, 2.04, 0));
  return g;
}

export function buildWaterPlant(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cx = TILE_SIZE * 0.5;
  g.add(part(BOX, mats.concrete, 3.8, 0.12, 1.8, cx, 0.06, 0));
  g.add(part(CYL, mats.concrete, 1.15, 0.3, 1.15, cx - 0.95, 0.25, 0));
  g.add(part(CYL, mats.water, 0.95, 0.32, 0.95, cx - 0.95, 0.27, 0));
  g.add(part(CYL, mats.concrete, 1.15, 0.3, 1.15, cx + 0.35, 0.25, 0));
  g.add(part(CYL, mats.water, 0.95, 0.32, 0.95, cx + 0.35, 0.27, 0));
  g.add(part(BOX, mats.comWall, 0.85, 0.65, 1.2, cx + 1.35, 0.44, 0));
  g.add(part(BOX, mats.glassBlue, 0.88, 0.14, 1.24, cx + 1.35, 0.82, 0));
  return g;
}

export function buildPoliceStation(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.sidewalk, 1.84, 0.06, 1.84, 0, 0.03, 0));
  g.add(part(BOX, mats.comWall, 1.4, 0.85, 1.2, 0, 0.48, 0));
  g.add(part(BOX, mats.policeBlue, 1.46, 0.18, 1.26, 0, 0.96, 0));
  g.add(part(BOX, mats.glassBlue, 0.95, 0.28, 1.24, 0, 0.48, 0));
  g.add(part(CYL, mats.glassCyan, 0.22, 0.22, 0.22, 0, 1.16, 0));
  return g;
}

export function buildFireStation(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.sidewalk, 1.84, 0.06, 1.84, 0, 0.03, 0));
  g.add(part(BOX, mats.fireRed, 1.38, 0.78, 1.25, -0.1, 0.45, 0));
  g.add(part(BOX, mats.turbineWhite, 1.44, 0.12, 1.3, -0.1, 0.88, 0));
  g.add(part(BOX, mats.darkSteel, 0.38, 0.42, 0.1, -0.35, 0.28, 0.64));
  g.add(part(BOX, mats.darkSteel, 0.38, 0.42, 0.1, 0.15, 0.28, 0.64));
  // Hose tower
  g.add(part(BOX, mats.fireRed, 0.42, 1.45, 0.42, 0.5, 0.78, -0.35));
  return g;
}

export function buildHospital(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cx = TILE_SIZE * 0.5;
  g.add(part(BOX, mats.sidewalk, 3.85, 0.08, 1.85, cx, 0.04, 0));
  g.add(part(BOX, mats.turbineWhite, 2.8, 1.35, 1.35, cx - 0.35, 0.72, 0));
  g.add(part(BOX, mats.litWindow, 2.84, 0.22, 1.38, cx - 0.35, 0.55, 0));
  g.add(part(BOX, mats.litWindow, 2.84, 0.22, 1.38, cx - 0.35, 1.05, 0));
  // Red medical cross emblem on roof & entrance
  g.add(part(BOX, mats.fireRed, 0.55, 0.1, 0.18, cx - 0.35, 1.45, 0));
  g.add(part(BOX, mats.fireRed, 0.18, 0.1, 0.55, cx - 0.35, 1.45, 0));
  // Ambulance canopy
  g.add(part(BOX, mats.comWall, 0.85, 0.52, 1.1, cx + 1.3, 0.32, 0));
  return g;
}

export function buildSchool(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cx = TILE_SIZE * 0.5;
  g.add(part(BOX, mats.grassAlt, 3.85, 0.08, 1.85, cx, 0.04, 0));
  g.add(part(BOX, mats.indBrick, 2.75, 0.92, 1.15, cx, 0.52, -0.15));
  g.add(part(BOX, mats.schoolPurple, 2.85, 0.16, 1.24, cx, 1.04, -0.15));
  g.add(part(BOX, mats.litWindow, 2.3, 0.3, 1.18, cx, 0.54, -0.15));
  g.add(part(CYL, mats.turbineWhite, 0.38, 0.55, 0.38, cx, 1.34, -0.15));
  g.add(part(CONE, mats.schoolPurple, 0.45, 0.35, 0.45, cx, 1.78, -0.15));
  return g;
}

export function buildRecycling(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.add(part(BOX, mats.concrete, 1.84, 0.08, 1.84, 0, 0.04, 0));
  g.add(part(BOX, mats.containerTeal, 1.25, 0.72, 1.05, 0, 0.42, -0.15));
  g.add(part(BOX, mats.solarBlue, 1.1, 0.08, 0.75, 0, 0.84, -0.15));
  g.add(part(BOX, mats.foliageLight, 0.36, 0.32, 0.36, -0.45, 0.22, 0.55));
  g.add(part(BOX, mats.glassBlue, 0.36, 0.32, 0.36, 0.05, 0.22, 0.55));
  g.add(part(BOX, mats.indYellow, 0.36, 0.32, 0.36, 0.55, 0.22, 0.55));
  return g;
}

export function buildPort(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cx = TILE_SIZE;
  const cz = TILE_SIZE * 0.5;
  g.add(part(BOX, mats.concrete, 5.85, 0.38, 3.85, cx, 0.14, cz));
  g.add(part(BOX, mats.comWall, 2.1, 0.9, 1.3, cx - 1.5, 0.75, cz - 0.95));
  g.add(part(BOX, mats.comAccent, 2.16, 0.14, 1.36, cx - 1.5, 1.25, cz - 0.95));

  const stacks: Array<[number, number, number, THREE.Material]> = [
    [cx + 0.6, 0.48, cz - 1.1, mats.containerRed],
    [cx + 0.6, 0.78, cz - 1.1, mats.containerTeal],
    [cx + 1.5, 0.48, cz - 1.1, mats.containerAmber],
    [cx + 1.5, 0.78, cz - 1.1, mats.containerRed],
    [cx + 2.3, 0.48, cz - 1.1, mats.containerTeal],
  ];
  for (const [x, y, z, m] of stacks) {
    g.add(part(BOX, m, 0.72, 0.28, 0.42, x, y, z));
  }

  for (const gx of [cx - 0.2, cx + 1.7]) {
    g.add(part(BOX, mats.portCrane, 0.14, 1.75, 0.14, gx - 0.4, 1.15, cz + 0.6));
    g.add(part(BOX, mats.portCrane, 0.14, 1.75, 0.14, gx + 0.4, 1.15, cz + 0.6));
    g.add(part(BOX, mats.portCrane, 0.95, 0.16, 2.1, gx, 2.02, cz + 0.9));
    g.add(part(BOX, mats.darkSteel, 0.35, 0.22, 0.35, gx, 1.65, cz + 1.45));
  }
  return g;
}

export function buildAirport(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cx = TILE_SIZE * 1.5;
  const cz = TILE_SIZE * 0.5;
  g.add(part(BOX, mats.concrete, 7.88, 0.12, 3.88, cx, 0.06, cz));
  g.add(part(BOX, mats.avenueAsphalt, 7.6, 0.06, 1.55, cx, 0.13, cz + 0.82));
  for (let i = -5; i <= 5; i++) {
    g.add(part(BOX, mats.laneWhite, 0.42, 0.02, 0.1, cx + i * 0.65, 0.17, cz + 0.82));
  }
  g.add(part(BOX, mats.comWall, 2.8, 0.78, 1.15, cx - 1.6, 0.5, cz - 0.9));
  g.add(part(BOX, mats.litWindow, 2.6, 0.42, 1.2, cx - 1.6, 0.5, cz - 0.9));
  g.add(part(BOX, mats.darkSteel, 2.95, 0.12, 1.25, cx - 1.6, 0.94, cz - 0.9));
  g.add(part(CYL, mats.concrete, 0.38, 1.85, 0.38, cx + 0.55, 1.0, cz - 0.95));
  g.add(part(CYL, mats.glassCyan, 0.68, 0.38, 0.68, cx + 0.55, 2.02, cz - 0.95));
  g.add(part(CONE, mats.darkSteel, 0.74, 0.25, 0.74, cx + 0.55, 2.32, cz - 0.95));
  g.add(part(BOX, mats.indYellow, 1.7, 0.75, 1.2, cx + 2.35, 0.48, cz - 0.9));
  g.add(part(CYL, mats.darkSteel, 0.6, 1.7, 0.6, cx + 2.35, 0.86, cz - 0.9, Math.PI / 2));
  return g;
}

export function buildMetroTunnelSegment(
  mats: MaterialPalette,
  neighbors: { n: boolean; s: boolean; e: boolean; w: boolean },
  isStation: boolean
): THREE.Group {
  const g = new THREE.Group();
  const y = -0.55;
  g.add(part(BOX, isStation ? mats.metroNode : mats.metroTube, isStation ? 0.8 : 0.45, isStation ? 0.45 : 0.32, isStation ? 0.8 : 0.45, 0, y, 0));
  if (neighbors.n) g.add(part(BOX, mats.metroTube, 0.34, 0.26, 1.0, 0, y, -0.55));
  if (neighbors.s) g.add(part(BOX, mats.metroTube, 0.34, 0.26, 1.0, 0, y, 0.55));
  if (neighbors.e) g.add(part(BOX, mats.metroTube, 1.0, 0.26, 0.34, 0.55, y, 0));
  if (neighbors.w) g.add(part(BOX, mats.metroTube, 1.0, 0.26, 0.34, -0.55, y, 0));
  if (isStation) {
    g.add(part(CYL, mats.glassCyan, 0.26, 0.75, 0.26, 0, -0.18, 0));
  }
  return g;
}

export function buildWaterPipeSegment(
  mats: MaterialPalette,
  neighbors: { n: boolean; s: boolean; e: boolean; w: boolean }
): THREE.Group {
  const g = new THREE.Group();
  const y = -0.28;
  g.add(part(CYL, mats.waterPipe, 0.28, 0.28, 0.28, 0, y, 0));
  if (neighbors.n) g.add(part(BOX, mats.waterPipe, 0.22, 0.18, 1.0, 0, y, -0.55));
  if (neighbors.s) g.add(part(BOX, mats.waterPipe, 0.22, 0.18, 1.0, 0, y, 0.55));
  if (neighbors.e) g.add(part(BOX, mats.waterPipe, 1.0, 0.18, 0.22, 0.55, y, 0));
  if (neighbors.w) g.add(part(BOX, mats.waterPipe, 1.0, 0.18, 0.22, -0.55, y, 0));
  return g;
}

export function buildFireBeacon(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.add(part(CONE, mats.fireGlow, 0.65, 1.1, 0.65, 0, 1.3, 0));
  g.add(part(CONE, mats.indYellow, 0.42, 0.75, 0.42, 0.15, 1.15, 0.15));
  return g;
}

export function buildVehicle(
  mats: MaterialPalette,
  kind: 'car' | 'truck' | 'bus' | 'police' | 'fire' | 'ambulance' | 'train' | 'metro' | 'ship' | 'plane'
): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'car') {
    g.add(part(BOX, mats.comAccent, 0.24, 0.14, 0.44, 0, 0.1, 0));
    g.add(part(BOX, mats.glassBlue, 0.2, 0.1, 0.24, 0, 0.2, -0.02));
  } else if (kind === 'bus') {
    g.add(part(BOX, mats.indYellow, 0.28, 0.22, 0.68, 0, 0.15, 0));
    g.add(part(BOX, mats.glassBlue, 0.29, 0.1, 0.52, 0, 0.2, 0));
  } else if (kind === 'truck') {
    g.add(part(BOX, mats.containerRed, 0.28, 0.24, 0.52, 0, 0.16, -0.08));
    g.add(part(BOX, mats.turbineWhite, 0.26, 0.2, 0.2, 0, 0.14, 0.28));
  } else if (kind === 'police') {
    g.add(part(BOX, mats.highwayAsphalt, 0.25, 0.14, 0.46, 0, 0.1, 0));
    g.add(part(BOX, mats.turbineWhite, 0.25, 0.1, 0.22, 0, 0.18, 0));
    g.add(part(BOX, mats.glassCyan, 0.2, 0.06, 0.08, 0, 0.26, 0));
  } else if (kind === 'fire') {
    g.add(part(BOX, mats.fireRed, 0.3, 0.26, 0.66, 0, 0.16, 0));
    g.add(part(BOX, mats.turbineWhite, 0.18, 0.08, 0.46, 0, 0.31, -0.04));
  } else if (kind === 'ambulance') {
    g.add(part(BOX, mats.turbineWhite, 0.27, 0.22, 0.54, 0, 0.15, 0));
    g.add(part(BOX, mats.fireRed, 0.28, 0.07, 0.42, 0, 0.15, 0));
  } else if (kind === 'train') {
    g.add(part(BOX, mats.turbineWhite, 0.36, 0.28, 1.35, 0, 0.22, 0));
    g.add(part(BOX, mats.comAccent, 0.38, 0.08, 1.36, 0, 0.22, 0));
    g.add(part(BOX, mats.glassBlue, 0.3, 0.14, 0.22, 0, 0.28, 0.58));
  } else if (kind === 'metro') {
    g.add(part(BOX, mats.metroNode, 0.3, 0.22, 1.15, 0, 0, 0));
    g.add(part(BOX, mats.turbineWhite, 0.32, 0.08, 1.16, 0, 0.06, 0));
  } else if (kind === 'ship') {
    g.add(part(BOX, mats.darkSteel, 0.85, 0.32, 2.2, 0, 0.16, 0));
    g.add(part(BOX, mats.containerRed, 0.55, 0.26, 0.5, 0, 0.44, 0.35));
    g.add(part(BOX, mats.containerTeal, 0.55, 0.26, 0.5, 0, 0.44, -0.25));
    g.add(part(BOX, mats.turbineWhite, 0.6, 0.48, 0.45, 0, 0.52, -0.78));
  } else {
    g.add(part(CYL, mats.turbineWhite, 0.24, 1.5, 0.24, 0, 0, 0));
    const fuse = g.children[0] as THREE.Mesh;
    fuse.rotation.x = Math.PI / 2;
    g.add(part(BOX, mats.turbineWhite, 1.65, 0.05, 0.42, 0, 0, -0.05));
    g.add(part(BOX, mats.comAccent, 0.55, 0.05, 0.24, 0, 0.02, -0.62));
    g.add(part(BOX, mats.comAccent, 0.05, 0.38, 0.26, 0, 0.2, -0.62));
  }
  return g;
}
