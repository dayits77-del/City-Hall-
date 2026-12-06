export type TerrainType = 'water' | 'sand' | 'grass' | 'forest' | 'hill';

export type GameMode = 'career' | 'sandbox' | 'challenge';
export type WeatherType = 'sunny' | 'rain' | 'storm' | 'fog';
export type TimeOfDayMode = 'auto' | 'day' | 'night';
export type GraphicsQuality = 'high' | 'low';

export type StructureType =
  | 'none'
  | 'dirt_road'
  | 'road'
  | 'avenue'
  | 'highway'
  | 'rail'
  | 'train_station'
  | 'metro_station'
  | 'residential'
  | 'commercial'
  | 'industry'
  | 'agriculture'
  | 'park'
  | 'stadium'
  | 'power'
  | 'water_tower'
  | 'water_plant'
  | 'police'
  | 'fire_station'
  | 'hospital'
  | 'school'
  | 'recycling'
  | 'port'
  | 'airport';

export type ToolId =
  | 'inspect'
  | 'bulldoze'
  | 'dirt_road'
  | 'road'
  | 'avenue'
  | 'highway'
  | 'rail'
  | 'train_station'
  | 'metro_tunnel'
  | 'metro_station'
  | 'water_pipe'
  | 'residential'
  | 'commercial'
  | 'industry'
  | 'agriculture'
  | 'park'
  | 'stadium'
  | 'power'
  | 'water_tower'
  | 'water_plant'
  | 'police'
  | 'fire_station'
  | 'hospital'
  | 'school'
  | 'recycling'
  | 'port'
  | 'airport'
  | 'terrain_water'
  | 'terrain_grass'
  | 'terrain_sand'
  | 'terrain_forest'
  | 'terrain_hill';

export type OverlayMode =
  | 'standard'
  | 'traffic'
  | 'logistics'
  | 'underground'
  | 'water'
  | 'services';

export interface TileData {
  x: number;
  z: number;
  terrain: TerrainType;
  elevation: number;
  structure: StructureType;
  tier: 0 | 1 | 2 | 3;
  variant: number;
  isAnchor: boolean;
  anchorX: number;
  anchorZ: number;
  /** Underground metro tunnel layer */
  hasMetro: boolean;
  /** Underground water pipe layer (roads carry pipes automatically) */
  hasWaterPipe: boolean;
  /** Surface rail track (can cross roads/avenues or bridge over water) */
  hasRail: boolean;
  /** Active fire disaster state */
  onFire: boolean;
  /** Real-time simulation metrics per tile */
  roadLoad: number;
  roadCapacity: number;
  congestion: number;
  landValue: number;
  powered: boolean;
  watered: boolean;
  roadAccess: boolean;
  metroAccess: boolean;
  railAccess: boolean;
  safetyScore: number; // Police + Fire 0..100
  healthScore: number; // Hospital 0..100
  educationScore: number; // School 0..100
  pollution: number; // 0..100
  freightSupplied: number;
  population: number;
  jobs: number;
}

export interface BottleneckSpot {
  x: number;
  z: number;
  congestion: number;
  load: number;
  capacity: number;
}

export interface TaxRates {
  residential: number; // 5..18%
  commercial: number;
  industrial: number;
}

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  reward: number;
  completed: boolean;
  progressText: string;
}

export interface CityStats {
  day: number;
  treasury: number;
  loanBalance: number;
  netIncome: number;
  taxIncome: number;
  tradeIncome: number;
  upkeepCost: number;
  loanInterest: number;
  population: number;
  commercialJobs: number;
  industrialJobs: number;
  farmOutput: number;
  happiness: number;
  trafficEfficiency: number;
  logisticsEfficiency: number;
  transitShare: number;
  metroRiders: number;
  railRiders: number;
  roadCommuters: number;
  freightByRoad: number;
  freightByRail: number;
  powerCapacity: number;
  powerDemand: number;
  waterCapacity: number;
  waterDemand: number;
  educationIndex: number;
  healthIndex: number;
  safetyIndex: number;
  environmentIndex: number;
  demandR: number;
  demandC: number;
  demandI: number;
  portCount: number;
  airportCount: number;
  activeFires: number;
  bottlenecks: BottleneckSpot[];
  missions: MissionItem[];
  cityRating: string;
}

export interface CitySaveState {
  version: number;
  name: string;
  mode: GameMode;
  size: number;
  seed: number;
  day: number;
  treasury: number;
  loanBalance: number;
  taxRates: TaxRates;
  completedMissions: string[];
  tiles: Array<{
    x: number;
    z: number;
    terrain: TerrainType;
    elevation: number;
    structure: StructureType;
    tier: 0 | 1 | 2 | 3;
    variant: number;
    isAnchor: boolean;
    anchorX: number;
    anchorZ: number;
    hasMetro: boolean;
    hasWaterPipe: boolean;
    hasRail: boolean;
  }>;
}
