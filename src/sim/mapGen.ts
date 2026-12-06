import { TerrainType, TileData } from './types';

export const GRID_SIZE = 36;

function hash2D(x: number, z: number, seed: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function createEmptyTile(
  x: number,
  z: number,
  terrain: TerrainType,
  elevation: number,
  variant: number
): TileData {
  return {
    x,
    z,
    terrain,
    elevation,
    structure: 'none',
    tier: 0,
    variant,
    isAnchor: false,
    anchorX: x,
    anchorZ: z,
    hasMetro: false,
    hasWaterPipe: false,
    hasRail: false,
    onFire: false,
    roadLoad: 0,
    roadCapacity: 0,
    congestion: 0,
    landValue: terrain === 'sand' ? 65 : terrain === 'forest' ? 58 : 45,
    powered: false,
    watered: false,
    roadAccess: false,
    metroAccess: false,
    railAccess: false,
    safetyScore: 30,
    healthScore: 35,
    educationScore: 30,
    pollution: 0,
    freightSupplied: 0,
    population: 0,
    jobs: 0,
  };
}

export function generateTerrain(seed = 42, withStarterDistrict = true): TileData[][] {
  const grid: TileData[][] = [];

  for (let z = 0; z < GRID_SIZE; z++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const n1 = smoothNoise(x * 0.14, z * 0.14, seed);
      const n2 = smoothNoise(x * 0.32, z * 0.32, seed + 17) * 0.4;
      const noiseVal = n1 * 0.72 + n2;

      const coastCurveZ = 27.5 + Math.sin(x * 0.22 + seed) * 2.2 + (n1 - 0.5) * 2.5;
      const coastCurveX = 30.0 + Math.cos(z * 0.2 + seed) * 1.8 + (n1 - 0.5) * 2.0;
      const peakDist = Math.hypot(x - 2.5, z - 2.5);

      let terrain: TerrainType = 'grass';
      let elevation = 0;

      if (z > coastCurveZ || x > coastCurveX) {
        terrain = 'water';
        elevation = -0.35;
      } else if (z > coastCurveZ - 1.35 || x > coastCurveX - 1.35) {
        terrain = 'sand';
        elevation = 0.04;
      } else if (peakDist < 5.2 - n1 * 1.2) {
        terrain = 'hill';
        elevation = Math.max(0.55, (5.4 - peakDist) * 0.42 + n2 * 0.4);
      } else if (noiseVal > 0.63 && !(x >= 10 && x <= 25 && z >= 10 && z <= 24)) {
        terrain = 'forest';
        elevation = 0.08;
      } else {
        terrain = 'grass';
        elevation = 0.08;
      }

      const variant = Math.floor(hash2D(x, z, seed + 99) * 4);
      row.push(createEmptyTile(x, z, terrain, elevation, variant));
    }
    grid.push(row);
  }

  if (withStarterDistrict) {
    seedStarterCity(grid);
  }

  return grid;
}

function seedStarterCity(grid: TileData[][]) {
  const safeBuild = (x: number, z: number, fn: (t: TileData) => void) => {
    if (z < 0 || z >= GRID_SIZE || x < 0 || x >= GRID_SIZE) return;
    const t = grid[z][x];
    if (t.terrain === 'water' || t.terrain === 'hill') {
      t.terrain = 'grass';
      t.elevation = 0.08;
    }
    fn(t);
  };

  for (let x = 12; x <= 23; x++) {
    safeBuild(x, 16, (t) => { t.structure = 'road'; });
    safeBuild(x, 20, (t) => { t.structure = 'road'; });
  }
  for (let z = 12; z <= 23; z++) {
    safeBuild(15, z, (t) => { t.structure = 'road'; });
    safeBuild(20, z, (t) => { t.structure = 'road'; });
  }

  // Rural dirt road spur with starter agriculture
  for (let x = 9; x <= 11; x++) {
    safeBuild(x, 16, (t) => { t.structure = 'dirt_road'; });
  }
  for (const [fx, fz] of [[9, 15], [10, 15], [9, 17], [10, 17]]) {
    safeBuild(fx, fz, (t) => {
      t.structure = 'agriculture';
      t.tier = 1;
      t.isAnchor = true;
      t.anchorX = fx;
      t.anchorZ = fz;
    });
  }

  // Starter Residential Neighborhood
  const homes: Array<[number, number, 1 | 2]> = [
    [13, 14, 1], [14, 14, 1], [13, 15, 2], [14, 15, 1],
    [13, 17, 1], [14, 17, 2], [13, 18, 1], [14, 18, 1],
    [16, 14, 1], [17, 14, 1], [16, 15, 2], [17, 15, 1],
  ];
  for (const [x, z, tier] of homes) {
    safeBuild(x, z, (t) => {
      t.structure = 'residential';
      t.tier = tier;
      t.isAnchor = true;
      t.anchorX = x;
      t.anchorZ = z;
    });
  }

  safeBuild(18, 15, (t) => {
    t.structure = 'park';
    t.tier = 1;
    t.isAnchor = true;
    t.anchorX = 18;
    t.anchorZ = 15;
  });

  // Starter Water Tower
  safeBuild(19, 15, (t) => {
    t.structure = 'water_tower';
    t.tier = 1;
    t.isAnchor = true;
    t.anchorX = 19;
    t.anchorZ = 15;
    t.hasWaterPipe = true;
  });

  // Starter Commercial Spine
  const shops: Array<[number, number, 1 | 2]> = [
    [16, 17, 2], [17, 17, 1], [18, 17, 1], [19, 17, 2],
    [16, 19, 1], [17, 19, 1],
  ];
  for (const [x, z, tier] of shops) {
    safeBuild(x, z, (t) => {
      t.structure = 'commercial';
      t.tier = tier;
      t.isAnchor = true;
      t.anchorX = x;
      t.anchorZ = z;
    });
  }

  // Starter Industrial Freight Zone
  const factories: Array<[number, number, 1 | 2]> = [
    [21, 17, 1], [22, 17, 2], [21, 18, 1], [22, 18, 1],
    [21, 21, 1], [22, 21, 1],
  ];
  for (const [x, z, tier] of factories) {
    safeBuild(x, z, (t) => {
      t.structure = 'industry';
      t.tier = tier;
      t.isAnchor = true;
      t.anchorX = x;
      t.anchorZ = z;
    });
  }

  // Starter Solar-Wind Microgrid (2x2)
  for (let dz = 0; dz < 2; dz++) {
    for (let dx = 0; dx < 2; dx++) {
      safeBuild(11 + dx, 21 + dz, (t) => {
        t.structure = 'power';
        t.tier = 1;
        t.isAnchor = dx === 0 && dz === 0;
        t.anchorX = 11;
        t.anchorZ = 21;
      });
    }
  }
}
