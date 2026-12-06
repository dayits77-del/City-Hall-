import { createEmptyTile, GRID_SIZE } from './mapGen';
import { CitySaveState, GameMode, TaxRates, TileData } from './types';

const STORAGE_KEY = 'urbanist_peak_autosave_v2';
const LEGACY_KEY = 'urbanist_peak_autosave_v1';

export function serializeCity(
  grid: TileData[][],
  name: string,
  mode: GameMode,
  seed: number,
  day: number,
  treasury: number,
  loanBalance: number,
  taxRates: TaxRates,
  completedMissions: string[]
): CitySaveState {
  const tiles: CitySaveState['tiles'] = [];
  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const t = grid[z][x];
      tiles.push({
        x: t.x,
        z: t.z,
        terrain: t.terrain,
        elevation: t.elevation,
        structure: t.structure,
        tier: t.tier,
        variant: t.variant,
        isAnchor: t.isAnchor,
        anchorX: t.anchorX,
        anchorZ: t.anchorZ,
        hasMetro: t.hasMetro,
        hasWaterPipe: t.hasWaterPipe,
        hasRail: t.hasRail,
      });
    }
  }
  return {
    version: 2,
    name,
    mode,
    size: GRID_SIZE,
    seed,
    day,
    treasury,
    loanBalance,
    taxRates,
    completedMissions,
    tiles,
  };
}

export function deserializeCity(save: Partial<CitySaveState>): TileData[][] | null {
  if (!save || (save.version !== 1 && save.version !== 2) || save.size !== GRID_SIZE || !Array.isArray(save.tiles)) {
    return null;
  }
  const grid: TileData[][] = Array.from({ length: GRID_SIZE }, (_, z) =>
    Array.from({ length: GRID_SIZE }, (_, x) => createEmptyTile(x, z, 'grass', 0.08, 0))
  );
  for (const item of save.tiles) {
    if (item.x < 0 || item.x >= GRID_SIZE || item.z < 0 || item.z >= GRID_SIZE) continue;
    const t = createEmptyTile(item.x, item.z, item.terrain, item.elevation, item.variant);
    t.structure = item.structure;
    t.tier = item.tier;
    t.isAnchor = item.isAnchor;
    t.anchorX = item.anchorX;
    t.anchorZ = item.anchorZ;
    t.hasMetro = Boolean(item.hasMetro);
    t.hasWaterPipe = Boolean((item as { hasWaterPipe?: boolean }).hasWaterPipe);
    t.hasRail = Boolean(item.hasRail);
    grid[item.z][item.x] = t;
  }
  return grid;
}

export function saveCityOffline(save: CitySaveState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function loadCityOffline(): Partial<CitySaveState> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<CitySaveState>;
  } catch {
    return null;
  }
}
