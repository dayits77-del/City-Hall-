import { STRUCTURE_UPKEEP, TOOL_MAP } from './catalog';
import { GRID_SIZE } from './mapGen';
import {
  BottleneckSpot,
  CityStats,
  GameMode,
  MissionItem,
  OverlayMode,
  StructureType,
  TaxRates,
  TileData,
  ToolId,
  WeatherType,
} from './types';

export interface ActiveNetworkPaths {
  roadPaths: Array<Array<{ x: number; z: number }>>;
  freightPaths: Array<Array<{ x: number; z: number }>>;
  emergencyPaths: Array<{ path: Array<{ x: number; z: number }>; kind: 'police' | 'fire' | 'ambulance' }>;
  railPaths: Array<Array<{ x: number; z: number }>>;
  metroPaths: Array<Array<{ x: number; z: number }>>;
  portCoords: Array<{ x: number; z: number }>;
  airportCoords: Array<{ x: number; z: number }>;
}

export interface PlacementCheck {
  valid: boolean;
  reason?: string;
  cost: number;
  tiles: Array<{ x: number; z: number }>;
}

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

const MULTI_TILE_STRUCTURES = new Set<StructureType>([
  'power',
  'water_plant',
  'port',
  'airport',
  'train_station',
  'hospital',
  'school',
  'stadium',
]);

export function inBounds(x: number, z: number): boolean {
  return x >= 0 && x < GRID_SIZE && z >= 0 && z < GRID_SIZE;
}

export function isRoadTile(t: TileData): boolean {
  return (
    t.structure === 'dirt_road' ||
    t.structure === 'road' ||
    t.structure === 'avenue' ||
    t.structure === 'highway'
  );
}

export function isRailTile(t: TileData): boolean {
  return t.hasRail || t.structure === 'rail' || t.structure === 'train_station';
}

export function isWaterPipeNode(t: TileData): boolean {
  return (
    t.hasWaterPipe ||
    isRoadTile(t) ||
    t.structure === 'water_tower' ||
    t.structure === 'water_plant'
  );
}

function roadRank(s: StructureType): number {
  if (s === 'dirt_road') return 1;
  if (s === 'road') return 2;
  if (s === 'avenue') return 3;
  if (s === 'highway') return 4;
  return 0;
}

export function checkPlacement(
  grid: TileData[][],
  ax: number,
  az: number,
  toolId: ToolId,
  treasury: number,
  overlayMode: OverlayMode,
  sandboxMode = false
): PlacementCheck {
  const def = TOOL_MAP[toolId];
  const [w, h] = def.footprint;
  const affected: Array<{ x: number; z: number }> = [];

  for (let dz = 0; dz < h; dz++) {
    for (let dx = 0; dx < w; dx++) {
      const tx = ax + dx;
      const tz = az + dz;
      if (!inBounds(tx, tz)) {
        return { valid: false, reason: 'Outside city boundary', cost: def.cost, tiles: [] };
      }
      affected.push({ x: tx, z: tz });
    }
  }

  const effectiveCost = (c: number) => (sandboxMode ? 0 : c);
  const canAfford = (c: number) => sandboxMode || treasury >= c;

  if (toolId === 'inspect') {
    return { valid: true, cost: 0, tiles: affected };
  }

  // Terrain Editor brushes
  if (toolId.startsWith('terrain_')) {
    const t = grid[az][ax];
    if (t.structure !== 'none' || t.hasRail) {
      return { valid: false, reason: 'Clear building before reshaping terrain', cost: effectiveCost(def.cost), tiles: affected };
    }
    const c = effectiveCost(def.cost);
    return {
      valid: canAfford(c),
      reason: !canAfford(c) ? 'Insufficient funds' : undefined,
      cost: c,
      tiles: affected,
    };
  }

  if (toolId === 'bulldoze') {
    const t = grid[az][ax];
    if (overlayMode === 'underground') {
      if (!t.hasMetro && t.structure !== 'metro_station') {
        return { valid: false, reason: 'No metro tunnel here', cost: 0, tiles: affected };
      }
      const c = effectiveCost(def.cost);
      return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
    }
    if (overlayMode === 'water') {
      if (!t.hasWaterPipe && t.structure !== 'water_tower' && t.structure !== 'water_plant') {
        return { valid: false, reason: 'No water pipe here', cost: 0, tiles: affected };
      }
      const c = effectiveCost(def.cost);
      return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
    }
    if (t.structure === 'none' && !t.hasRail && t.terrain !== 'forest') {
      return { valid: false, reason: 'Nothing to clear', cost: 0, tiles: affected };
    }
    const c = effectiveCost(def.cost);
    return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
  }

  if (toolId === 'metro_tunnel') {
    const t = grid[az][ax];
    if (t.hasMetro) return { valid: false, reason: 'Metro line already here', cost: 0, tiles: affected };
    const c = effectiveCost(def.cost);
    return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
  }

  if (toolId === 'water_pipe') {
    const t = grid[az][ax];
    if (t.hasWaterPipe || isRoadTile(t)) return { valid: false, reason: 'Water pipe already connected here', cost: 0, tiles: affected };
    const c = effectiveCost(def.cost);
    return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
  }

  if (toolId === 'rail') {
    const t = grid[az][ax];
    if (t.terrain === 'hill') {
      return { valid: false, reason: 'Flatten peak before building rail', cost: effectiveCost(def.cost), tiles: affected };
    }
    if (t.hasRail || t.structure === 'rail' || t.structure === 'train_station') {
      return { valid: false, reason: 'Rail already present', cost: 0, tiles: affected };
    }
    if (t.structure !== 'none' && !isRoadTile(t)) {
      return { valid: false, reason: 'Tile occupied by building', cost: effectiveCost(def.cost), tiles: affected };
    }
    // Rail bridges over water cost slightly more
    const c = effectiveCost(t.terrain === 'water' ? def.cost + 15 : def.cost);
    return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
  }

  if (toolId === 'port') {
    let landCount = 0;
    let touchesWater = false;
    let waterCount = 0;
    for (const { x, z } of affected) {
      const t = grid[z][x];
      if (t.terrain === 'hill') {
        return { valid: false, reason: 'Cannot build port on steep peak', cost: effectiveCost(def.cost), tiles: affected };
      }
      if (t.structure !== 'none') {
        return { valid: false, reason: 'Clear area before building Port', cost: effectiveCost(def.cost), tiles: affected };
      }
      if (t.terrain === 'water') waterCount++;
      else landCount++;
      for (const [dx, dz] of DIRS) {
        if (inBounds(x + dx, z + dz) && grid[z + dz][x + dx].terrain === 'water') touchesWater = true;
      }
    }
    if (landCount === 0 || (!touchesWater && waterCount === 0)) {
      return { valid: false, reason: 'Port must sit on coastline touching water', cost: effectiveCost(def.cost), tiles: affected };
    }
    const c = effectiveCost(def.cost);
    return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
  }

  // Roads & Bridges (can cross water!)
  if (toolId === 'dirt_road' || toolId === 'road' || toolId === 'avenue' || toolId === 'highway') {
    const t = grid[az][ax];
    if (t.terrain === 'hill') {
      return { valid: false, reason: 'Flatten peak or use terrain tool first', cost: effectiveCost(def.cost), tiles: affected };
    }
    const targetRank = roadRank(toolId as StructureType);
    const currRank = roadRank(t.structure);
    if (currRank >= targetRank) {
      return { valid: false, reason: 'Already built or higher-capacity road', cost: 0, tiles: affected };
    }
    if (t.structure !== 'none' && currRank === 0 && t.structure !== 'rail') {
      return { valid: false, reason: 'Space occupied by building', cost: effectiveCost(def.cost), tiles: affected };
    }
    let c = def.cost;
    if (currRank > 0) c = Math.max(10, def.cost - currRank * 8);
    if (t.terrain === 'water') c += 20; // Bridge surcharge
    c = effectiveCost(c);
    return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
  }

  // Standard land buildings & zones
  for (const { x, z } of affected) {
    const t = grid[z][x];
    if (t.terrain === 'water' || t.terrain === 'hill') {
      return { valid: false, reason: 'Requires flat buildable land', cost: effectiveCost(def.cost), tiles: affected };
    }
    if (t.structure !== 'none' || t.hasRail) {
      return { valid: false, reason: 'Space already occupied', cost: effectiveCost(def.cost), tiles: affected };
    }
  }

  const c = effectiveCost(def.cost);
  return { valid: canAfford(c), reason: !canAfford(c) ? 'Insufficient funds' : undefined, cost: c, tiles: affected };
}

export function applyToolToGrid(
  grid: TileData[][],
  ax: number,
  az: number,
  toolId: ToolId,
  treasury: number,
  overlayMode: OverlayMode,
  sandboxMode = false
): { applied: boolean; cost: number; reason?: string } {
  const check = checkPlacement(grid, ax, az, toolId, treasury, overlayMode, sandboxMode);
  if (!check.valid) {
    return { applied: false, cost: 0, reason: check.reason };
  }

  if (toolId === 'inspect') {
    return { applied: true, cost: 0 };
  }

  // Terrain editor brushes
  if (toolId.startsWith('terrain_')) {
    const t = grid[az][ax];
    if (toolId === 'terrain_water') {
      t.terrain = 'water';
      t.elevation = -0.35;
    } else if (toolId === 'terrain_grass') {
      t.terrain = 'grass';
      t.elevation = 0.08;
    } else if (toolId === 'terrain_sand') {
      t.terrain = 'sand';
      t.elevation = 0.04;
    } else if (toolId === 'terrain_forest') {
      t.terrain = 'forest';
      t.elevation = 0.08;
    } else if (toolId === 'terrain_hill') {
      t.terrain = 'hill';
      t.elevation = 1.15;
    }
    return { applied: true, cost: check.cost };
  }

  if (toolId === 'bulldoze') {
    const t = grid[az][ax];
    if (overlayMode === 'underground') {
      t.hasMetro = false;
      if (t.structure === 'metro_station') {
        t.structure = 'none';
        t.tier = 0;
        t.isAnchor = false;
      }
      return { applied: true, cost: check.cost };
    }
    if (overlayMode === 'water') {
      t.hasWaterPipe = false;
      return { applied: true, cost: check.cost };
    }

    if (t.structure !== 'none') {
      const anchorX = t.anchorX;
      const anchorZ = t.anchorZ;
      const isMulti = MULTI_TILE_STRUCTURES.has(t.structure);
      if (isMulti) {
        for (let z = 0; z < GRID_SIZE; z++) {
          for (let x = 0; x < GRID_SIZE; x++) {
            const cell = grid[z][x];
            if (cell.structure !== 'none' && cell.anchorX === anchorX && cell.anchorZ === anchorZ) {
              cell.structure = 'none';
              cell.tier = 0;
              cell.isAnchor = false;
              cell.anchorX = cell.x;
              cell.anchorZ = cell.z;
              cell.population = 0;
              cell.jobs = 0;
              cell.hasRail = false;
              cell.onFire = false;
            }
          }
        }
      }
      t.structure = 'none';
      t.tier = 0;
      t.isAnchor = false;
      t.anchorX = t.x;
      t.anchorZ = t.z;
      t.hasRail = false;
      t.onFire = false;
    } else if (t.hasRail) {
      t.hasRail = false;
    } else if (t.terrain === 'forest') {
      t.terrain = 'grass';
    }
    return { applied: true, cost: check.cost };
  }

  if (toolId === 'metro_tunnel') {
    grid[az][ax].hasMetro = true;
    return { applied: true, cost: check.cost };
  }

  if (toolId === 'water_pipe') {
    grid[az][ax].hasWaterPipe = true;
    return { applied: true, cost: check.cost };
  }

  if (toolId === 'rail') {
    const t = grid[az][ax];
    if (t.terrain === 'forest') t.terrain = 'grass';
    t.hasRail = true;
    if (t.structure === 'none') {
      t.structure = 'rail';
      t.isAnchor = true;
      t.anchorX = ax;
      t.anchorZ = az;
    }
    return { applied: true, cost: check.cost };
  }

  const structure = toolId as StructureType;
  for (const { x, z } of check.tiles) {
    const t = grid[z][x];
    if (t.terrain === 'forest') t.terrain = 'grass';
    const wasRail = t.hasRail || t.structure === 'rail';
    t.structure = structure;
    t.tier = 1;
    t.onFire = false;
    t.isAnchor = x === ax && z === az;
    t.anchorX = ax;
    t.anchorZ = az;
    if (isRoadTile(t) && wasRail) t.hasRail = true;
    if (isRoadTile(t)) t.hasWaterPipe = true;
    if (structure === 'metro_station') t.hasMetro = true;
    if (structure === 'train_station') t.hasRail = true;
    if (structure === 'water_tower' || structure === 'water_plant') t.hasWaterPipe = true;
  }

  return { applied: true, cost: check.cost };
}

function key(x: number, z: number): number {
  return z * GRID_SIZE + x;
}

export interface SimulationOptions {
  growBuildings: boolean;
  mode: GameMode;
  taxRates: TaxRates;
  weather: WeatherType;
  disastersEnabled: boolean;
  completedMissions: Set<string>;
}

export function stepCitySimulation(
  grid: TileData[][],
  prevStats: CityStats,
  opts: SimulationOptions
): { stats: CityStats; paths: ActiveNetworkPaths; newMissionsUnlocked: MissionItem[] } {
  let powerCapacity = 0;
  let powerDemand = 0;
  let waterCapacity = 0;
  let waterDemand = 0;
  let upkeepCost = 0;
  let activeFires = 0;

  const resTiles: TileData[] = [];
  const comTiles: TileData[] = [];
  const indTiles: TileData[] = [];
  const farmTiles: TileData[] = [];
  const parkTiles: TileData[] = [];
  const stadiumTiles: TileData[] = [];
  const metroStations: TileData[] = [];
  const trainStations: TileData[] = [];
  const ports: TileData[] = [];
  const airports: TileData[] = [];
  const roadTiles: TileData[] = [];
  const waterSources: TileData[] = [];
  const policeStations: TileData[] = [];
  const fireStations: TileData[] = [];
  const hospitals: TileData[] = [];
  const schools: TileData[] = [];
  const recyclers: TileData[] = [];

  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const t = grid[z][x];
      t.roadLoad = 0;
      t.congestion = 0;
      t.roadAccess = false;
      t.metroAccess = false;
      t.railAccess = false;
      t.powered = false;
      t.watered = false;
      t.freightSupplied = 0;
      t.safetyScore = 25;
      t.healthScore = 30;
      t.educationScore = 25;
      t.pollution = 0;

      t.roadCapacity =
        t.structure === 'highway'
          ? 80
          : t.structure === 'avenue'
          ? 42
          : t.structure === 'road'
          ? 18
          : t.structure === 'dirt_road'
          ? 10
          : 0;

      if (isRoadTile(t)) roadTiles.push(t);
      if (t.hasMetro && t.structure !== 'metro_station') upkeepCost += 0.6;
      if (t.hasRail && t.structure !== 'rail' && t.structure !== 'train_station') upkeepCost += 0.4;
      if (t.onFire) activeFires++;

      if (t.structure !== 'none') {
        if (t.isAnchor || isRoadTile(t) || t.structure === 'rail') {
          upkeepCost += STRUCTURE_UPKEEP[t.structure] || 0;
        }
      }

      switch (t.structure) {
        case 'power':
          if (t.isAnchor) powerCapacity += 140;
          break;
        case 'water_tower':
          waterCapacity += 90;
          waterSources.push(t);
          powerDemand += 1;
          break;
        case 'water_plant':
          if (t.isAnchor) {
            waterCapacity += 240;
            waterSources.push(t);
            powerDemand += 3;
          }
          break;
        case 'residential':
          resTiles.push(t);
          powerDemand += t.tier;
          waterDemand += t.tier * 1.2;
          break;
        case 'commercial':
          comTiles.push(t);
          powerDemand += t.tier;
          waterDemand += t.tier;
          break;
        case 'industry':
          indTiles.push(t);
          powerDemand += t.tier * 1.5;
          waterDemand += t.tier * 1.3;
          break;
        case 'agriculture':
          farmTiles.push(t);
          powerDemand += 0.3;
          waterDemand += 0.8;
          break;
        case 'park':
          parkTiles.push(t);
          break;
        case 'stadium':
          if (t.isAnchor) stadiumTiles.push(t);
          powerDemand += 4;
          waterDemand += 4;
          break;
        case 'police':
          policeStations.push(t);
          powerDemand += 1.5;
          break;
        case 'fire_station':
          fireStations.push(t);
          powerDemand += 1.5;
          break;
        case 'hospital':
          if (t.isAnchor) hospitals.push(t);
          powerDemand += 3;
          waterDemand += 2;
          break;
        case 'school':
          if (t.isAnchor) schools.push(t);
          powerDemand += 2;
          waterDemand += 1.5;
          break;
        case 'recycling':
          recyclers.push(t);
          powerDemand += 2;
          break;
        case 'metro_station':
          metroStations.push(t);
          powerDemand += 2;
          break;
        case 'train_station':
          if (t.isAnchor) trainStations.push(t);
          powerDemand += 1.5;
          break;
        case 'port':
          if (t.isAnchor) ports.push(t);
          powerDemand += 3;
          break;
        case 'airport':
          if (t.isAnchor) airports.push(t);
          powerDemand += 5;
          break;
      }
    }
  }

  // Power allocation
  const powerRatio = powerDemand <= 0 ? 1 : Math.min(1, powerCapacity / powerDemand);
  let poweredBudget = powerCapacity;
  for (const list of [waterSources, hospitals, policeStations, fireStations, metroStations, trainStations, ports, airports, resTiles, comTiles, indTiles, farmTiles]) {
    for (const t of list) {
      const need = Math.max(1, t.tier);
      if (poweredBudget >= need || powerRatio >= 0.85) {
        t.powered = powerCapacity > 0;
        poweredBudget -= need;
      }
    }
  }

  // Water Pipe Network BFS (water sources -> pipes & roads -> tiles within 2 Manhattan steps)
  const waterVisited = new Uint8Array(GRID_SIZE * GRID_SIZE);
  const wq: number[] = [];
  for (const ws of waterSources) {
    const k = key(ws.x, ws.z);
    waterVisited[k] = 1;
    wq.push(k);
  }
  let wHead = 0;
  while (wHead < wq.length) {
    const cur = wq[wHead++];
    const cx = cur % GRID_SIZE;
    const cz = (cur / GRID_SIZE) | 0;
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (!inBounds(nx, nz)) continue;
      const nk = key(nx, nz);
      if (waterVisited[nk]) continue;
      if (isWaterPipeNode(grid[nz][nx])) {
        waterVisited[nk] = 1;
        wq.push(nk);
      }
    }
  }

  const waterRatio = waterDemand <= 0 ? 1 : Math.min(1, waterCapacity / waterDemand);
  if (waterCapacity > 0) {
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        let connected = waterVisited[key(x, z)] === 1;
        if (!connected) {
          for (let dz = -2; dz <= 2 && !connected; dz++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (Math.abs(dx) + Math.abs(dz) > 2 || !inBounds(x + dx, z + dz)) continue;
              if (waterVisited[key(x + dx, z + dz)] === 1) {
                connected = true;
                break;
              }
            }
          }
        }
        grid[z][x].watered = connected && waterRatio >= 0.65;
      }
    }
  }

  // Service coverages, Pollution, & Land Value
  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const t = grid[z][x];
      let lv = t.terrain === 'sand' ? 62 : t.terrain === 'forest' ? 58 : 46;
      let safety = 25;
      let health = 30;
      let edu = 25;
      let poll = 0;

      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (!inBounds(x + dx, z + dz)) continue;
          const nt = grid[z + dz][x + dx];
          const dist = Math.abs(dx) + Math.abs(dz);
          if (dist <= 2 && isRoadTile(nt)) t.roadAccess = true;
          if (nt.terrain === 'water' && dist <= 3) lv += 4;
          if (nt.terrain === 'hill' && dist <= 3) lv += 3;
          if (nt.structure === 'park' && dist <= 3) lv += 10 - dist * 2;
          if (nt.structure === 'industry' && dist <= 3) {
            const p = (4 - dist) * 14 * Math.max(1, nt.tier * 0.6);
            poll += p;
            lv -= 10 - dist * 2;
          }
        }
      }

      for (const ps of policeStations) {
        const d = Math.abs(ps.x - x) + Math.abs(ps.z - z);
        if (d <= 7) {
          safety += 45 - d * 4;
          lv += 6;
        }
      }
      for (const fs of fireStations) {
        const d = Math.abs(fs.x - x) + Math.abs(fs.z - z);
        if (d <= 7) safety += 35 - d * 3;
        if (t.onFire && d <= 8 && opts.growBuildings) {
          t.onFire = false; // Fire dept extinguishes fire!
        }
      }
      for (const hosp of hospitals) {
        const d = Math.abs(hosp.x - x) + Math.abs(hosp.z - z);
        if (d <= 8) {
          health += 65 - d * 5;
          lv += 5;
        }
      }
      for (const sch of schools) {
        const d = Math.abs(sch.x - x) + Math.abs(sch.z - z);
        if (d <= 8) {
          edu += 70 - d * 6;
          lv += 6;
        }
      }
      for (const rec of recyclers) {
        const d = Math.abs(rec.x - x) + Math.abs(rec.z - z);
        if (d <= 6) poll = Math.max(0, poll - (36 - d * 4));
      }
      for (const st of stadiumTiles) {
        const d = Math.abs(st.x - x) + Math.abs(st.z - z);
        if (d <= 9) lv += 12;
      }

      t.pollution = Math.max(0, Math.min(100, Math.round(poll)));
      t.safetyScore = Math.max(10, Math.min(100, Math.round(safety)));
      t.healthScore = Math.max(10, Math.min(100, Math.round(health - t.pollution * 0.35)));
      t.educationScore = Math.max(10, Math.min(100, Math.round(edu)));
      t.landValue = Math.max(10, Math.min(100, Math.round(lv)));
    }
  }

  // Optional Fire Disaster event on unguarded buildings
  if (opts.growBuildings && opts.disastersEnabled && activeFires < 2) {
    const fireChance = opts.weather === 'storm' ? 0.08 : 0.03;
    if (Math.random() < fireChance && (indTiles.length > 0 || resTiles.length > 0)) {
      const candidates = [...indTiles, ...resTiles].filter((b) => b.safetyScore < 55 && !b.onFire);
      if (candidates.length > 0) {
        const victim = candidates[Math.floor(Math.random() * candidates.length)];
        victim.onFire = true;
        activeFires++;
      }
    }
  }

  // Connected components for Metro & Rail
  const metroComp = new Int16Array(GRID_SIZE * GRID_SIZE).fill(-1);
  let compId = 0;
  for (const st of metroStations) {
    const startIdx = key(st.x, st.z);
    if (metroComp[startIdx] !== -1) continue;
    const q: Array<[number, number]> = [[st.x, st.z]];
    metroComp[startIdx] = compId;
    while (q.length > 0) {
      const [cx, cz] = q.shift()!;
      for (const [dx, dz] of DIRS) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (!inBounds(nx, nz)) continue;
        const ni = key(nx, nz);
        if (metroComp[ni] === -1 && grid[nz][nx].hasMetro) {
          metroComp[ni] = compId;
          q.push([nx, nz]);
        }
      }
    }
    compId++;
  }

  const railComp = new Int16Array(GRID_SIZE * GRID_SIZE).fill(-1);
  let rCompId = 0;
  for (const st of trainStations) {
    const startIdx = key(st.x, st.z);
    if (railComp[startIdx] !== -1) continue;
    const q: Array<[number, number]> = [[st.x, st.z]];
    railComp[startIdx] = rCompId;
    while (q.length > 0) {
      const [cx, cz] = q.shift()!;
      for (const [dx, dz] of DIRS) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (!inBounds(nx, nz)) continue;
        const ni = key(nx, nz);
        if (railComp[ni] === -1 && isRailTile(grid[nz][nx])) {
          railComp[ni] = rCompId;
          q.push([nx, nz]);
        }
      }
    }
    rCompId++;
  }

  const findNearestMetro = (x: number, z: number, maxDist: number) => {
    let best: TileData | null = null;
    let bestD = maxDist + 1;
    for (const st of metroStations) {
      const d = Math.abs(st.x - x) + Math.abs(st.z - z);
      if (d < bestD) { bestD = d; best = st; }
    }
    if (!best) return null;
    const c = metroComp[key(best.x, best.z)];
    return c >= 0 ? { st: best, comp: c } : null;
  };

  const findNearestTrain = (x: number, z: number, maxDist: number) => {
    let best: TileData | null = null;
    let bestD = maxDist + 1;
    for (const st of trainStations) {
      const d = Math.abs(st.x - x) + Math.abs(st.z - z);
      if (d < bestD) { bestD = d; best = st; }
    }
    if (!best) return null;
    const c = railComp[key(best.x, best.z)];
    return c >= 0 ? { st: best, comp: c } : null;
  };

  for (const list of [resTiles, comTiles, indTiles]) {
    for (const t of list) {
      t.metroAccess = findNearestMetro(t.x, t.z, 4) !== null;
      t.railAccess = findNearestTrain(t.x, t.z, 5) !== null;
      if (t.metroAccess) t.landValue = Math.min(100, t.landValue + 12);
      if (t.railAccess) t.landValue = Math.min(100, t.landValue + 8);
    }
  }

  const getAdjacentRoad = (x: number, z: number): TileData | null => {
    for (let r = 1; r <= 2; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) + Math.abs(dz) !== r) continue;
          if (!inBounds(x + dx, z + dz)) continue;
          if (isRoadTile(grid[z + dz][x + dx])) return grid[z + dz][x + dx];
        }
      }
    }
    return null;
  };

  const findRoadPath = (start: TileData, targetRoads: Set<number>): Array<{ x: number; z: number }> | null => {
    if (targetRoads.size === 0) return null;
    const sk = key(start.x, start.z);
    if (targetRoads.has(sk)) return [{ x: start.x, z: start.z }];

    const parent = new Int16Array(GRID_SIZE * GRID_SIZE).fill(-1);
    const visited = new Uint8Array(GRID_SIZE * GRID_SIZE);
    const queue: number[] = [sk];
    visited[sk] = 1;
    let found = -1;
    let head = 0;

    while (head < queue.length) {
      const curr = queue[head++];
      const cx = curr % GRID_SIZE;
      const cz = (curr / GRID_SIZE) | 0;
      for (const [dx, dz] of DIRS) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (!inBounds(nx, nz)) continue;
        const nk = key(nx, nz);
        if (visited[nk] || !isRoadTile(grid[nz][nx])) continue;
        visited[nk] = 1;
        parent[nk] = curr;
        if (targetRoads.has(nk)) { found = nk; break; }
        queue.push(nk);
      }
      if (found !== -1) break;
    }

    if (found === -1) return null;
    const path: Array<{ x: number; z: number }> = [];
    let cur = found;
    while (cur !== -1) {
      path.push({ x: cur % GRID_SIZE, z: (cur / GRID_SIZE) | 0 });
      cur = parent[cur];
    }
    path.reverse();
    return path;
  };

  const jobRoadKeys = new Set<number>();
  const jobTargets: TileData[] = [...comTiles, ...indTiles, ...farmTiles, ...ports, ...airports];
  for (const jt of jobTargets) {
    const r = getAdjacentRoad(jt.x, jt.z);
    if (r) jobRoadKeys.add(key(r.x, r.z));
  }

  const freightDestRoadKeys = new Set<number>();
  const freightTargets: TileData[] = [...comTiles, ...ports, ...airports];
  for (const ft of freightTargets) {
    const r = getAdjacentRoad(ft.x, ft.z);
    if (r) freightDestRoadKeys.add(key(r.x, r.z));
  }

  // Commuter Routing
  let metroRiders = 0;
  let railRiders = 0;
  let roadCommuters = 0;
  const roadPaths: Array<Array<{ x: number; z: number }>> = [];

  const metroHasDest = new Set<number>();
  const railHasDest = new Set<number>();
  for (const jt of jobTargets) {
    const m = findNearestMetro(jt.x, jt.z, 4);
    if (m) metroHasDest.add(m.comp);
    const tr = findNearestTrain(jt.x, jt.z, 5);
    if (tr) railHasDest.add(tr.comp);
  }

  for (const res of resTiles) {
    if (!res.roadAccess && !res.metroAccess && !res.railAccess) continue;
    const trips = res.tier * 4;
    let remainingTrips = trips;

    const mOrigin = findNearestMetro(res.x, res.z, 4);
    if (mOrigin && metroHasDest.has(mOrigin.comp)) {
      const mShare = Math.round(trips * 0.65);
      metroRiders += mShare;
      remainingTrips -= mShare;
    }

    const rOrigin = findNearestTrain(res.x, res.z, 5);
    if (remainingTrips > 0 && rOrigin && railHasDest.has(rOrigin.comp)) {
      const rShare = Math.round(remainingTrips * 0.55);
      railRiders += rShare;
      remainingTrips -= rShare;
    }

    if (remainingTrips > 0) {
      const startRoad = getAdjacentRoad(res.x, res.z);
      if (startRoad) {
        const path = findRoadPath(startRoad, jobRoadKeys);
        if (path && path.length > 0) {
          roadCommuters += remainingTrips;
          for (const node of path) {
            grid[node.z][node.x].roadLoad += remainingTrips * 0.85;
          }
          if (roadPaths.length < 28 && path.length >= 2) roadPaths.push(path);
        }
      }
    }
  }

  // Freight Routing (Industry + Agriculture -> Commercial / Port / Airport)
  let freightByRoad = 0;
  let freightByRail = 0;
  let totalFreightNeeded = 0;
  let totalFreightDelivered = 0;
  const freightPaths: Array<Array<{ x: number; z: number }>> = [];

  const railFreightDestComps = new Set<number>();
  for (const ft of freightTargets) {
    const tr = findNearestTrain(ft.x, ft.z, 5);
    if (tr) railFreightDestComps.add(tr.comp);
  }

  for (const producer of [...indTiles, ...farmTiles]) {
    const isFarm = producer.structure === 'agriculture';
    const cargoUnits = isFarm ? 3 : producer.tier * 5;
    totalFreightNeeded += cargoUnits;
    let remainingCargo = cargoUnits;

    const rOrigin = findNearestTrain(producer.x, producer.z, 5);
    if (rOrigin && railFreightDestComps.has(rOrigin.comp)) {
      const railShare = Math.round(cargoUnits * 0.62);
      freightByRail += railShare;
      totalFreightDelivered += railShare;
      remainingCargo -= railShare;
    }

    if (remainingCargo > 0) {
      const startRoad = getAdjacentRoad(producer.x, producer.z);
      if (startRoad) {
        const path = findRoadPath(startRoad, freightDestRoadKeys);
        if (path && path.length > 0) {
          freightByRoad += remainingCargo;
          totalFreightDelivered += remainingCargo;
          for (const node of path) {
            grid[node.z][node.x].roadLoad += remainingCargo * (isFarm ? 0.7 : 1.15);
          }
          if (freightPaths.length < 18 && path.length >= 2) freightPaths.push(path);
        }
      }
    }
  }

  // Emergency Patrol Routes (Police, Fire, Hospital)
  const emergencyPaths: ActiveNetworkPaths['emergencyPaths'] = [];
  const resRoadKeys = new Set<number>();
  for (const r of resTiles) {
    const rr = getAdjacentRoad(r.x, r.z);
    if (rr) resRoadKeys.add(key(rr.x, rr.z));
  }
  const addPatrol = (hub: TileData, kind: 'police' | 'fire' | 'ambulance') => {
    const sr = getAdjacentRoad(hub.x, hub.z);
    if (sr && resRoadKeys.size > 0) {
      const p = findRoadPath(sr, resRoadKeys);
      if (p && p.length >= 2) emergencyPaths.push({ path: p, kind });
    }
  };
  for (const ps of policeStations.slice(0, 2)) addPatrol(ps, 'police');
  for (const fs of fireStations.slice(0, 2)) addPatrol(fs, 'fire');
  for (const hs of hospitals.slice(0, 2)) addPatrol(hs, 'ambulance');

  const cityFreightRatio =
    totalFreightNeeded === 0
      ? comTiles.length > 0 && (ports.length > 0 || airports.length > 0)
        ? 85
        : 55
      : Math.round((totalFreightDelivered / totalFreightNeeded) * 100);

  for (const com of comTiles) {
    com.freightSupplied = Math.min(100, cityFreightRatio + ports.length * 10 + airports.length * 8);
  }

  // Congestion & Rain weather traffic friction
  const weatherSlowdown = opts.weather === 'storm' ? 1.18 : opts.weather === 'rain' ? 1.08 : 1.0;
  let congestionSum = 0;
  let activeRoads = 0;
  const bottlenecks: BottleneckSpot[] = [];

  for (const r of roadTiles) {
    if (r.roadLoad > 0) {
      activeRoads++;
      r.congestion = (r.roadLoad * weatherSlowdown) / Math.max(1, r.roadCapacity);
      congestionSum += Math.min(2, r.congestion);
      if (r.congestion >= 0.85) {
        bottlenecks.push({
          x: r.x,
          z: r.z,
          congestion: Number(r.congestion.toFixed(2)),
          load: Math.round(r.roadLoad),
          capacity: r.roadCapacity,
        });
      }
    }
  }
  bottlenecks.sort((a, b) => b.congestion - a.congestion);

  const avgCongestion = activeRoads === 0 ? 0 : congestionSum / activeRoads;
  const trafficEfficiency = Math.max(15, Math.min(100, Math.round(100 - Math.max(0, avgCongestion - 0.35) * 62)));

  // Rail & Metro animated paths
  const railPaths: Array<Array<{ x: number; z: number }>> = [];
  if (trainStations.length >= 2) {
    for (let i = 0; i < trainStations.length - 1; i++) {
      const a = trainStations[i];
      const b = trainStations[i + 1];
      if (railComp[key(a.x, a.z)] === railComp[key(b.x, b.z)]) {
        const p = traceComponentPath(grid, a.x, a.z, b.x, b.z, (t) => isRailTile(t));
        if (p) railPaths.push(p);
      }
    }
  }

  const metroPaths: Array<Array<{ x: number; z: number }>> = [];
  if (metroStations.length >= 2) {
    for (let i = 0; i < metroStations.length - 1; i++) {
      const a = metroStations[i];
      const b = metroStations[i + 1];
      if (metroComp[key(a.x, a.z)] === metroComp[key(b.x, b.z)]) {
        const p = traceComponentPath(grid, a.x, a.z, b.x, b.z, (t) => t.hasMetro);
        if (p) metroPaths.push(p);
      }
    }
  }

  // Growth & Service indices
  let population = 0;
  let commercialJobs = 0;
  let industrialJobs = 0;
  let farmOutput = 0;
  let eduSum = 0;
  let healthSum = 0;
  let safetySum = 0;
  let pollSum = 0;

  for (const r of resTiles) {
    if (opts.growBuildings && r.powered && r.watered && r.roadAccess && !r.onFire) {
      const localCong = getLocalRoadCongestion(grid, r.x, r.z);
      const targetTier: 1 | 2 | 3 =
        r.landValue >= 64 && (r.metroAccess || r.railAccess) && r.healthScore >= 55 && localCong < 1.15
          ? 3
          : r.landValue >= 50 && localCong < 1.35
          ? 2
          : 1;
      if (r.tier < targetTier && Math.random() < 0.36) r.tier = (r.tier + 1) as 1 | 2 | 3;
      else if (r.tier > 1 && localCong > 1.6 && Math.random() < 0.15) r.tier = (r.tier - 1) as 1 | 2 | 3;
    }
    r.population = r.powered && r.watered && r.roadAccess && !r.onFire ? r.tier * 18 : 4;
    population += r.population;
    eduSum += r.educationScore;
    healthSum += r.healthScore;
    safetySum += r.safetyScore;
    pollSum += r.pollution;
  }

  for (const c of comTiles) {
    if (opts.growBuildings && c.powered && c.watered && c.roadAccess && !c.onFire) {
      const targetTier: 1 | 2 | 3 =
        c.freightSupplied >= 70 && (c.metroAccess || airports.length > 0 || c.educationScore >= 55) && trafficEfficiency >= 60
          ? 3
          : c.freightSupplied >= 45
          ? 2
          : 1;
      if (c.tier < targetTier && Math.random() < 0.34) c.tier = (c.tier + 1) as 1 | 2 | 3;
    }
    c.jobs = c.powered && c.watered && c.roadAccess && !c.onFire ? c.tier * 14 : 2;
    commercialJobs += c.jobs;
  }

  for (const ind of indTiles) {
    if (opts.growBuildings && ind.powered && ind.roadAccess && !ind.onFire) {
      const targetTier: 1 | 2 | 3 =
        (ind.railAccess || ports.length > 0) && trafficEfficiency >= 55
          ? 3
          : ind.roadAccess && totalFreightDelivered > 0
          ? 2
          : 1;
      if (ind.tier < targetTier && Math.random() < 0.32) ind.tier = (ind.tier + 1) as 1 | 2 | 3;
    }
    ind.jobs = ind.powered && ind.roadAccess && !ind.onFire ? ind.tier * 16 : 3;
    industrialJobs += ind.jobs;
  }

  for (const farm of farmTiles) {
    farm.jobs = farm.roadAccess ? 8 : 2;
    industrialJobs += farm.jobs;
    farmOutput += farm.roadAccess && farm.watered ? 12 : 4;
  }

  commercialJobs += airports.length * 45 + stadiumTiles.length * 16;
  industrialJobs += ports.length * 38;

  const resCount = Math.max(1, resTiles.length);
  const educationIndex = Math.round(eduSum / resCount);
  const healthIndex = Math.round(healthSum / resCount);
  const safetyIndex = Math.round(safetySum / resCount);
  const avgPoll = Math.round(pollSum / resCount);
  const environmentIndex = Math.max(10, Math.min(100, 100 - avgPoll + Math.min(18, parkTiles.length * 2)));

  // Economy with adjustable Tax Rates & Loans
  const totalTrips = metroRiders + railRiders + roadCommuters;
  const transitShare = totalTrips === 0 ? 0 : Math.round(((metroRiders + railRiders) / totalTrips) * 100);
  const logisticsEfficiency = Math.max(
    10,
    Math.min(100, Math.round(cityFreightRatio * 0.65 + trafficEfficiency * 0.35))
  );

  const eduProductivity = 1 + educationIndex * 0.003;
  const taxIncome = Math.round(
    population * 0.055 * opts.taxRates.residential +
      commercialJobs * 0.075 * opts.taxRates.commercial * eduProductivity +
      industrialJobs * 0.065 * opts.taxRates.industrial
  );
  const tradeIncome =
    ports.filter((p) => getAdjacentRoad(p.x, p.z) !== null || findNearestTrain(p.x, p.z, 3) !== null).length * 95 +
    airports.filter((a) => getAdjacentRoad(a.x, a.z) !== null || findNearestMetro(a.x, a.z, 4) !== null).length * 145 +
    Math.round(farmOutput * 0.6);

  const loanInterest = Math.round(prevStats.loanBalance * 0.04);
  const netIncome = Math.round(taxIncome + tradeIncome - upkeepCost - loanInterest);

  const taxPenalty =
    ((opts.taxRates.residential - 9) + (opts.taxRates.commercial - 9) + (opts.taxRates.industrial - 9)) * 1.1;

  const happiness = Math.max(
    15,
    Math.min(
      100,
      Math.round(
        42 +
          (powerRatio >= 1 ? 10 : -16) +
          (waterRatio >= 1 ? 10 : -16) +
          (trafficEfficiency - 60) * 0.3 +
          (healthIndex - 40) * 0.16 +
          (safetyIndex - 40) * 0.14 +
          (environmentIndex - 65) * 0.18 +
          Math.min(14, parkTiles.length * 2 + stadiumTiles.length * 6) +
          transitShare * 0.18 -
          activeFires * 8 -
          taxPenalty
      )
    )
  );

  const totalJobs = commercialJobs + industrialJobs;
  const demandR = Math.max(-100, Math.min(100, Math.round((totalJobs - population * 0.85) * 0.9 + (happiness - 55) - (opts.taxRates.residential - 9) * 5)));
  const demandC = Math.max(-100, Math.min(100, Math.round((population * 0.48 - commercialJobs) * 1.1 + airports.length * 25 + stadiumTiles.length * 15 - (opts.taxRates.commercial - 9) * 5)));
  const demandI = Math.max(-100, Math.min(100, Math.round((population * 0.42 - industrialJobs) * 1.1 + ports.length * 30 - (opts.taxRates.industrial - 9) * 5)));

  // Missions & Rewards
  const missionDefs: Array<{
    id: string;
    title: string;
    description: string;
    reward: number;
    done: boolean;
    progressText: string;
  }> = [
    {
      id: 'pop_300',
      title: 'Growing Township',
      description: 'Reach 300 citizens with power & clean water.',
      reward: 750,
      done: population >= 300,
      progressText: `${Math.min(population, 300)} / 300 Pop`,
    },
    {
      id: 'services_hub',
      title: 'Civic Safety & Care',
      description: 'Build Police, Fire, Hospital & School coverage.',
      reward: 900,
      done: policeStations.length > 0 && fireStations.length > 0 && hospitals.length > 0 && schools.length > 0,
      progressText: `${[policeStations.length > 0, fireStations.length > 0, hospitals.length > 0, schools.length > 0].filter(Boolean).length} / 4 Services`,
    },
    {
      id: 'transit_35',
      title: 'Mass Transit Shift',
      description: 'Reach 35% commuter share on Metro or Rail.',
      reward: 1100,
      done: transitShare >= 35,
      progressText: `${transitShare}% / 35%`,
    },
    {
      id: 'port_trade',
      title: 'Maritime Gateway',
      description: 'Connect a coastal Maritime Port to export freight.',
      reward: 1300,
      done: ports.length > 0 && tradeIncome > 60,
      progressText: ports.length > 0 ? 'Port Active' : '0 / 1 Port',
    },
    {
      id: 'airport_hub',
      title: 'Global Skyway',
      description: 'Construct an International City Airport.',
      reward: 2000,
      done: airports.length > 0,
      progressText: `${airports.length} / 1 Airport`,
    },
    {
      id: 'peak_efficiency',
      title: 'Urbanist Peak',
      description: 'Hold 85%+ Traffic Efficiency with 600+ citizens.',
      reward: 2500,
      done: population >= 600 && trafficEfficiency >= 85,
      progressText: `${population}/600 · ${trafficEfficiency}%`,
    },
  ];

  let bonusTreasury = 0;
  const newMissionsUnlocked: MissionItem[] = [];
  const missions: MissionItem[] = missionDefs.map((m) => {
    const already = opts.completedMissions.has(m.id);
    const completed = already || m.done;
    if (m.done && !already && opts.growBuildings) {
      opts.completedMissions.add(m.id);
      if (opts.mode !== 'sandbox') bonusTreasury += m.reward;
      newMissionsUnlocked.push({
        id: m.id,
        title: m.title,
        description: m.description,
        reward: m.reward,
        completed: true,
        progressText: m.progressText,
      });
    }
    return {
      id: m.id,
      title: m.title,
      description: m.description,
      reward: m.reward,
      completed,
      progressText: m.progressText,
    };
  });

  const ratingScore = Math.round(
    happiness * 0.35 + trafficEfficiency * 0.25 + logisticsEfficiency * 0.2 + environmentIndex * 0.2
  );
  const cityRating =
    ratingScore >= 85
      ? 'AAA Metropolis'
      : ratingScore >= 72
      ? 'AA Thriving City'
      : ratingScore >= 58
      ? 'B Growing Town'
      : 'C Developing';

  const nextTreasury =
    opts.mode === 'sandbox'
      ? prevStats.treasury
      : prevStats.treasury + (opts.growBuildings ? netIncome : 0) + bonusTreasury;

  const stats: CityStats = {
    day: prevStats.day + (opts.growBuildings ? 1 : 0),
    treasury: nextTreasury,
    loanBalance: prevStats.loanBalance,
    netIncome,
    taxIncome,
    tradeIncome,
    upkeepCost: Math.round(upkeepCost),
    loanInterest,
    population,
    commercialJobs,
    industrialJobs,
    farmOutput,
    happiness,
    trafficEfficiency,
    logisticsEfficiency,
    transitShare,
    metroRiders,
    railRiders,
    roadCommuters,
    freightByRoad,
    freightByRail,
    powerCapacity,
    powerDemand: Math.round(powerDemand),
    waterCapacity,
    waterDemand: Math.round(waterDemand),
    educationIndex,
    healthIndex,
    safetyIndex,
    environmentIndex,
    demandR,
    demandC,
    demandI,
    portCount: ports.length,
    airportCount: airports.length,
    activeFires,
    bottlenecks: bottlenecks.slice(0, 6),
    missions,
    cityRating,
  };

  return {
    stats,
    paths: {
      roadPaths,
      freightPaths,
      emergencyPaths,
      railPaths,
      metroPaths,
      portCoords: ports.map((p) => ({ x: p.x, z: p.z })),
      airportCoords: airports.map((a) => ({ x: a.x, z: a.z })),
    },
    newMissionsUnlocked,
  };
}

function getLocalRoadCongestion(grid: TileData[][], x: number, z: number): number {
  let maxC = 0;
  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (!inBounds(x + dx, z + dz)) continue;
      const t = grid[z + dz][x + dx];
      if (isRoadTile(t) && t.congestion > maxC) maxC = t.congestion;
    }
  }
  return maxC;
}

function traceComponentPath(
  grid: TileData[][],
  sx: number,
  sz: number,
  tx: number,
  tz: number,
  passable: (t: TileData) => boolean
): Array<{ x: number; z: number }> | null {
  const sk = key(sx, sz);
  const tk = key(tx, tz);
  const parent = new Int16Array(GRID_SIZE * GRID_SIZE).fill(-1);
  const visited = new Uint8Array(GRID_SIZE * GRID_SIZE);
  const q: number[] = [sk];
  visited[sk] = 1;
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    if (cur === tk) {
      const path: Array<{ x: number; z: number }> = [];
      let c = tk;
      while (c !== -1) {
        path.push({ x: c % GRID_SIZE, z: (c / GRID_SIZE) | 0 });
        c = parent[c];
      }
      path.reverse();
      return path;
    }
    const cx = cur % GRID_SIZE;
    const cz = (cur / GRID_SIZE) | 0;
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (!inBounds(nx, nz)) continue;
      const nk = key(nx, nz);
      if (visited[nk] || !passable(grid[nz][nx])) continue;
      visited[nk] = 1;
      parent[nk] = cur;
      q.push(nk);
    }
  }
  return null;
}

export function createInitialStats(treasury = 4800): CityStats {
  return {
    day: 1,
    treasury,
    loanBalance: 0,
    netIncome: 0,
    taxIncome: 0,
    tradeIncome: 0,
    upkeepCost: 0,
    loanInterest: 0,
    population: 0,
    commercialJobs: 0,
    industrialJobs: 0,
    farmOutput: 0,
    happiness: 75,
    trafficEfficiency: 95,
    logisticsEfficiency: 80,
    transitShare: 0,
    metroRiders: 0,
    railRiders: 0,
    roadCommuters: 0,
    freightByRoad: 0,
    freightByRail: 0,
    powerCapacity: 140,
    powerDemand: 20,
    waterCapacity: 90,
    waterDemand: 18,
    educationIndex: 40,
    healthIndex: 45,
    safetyIndex: 40,
    environmentIndex: 85,
    demandR: 60,
    demandC: 45,
    demandI: 40,
    portCount: 0,
    airportCount: 0,
    activeFires: 0,
    bottlenecks: [],
    missions: [],
    cityRating: 'B Growing Town',
  };
}
