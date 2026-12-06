import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TOOL_MAP } from '../sim/catalog';
import { GRID_SIZE } from '../sim/mapGen';
import {
  ActiveNetworkPaths,
  checkPlacement,
  isRailTile,
  isRoadTile,
  isWaterPipeNode,
} from '../sim/simulation';
import {
  GraphicsQuality,
  OverlayMode,
  TileData,
  TimeOfDayMode,
  ToolId,
  WeatherType,
} from '../sim/types';
import { createMaterialPalette, MaterialPalette } from './materials';
import {
  buildAgriculture,
  buildAirport,
  buildCommercial,
  buildFireBeacon,
  buildFireStation,
  buildHillPeak,
  buildHospital,
  buildIndustry,
  buildMetroStation,
  buildMetroTunnelSegment,
  buildPark,
  buildPoliceStation,
  buildPort,
  buildPowerPlant,
  buildRailTrack,
  buildRecycling,
  buildResidential,
  buildRoadMesh,
  buildSchool,
  buildStadium,
  buildTrainStation,
  buildTreeGroup,
  buildVehicle,
  buildWaterPipeSegment,
  buildWaterPlant,
  buildWaterTower,
  TILE_SIZE,
} from './models';

export interface SceneCallbacks {
  onTileTap: (x: number, z: number) => void;
  onTileHover: (x: number, z: number | null) => void;
}

interface ActiveAgent {
  mesh: THREE.Group;
  path: Array<{ x: number; z: number }>;
  progress: number;
  speed: number;
  kind: 'car' | 'truck' | 'bus' | 'police' | 'fire' | 'ambulance' | 'train' | 'metro';
}

interface AirSeaAgent {
  mesh: THREE.Group;
  cx: number;
  cz: number;
  phase: number;
  speed: number;
  kind: 'ship' | 'plane';
}

const WORLD_SPAN = GRID_SIZE * TILE_SIZE;
const HALF_WORLD = WORLD_SPAN * 0.5;
const _vec3 = new THREE.Vector3();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _targetSky = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class CitySceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private mats: MaterialPalette;
  private isSoftwareGl: boolean;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private terrainGroup = new THREE.Group();
  private roadsGroup = new THREE.Group();
  private buildingsGroup = new THREE.Group();
  private metroGroup = new THREE.Group();
  private waterGroup = new THREE.Group();
  private coverageGroup = new THREE.Group();
  private vehiclesGroup = new THREE.Group();
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private ghostCursor = new THREE.Group();
  private ghostMesh: THREE.Mesh;
  private ghostMat: THREE.MeshBasicMaterial;
  private xrayGhostMat: THREE.MeshStandardMaterial;

  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  private turbineRotors: THREE.Object3D[] = [];
  private agents: ActiveAgent[] = [];
  private airSeaAgents: AirSeaAgent[] = [];
  private currentGrid: TileData[][] | null = null;
  private currentOverlay: OverlayMode = 'standard';
  private currentTool: ToolId = 'road';
  private currentTreasury = 4800;
  private currentSandbox = false;
  private currentNavMode: 'build' | 'pan' = 'build';
  private currentWeather: WeatherType = 'sunny';
  private currentTimeMode: TimeOfDayMode = 'auto';
  private currentQuality: GraphicsQuality = 'high';
  private simDayPhase = 0;
  private callbacks: SceneCallbacks;

  private targetCenter = new THREE.Vector3(0, 0, 0);
  private desiredCenter = new THREE.Vector3(0, 0, 0);
  private zoomLevel = 1.15;
  private desiredZoom = 1.15;
  private azimuthStep = 0;
  private currentAzimuth = Math.PI / 4;
  private desiredAzimuth = Math.PI / 4;

  private activePointers = new Map<number, { x: number; y: number }>();
  private gestureMode: 'none' | 'pan' | 'paint' | 'pinch' = 'none';
  private lastPanPos = { x: 0, y: 0 };
  private lastPinchDist = 0;
  private lastPinchMid = { x: 0, y: 0 };
  private lastPaintedTile = '';
  private downScreenPos = { x: 0, y: 0 };
  private hoveredTile: { x: number; z: number } | null = null;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdbeafe);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xdbeafe, 0.0042);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const aspect = w / h;
    const frustum = 28;
    this.camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      280
    );
    this.renderer.setSize(w, h);
    this.updateCameraTransform();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x475569, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4e0, 1.75);
    this.keyLight.position.set(36, 54, 28);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -45;
    this.keyLight.shadow.camera.right = 45;
    this.keyLight.shadow.camera.top = 45;
    this.keyLight.shadow.camera.bottom = -45;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 140;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    this.rimLight.position.set(-34, 24, -30);
    this.scene.add(this.rimLight);

    this.mats = createMaterialPalette();

    const seaSkirt = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), this.mats.water);
    seaSkirt.rotation.x = -Math.PI / 2;
    seaSkirt.position.y = -0.36;
    seaSkirt.receiveShadow = true;
    this.scene.add(seaSkirt);

    const bedrock = new THREE.Mesh(
      new THREE.BoxGeometry(WORLD_SPAN + 0.4, 0.9, WORLD_SPAN + 0.4),
      this.mats.darkSteel
    );
    bedrock.position.set(0, -0.58, 0);
    this.scene.add(bedrock);

    this.scene.add(this.terrainGroup);
    this.scene.add(this.roadsGroup);
    this.scene.add(this.buildingsGroup);
    this.scene.add(this.metroGroup);
    this.scene.add(this.waterGroup);
    this.scene.add(this.coverageGroup);
    this.scene.add(this.vehiclesGroup);

    // Rain particle system
    const rainCount = 480;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * WORLD_SPAN * 1.1;
      this.rainPositions[i * 3 + 1] = Math.random() * 24;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * WORLD_SPAN * 1.1;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.24,
      transparent: true,
      opacity: 0.65,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    this.ghostMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.ghostMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.35, 1), this.ghostMat);
    this.ghostCursor.add(this.ghostMesh);
    this.ghostCursor.visible = false;
    this.scene.add(this.ghostCursor);

    this.xrayGhostMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      roughness: 0.8,
    });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private tileToWorld(tx: number, tz: number): { wx: number; wz: number } {
    return {
      wx: (tx + 0.5) * TILE_SIZE - HALF_WORLD,
      wz: (tz + 0.5) * TILE_SIZE - HALF_WORLD,
    };
  }

  private worldToTile(wx: number, wz: number): { x: number; z: number } | null {
    const tx = Math.floor((wx + HALF_WORLD) / TILE_SIZE);
    const tz = Math.floor((wz + HALF_WORLD) / TILE_SIZE);
    if (tx < 0 || tx >= GRID_SIZE || tz < 0 || tz >= GRID_SIZE) return null;
    return { x: tx, z: tz };
  }

  private updateCameraTransform() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    const frustum = 30 / this.zoomLevel;
    this.camera.left = (-frustum * aspect) / 2;
    this.camera.right = (frustum * aspect) / 2;
    this.camera.top = frustum / 2;
    this.camera.bottom = -frustum / 2;
    this.camera.updateProjectionMatrix();

    const dist = 68;
    const pitch = 0.72;
    this.camera.position.set(
      this.targetCenter.x + Math.cos(this.currentAzimuth) * dist * Math.cos(pitch),
      this.targetCenter.y + dist * Math.sin(pitch),
      this.targetCenter.z + Math.sin(this.currentAzimuth) * dist * Math.cos(pitch)
    );
    this.camera.lookAt(this.targetCenter);
  }

  public rotateCamera(dir: 1 | -1) {
    this.azimuthStep += dir;
    this.desiredAzimuth = Math.PI / 4 + this.azimuthStep * (Math.PI / 2);
  }

  public zoomBy(factor: number) {
    this.desiredZoom = THREE.MathUtils.clamp(this.desiredZoom * factor, 0.55, 3.2);
  }

  public focusTile(x: number, z: number) {
    const { wx, wz } = this.tileToWorld(x, z);
    this.desiredCenter.set(wx, 0, wz);
    this.desiredZoom = Math.max(this.desiredZoom, 1.45);
  }

  public setEnvironment(
    weather: WeatherType,
    timeMode: TimeOfDayMode,
    quality: GraphicsQuality,
    day: number
  ) {
    this.currentWeather = weather;
    this.currentTimeMode = timeMode;
    this.simDayPhase = (day % 24) / 24;

    if (this.currentQuality !== quality) {
      this.currentQuality = quality;
      const low = quality === 'low' || this.isSoftwareGl;
      this.renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = !low;
    }

    this.rainPoints.visible = weather === 'rain' || weather === 'storm';
  }

  public setInteractionState(
    tool: ToolId,
    overlay: OverlayMode,
    navMode: 'build' | 'pan',
    treasury: number,
    sandboxMode: boolean
  ) {
    const overlayChanged = this.currentOverlay !== overlay;
    this.currentTool = tool;
    this.currentOverlay = overlay;
    this.currentNavMode = navMode;
    this.currentTreasury = treasury;
    this.currentSandbox = sandboxMode;
    if (overlayChanged && this.currentGrid) {
      this.syncGrid(this.currentGrid, overlay);
    }
    this.updateGhostPreview();
  }

  public syncGrid(grid: TileData[][], overlay: OverlayMode = this.currentOverlay) {
    this.currentGrid = grid;
    this.currentOverlay = overlay;
    this.turbineRotors = [];

    this.terrainGroup.clear();
    this.roadsGroup.clear();
    this.buildingsGroup.clear();
    this.metroGroup.clear();
    this.waterGroup.clear();
    this.coverageGroup.clear();

    const tileGeo = new THREE.BoxGeometry(TILE_SIZE, 0.24, TILE_SIZE);
    const isUnderground = overlay === 'underground';
    const isWaterView = overlay === 'water';
    const isXray = isUnderground || isWaterView;
    const showTraffic = overlay === 'traffic';
    const showLogistics = overlay === 'logistics';
    const showServices = overlay === 'services';

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = grid[z][x];
        const { wx, wz } = this.tileToWorld(x, z);

        if (t.terrain !== 'water') {
          let mat =
            t.terrain === 'sand'
              ? this.mats.sand
              : t.terrain === 'hill'
              ? this.mats.hill
              : (x + z) % 2 === 0
              ? this.mats.grass
              : this.mats.grassAlt;

          if (isXray) {
            mat = isWaterView && t.watered ? this.mats.glassBlue : this.xrayGhostMat;
          }

          const ground = new THREE.Mesh(tileGeo, mat);
          ground.position.set(wx, -0.1, wz);
          ground.receiveShadow = !isXray;
          this.terrainGroup.add(ground);
        }

        if (t.terrain === 'hill') {
          const hill = buildHillPeak(this.mats, t.elevation, t.variant);
          hill.position.set(wx, 0.02, wz);
          this.buildingsGroup.add(hill);
        } else if (t.terrain === 'forest' && t.structure === 'none' && !t.hasRail) {
          const trees = buildTreeGroup(this.mats, t.variant);
          trees.position.set(wx, 0.02, wz);
          this.buildingsGroup.add(trees);
        }

        if (isRoadTile(t)) {
          const neighbors = {
            n: z > 0 && isRoadTile(grid[z - 1][x]),
            s: z < GRID_SIZE - 1 && isRoadTile(grid[z + 1][x]),
            e: x < GRID_SIZE - 1 && isRoadTile(grid[z][x + 1]),
            w: x > 0 && isRoadTile(grid[z][x - 1]),
          };
          const road = buildRoadMesh(this.mats, t, neighbors, showTraffic);
          road.position.set(wx, 0.02, wz);
          this.roadsGroup.add(road);
        }

        if (t.hasRail && t.structure !== 'train_station') {
          const neighbors = {
            n: z > 0 && isRailTile(grid[z - 1][x]),
            s: z < GRID_SIZE - 1 && isRailTile(grid[z + 1][x]),
            e: x < GRID_SIZE - 1 && isRailTile(grid[z][x + 1]),
            w: x > 0 && isRailTile(grid[z][x - 1]),
          };
          const crossing = isRoadTile(t);
          const rail = buildRailTrack(this.mats, neighbors, crossing, t.terrain === 'water' && !crossing);
          rail.position.set(wx, 0.02, wz);
          this.roadsGroup.add(rail);
        }

        if (t.hasMetro) {
          const neighbors = {
            n: z > 0 && grid[z - 1][x].hasMetro,
            s: z < GRID_SIZE - 1 && grid[z + 1][x].hasMetro,
            e: x < GRID_SIZE - 1 && grid[z][x + 1].hasMetro,
            w: x > 0 && grid[z][x - 1].hasMetro,
          };
          const metroMesh = buildMetroTunnelSegment(this.mats, neighbors, t.structure === 'metro_station');
          metroMesh.position.set(wx, 0, wz);
          this.metroGroup.add(metroMesh);
        }

        if (isWaterPipeNode(t)) {
          const neighbors = {
            n: z > 0 && isWaterPipeNode(grid[z - 1][x]),
            s: z < GRID_SIZE - 1 && isWaterPipeNode(grid[z + 1][x]),
            e: x < GRID_SIZE - 1 && isWaterPipeNode(grid[z][x + 1]),
            w: x > 0 && isWaterPipeNode(grid[z][x - 1]),
          };
          const pipeMesh = buildWaterPipeSegment(this.mats, neighbors);
          pipeMesh.position.set(wx, 0, wz);
          this.waterGroup.add(pipeMesh);
        }

        if (t.structure !== 'none' && t.isAnchor) {
          let bGroup: THREE.Group | null = null;
          if (t.structure === 'residential') bGroup = buildResidential(this.mats, Math.max(1, t.tier), t.variant);
          else if (t.structure === 'commercial') bGroup = buildCommercial(this.mats, Math.max(1, t.tier), t.variant);
          else if (t.structure === 'industry') bGroup = buildIndustry(this.mats, Math.max(1, t.tier));
          else if (t.structure === 'agriculture') bGroup = buildAgriculture(this.mats, t.variant);
          else if (t.structure === 'park') bGroup = buildPark(this.mats);
          else if (t.structure === 'stadium') bGroup = buildStadium(this.mats);
          else if (t.structure === 'metro_station') bGroup = buildMetroStation(this.mats);
          else if (t.structure === 'train_station') bGroup = buildTrainStation(this.mats);
          else if (t.structure === 'power') {
            const p = buildPowerPlant(this.mats);
            bGroup = p.group;
            this.turbineRotors.push(...p.rotors);
          } else if (t.structure === 'water_tower') bGroup = buildWaterTower(this.mats);
          else if (t.structure === 'water_plant') bGroup = buildWaterPlant(this.mats);
          else if (t.structure === 'police') bGroup = buildPoliceStation(this.mats);
          else if (t.structure === 'fire_station') bGroup = buildFireStation(this.mats);
          else if (t.structure === 'hospital') bGroup = buildHospital(this.mats);
          else if (t.structure === 'school') bGroup = buildSchool(this.mats);
          else if (t.structure === 'recycling') bGroup = buildRecycling(this.mats);
          else if (t.structure === 'port') bGroup = buildPort(this.mats);
          else if (t.structure === 'airport') bGroup = buildAirport(this.mats);

          if (bGroup) {
            bGroup.position.set(wx, 0.02, wz);
            this.buildingsGroup.add(bGroup);
          }
        }

        if (t.onFire) {
          const fire = buildFireBeacon(this.mats);
          fire.position.set(wx, 0.1, wz);
          this.buildingsGroup.add(fire);
        }

        if (showLogistics) {
          if (t.structure === 'metro_station') this.addCoverageRing(wx, wz, 4 * TILE_SIZE, 0x06b6d4);
          else if (t.structure === 'train_station' && t.isAnchor) this.addCoverageRing(wx + TILE_SIZE * 0.5, wz, 5 * TILE_SIZE, 0xa855f7);
          else if ((t.structure === 'port' || t.structure === 'airport') && t.isAnchor) this.addCoverageRing(wx + TILE_SIZE, wz + TILE_SIZE * 0.5, 6 * TILE_SIZE, 0xf59e0b);
        }

        if (showServices) {
          if (t.structure === 'police') this.addCoverageRing(wx, wz, 7 * TILE_SIZE, 0x3b82f6);
          else if (t.structure === 'fire_station') this.addCoverageRing(wx, wz, 7 * TILE_SIZE, 0xef4444);
          else if (t.structure === 'hospital' && t.isAnchor) this.addCoverageRing(wx + TILE_SIZE * 0.5, wz, 8 * TILE_SIZE, 0xf43f5e);
          else if (t.structure === 'school' && t.isAnchor) this.addCoverageRing(wx + TILE_SIZE * 0.5, wz, 8 * TILE_SIZE, 0x8b5cf6);
          else if (t.structure === 'recycling') this.addCoverageRing(wx, wz, 6 * TILE_SIZE, 0x10b981);
        }
      }
    }

    if (isXray) {
      this.buildingsGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).material = this.xrayGhostMat;
        }
      });
      this.roadsGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).material = this.xrayGhostMat;
        }
      });
    }

    this.metroGroup.visible = isUnderground;
    this.waterGroup.visible = isWaterView;
    this.coverageGroup.visible = showLogistics || showServices;
  }

  private addCoverageRing(wx: number, wz: number, radius: number, colorHex: number) {
    const ringGeo = new THREE.RingGeometry(radius - 0.16, radius, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(wx, 0.16, wz);
    this.coverageGroup.add(ring);
  }

  public syncActivePaths(paths: ActiveNetworkPaths) {
    this.vehiclesGroup.clear();
    this.agents = [];
    this.airSeaAgents = [];

    const maxMult = this.currentQuality === 'low' ? 0.5 : 1.0;

    const spawnList = (
      list: Array<Array<{ x: number; z: number }>>,
      kind: ActiveAgent['kind'],
      maxAgents: number,
      baseSpeed: number
    ) => {
      if (list.length === 0) return;
      const cap = Math.max(1, Math.round(maxAgents * maxMult));
      for (let i = 0; i < Math.min(cap, list.length * 2); i++) {
        const path = list[i % list.length];
        if (path.length < 2) continue;
        const k = kind === 'car' && i % 5 === 0 ? 'bus' : kind;
        const mesh = buildVehicle(this.mats, k);
        if (kind === 'metro') mesh.position.y = -0.55;
        this.vehiclesGroup.add(mesh);
        this.agents.push({
          mesh,
          path,
          progress: ((i * 0.37) % 1) * (path.length - 1),
          speed: baseSpeed * (0.85 + (i % 3) * 0.12),
          kind: k,
        });
      }
    };

    spawnList(paths.roadPaths, 'car', 24, 2.2);
    spawnList(paths.freightPaths, 'truck', 14, 1.65);
    spawnList(paths.railPaths, 'train', 6, 3.1);
    spawnList(paths.metroPaths, 'metro', 8, 3.8);

    // Emergency service vehicles
    for (let i = 0; i < paths.emergencyPaths.length; i++) {
      const ep = paths.emergencyPaths[i];
      const mesh = buildVehicle(this.mats, ep.kind);
      this.vehiclesGroup.add(mesh);
      this.agents.push({
        mesh,
        path: ep.path,
        progress: (i * 0.4) % Math.max(1, ep.path.length - 1),
        speed: 2.75,
        kind: ep.kind,
      });
    }

    for (let i = 0; i < paths.portCoords.length; i++) {
      const p = paths.portCoords[i];
      const { wx, wz } = this.tileToWorld(p.x + 1, p.z + 1);
      const ship = buildVehicle(this.mats, 'ship');
      this.vehiclesGroup.add(ship);
      this.airSeaAgents.push({ mesh: ship, cx: wx, cz: wz, phase: i * 1.9, speed: 0.25, kind: 'ship' });
    }

    for (let i = 0; i < paths.airportCoords.length; i++) {
      const a = paths.airportCoords[i];
      const { wx, wz } = this.tileToWorld(a.x + 1.5, a.z + 0.5);
      const plane = buildVehicle(this.mats, 'plane');
      this.vehiclesGroup.add(plane);
      this.airSeaAgents.push({ mesh: plane, cx: wx, cz: wz, phase: i * 2.4, speed: 0.42, kind: 'plane' });
    }
  }

  private updateGhostPreview() {
    if (!this.hoveredTile || !this.currentGrid || this.currentNavMode === 'pan' || this.currentTool === 'inspect') {
      this.ghostCursor.visible = false;
      return;
    }

    const { x, z } = this.hoveredTile;
    const def = TOOL_MAP[this.currentTool];
    const [w, h] = def.footprint;
    const check = checkPlacement(
      this.currentGrid,
      x,
      z,
      this.currentTool,
      this.currentTreasury,
      this.currentOverlay,
      this.currentSandbox
    );

    const { wx, wz } = this.tileToWorld(x, z);
    this.ghostMesh.scale.set(w * TILE_SIZE * 0.94, 0.35, h * TILE_SIZE * 0.94);
    this.ghostCursor.position.set(
      wx + ((w - 1) * TILE_SIZE) / 2,
      this.currentTool === 'metro_tunnel' ? -0.35 : this.currentTool === 'water_pipe' ? -0.22 : 0.2,
      wz + ((h - 1) * TILE_SIZE) / 2
    );
    this.ghostMat.color.setHex(check.valid ? 0x10b981 : 0xef4444);
    this.ghostCursor.visible = true;
  }

  private raycastTile(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.groundPlane, _vec3)) {
      return this.worldToTile(_vec3.x, _vec3.z);
    }
    return null;
  }

  private panByScreenDelta(dx: number, dy: number) {
    const h = Math.max(1, this.container.clientHeight);
    const frustum = 30 / this.zoomLevel;
    const worldPerPixel = frustum / h;
    const cosA = Math.cos(this.currentAzimuth);
    const sinA = Math.sin(this.currentAzimuth);
    const moveX = (-dx * sinA + dy * cosA * 1.25) * worldPerPixel;
    const moveZ = (dx * cosA + dy * sinA * 1.25) * worldPerPixel;
    this.desiredCenter.x = THREE.MathUtils.clamp(this.desiredCenter.x + moveX, -HALF_WORLD, HALF_WORLD);
    this.desiredCenter.z = THREE.MathUtils.clamp(this.desiredCenter.z + moveZ, -HALF_WORLD, HALF_WORLD);
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      dom.setPointerCapture(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        this.gestureMode = 'pinch';
        const pts = Array.from(this.activePointers.values());
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.lastPinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        return;
      }

      this.downScreenPos = { x: e.clientX, y: e.clientY };
      this.lastPanPos = { x: e.clientX, y: e.clientY };

      const forcePan = e.button === 1 || e.button === 2 || e.shiftKey || this.currentNavMode === 'pan' || this.currentTool === 'inspect';
      if (forcePan) {
        this.gestureMode = 'pan';
      } else {
        const def = TOOL_MAP[this.currentTool];
        this.gestureMode = def.dragPaint ? 'paint' : 'none';
        if (def.dragPaint) {
          const hit = this.raycastTile(e.clientX, e.clientY);
          if (hit) {
            this.lastPaintedTile = `${hit.x},${hit.z}`;
            this.callbacks.onTileTap(hit.x, hit.z);
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        if (this.lastPinchDist > 10) this.zoomBy(dist / this.lastPinchDist);
        this.panByScreenDelta(mid.x - this.lastPinchMid.x, mid.y - this.lastPinchMid.y);
        this.lastPinchDist = dist;
        this.lastPinchMid = mid;
        return;
      }

      if (this.gestureMode === 'pan' && this.activePointers.size === 1) {
        this.panByScreenDelta(e.clientX - this.lastPanPos.x, e.clientY - this.lastPanPos.y);
        this.lastPanPos = { x: e.clientX, y: e.clientY };
        return;
      }

      const hit = this.raycastTile(e.clientX, e.clientY);
      this.hoveredTile = hit;
      this.callbacks.onTileHover(hit ? hit.x : -1, hit ? hit.z : null);
      this.updateGhostPreview();

      if (this.gestureMode === 'paint' && hit && this.activePointers.size === 1) {
        const keyStr = `${hit.x},${hit.z}`;
        if (keyStr !== this.lastPaintedTile) {
          this.lastPaintedTile = keyStr;
          this.callbacks.onTileTap(hit.x, hit.z);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasSingleTap =
        this.activePointers.size === 1 &&
        this.gestureMode !== 'pinch' &&
        Math.hypot(e.clientX - this.downScreenPos.x, e.clientY - this.downScreenPos.y) < 10;

      this.activePointers.delete(e.pointerId);

      if (wasSingleTap && this.gestureMode !== 'paint') {
        const hit = this.raycastTile(e.clientX, e.clientY);
        if (hit) this.callbacks.onTileTap(hit.x, hit.z);
      }

      if (this.activePointers.size === 0) {
        this.gestureMode = 'none';
        this.lastPaintedTile = '';
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.zoomBy(e.deltaY < 0 ? 1.1 : 0.91);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.renderer.setSize(w, h);
      this.updateCameraTransform();
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('resize', onResize);

    this.cleanupListeners = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupListeners: () => void = () => {};

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.targetCenter.x = THREE.MathUtils.damp(this.targetCenter.x, this.desiredCenter.x, 10, dt);
      this.targetCenter.z = THREE.MathUtils.damp(this.targetCenter.z, this.desiredCenter.z, 10, dt);
      this.zoomLevel = THREE.MathUtils.damp(this.zoomLevel, this.desiredZoom, 10, dt);
      this.currentAzimuth = THREE.MathUtils.damp(this.currentAzimuth, this.desiredAzimuth, 11, dt);
      this.updateCameraTransform();

      // Day/Night & Weather Atmosphere transition
      const isNight =
        this.currentTimeMode === 'night' ||
        (this.currentTimeMode === 'auto' && this.simDayPhase >= 0.72);
      const isFoggy = this.currentWeather === 'fog';
      const isStormy = this.currentWeather === 'rain' || this.currentWeather === 'storm';

      if (isNight) _targetSky.setHex(0x0f172a);
      else if (isStormy) _targetSky.setHex(0x64748b);
      else if (isFoggy) _targetSky.setHex(0xcbd5e1);
      else _targetSky.setHex(0xdbeafe);

      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.lerp(_targetSky, Math.min(1, dt * 3));
      }
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.copy(this.scene.background as THREE.Color);
        const targetDensity = isFoggy ? 0.012 : isStormy ? 0.0075 : 0.0042;
        this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, targetDensity, 4, dt);
      }

      const targetKeyInt = isNight ? 0.45 : isStormy ? 0.95 : 1.75;
      const targetHemiInt = isNight ? 0.35 : isStormy ? 0.65 : 0.85;
      const targetWinGlow = isNight ? 1.45 : 0.0;
      this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, targetKeyInt, 4, dt);
      this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, targetHemiInt, 4, dt);
      this.mats.litWindow.emissiveIntensity = THREE.MathUtils.damp(
        this.mats.litWindow.emissiveIntensity,
        targetWinGlow,
        4,
        dt
      );

      // Rain animation
      if (this.rainPoints.visible) {
        const dropSpeed = this.currentWeather === 'storm' ? 28 : 18;
        for (let i = 0; i < this.rainPositions.length; i += 3) {
          this.rainPositions[i + 1] -= dt * dropSpeed;
          this.rainPositions[i] -= dt * 3.5;
          if (this.rainPositions[i + 1] < 0) {
            this.rainPositions[i + 1] = 24;
            this.rainPositions[i] = (Math.random() - 0.5) * WORLD_SPAN * 1.1;
          }
        }
        this.rainPoints.geometry.attributes.position.needsUpdate = true;
      }

      for (const rotor of this.turbineRotors) {
        rotor.rotation.z -= dt * 2.6;
      }

      for (const ag of this.agents) {
        const len = ag.path.length;
        if (len < 2) continue;
        const idx = Math.floor(ag.progress) % (len - 1);
        const frac = ag.progress - Math.floor(ag.progress);
        const currNode = ag.path[idx];
        const nextNode = ag.path[idx + 1];

        let speedMult = 1;
        if (ag.kind !== 'train' && ag.kind !== 'metro' && this.currentGrid) {
          const cong = this.currentGrid[currNode.z][currNode.x].congestion;
          speedMult = cong > 1.0 ? 0.35 : cong > 0.65 ? 0.62 : 1.0;
        }

        ag.progress += dt * ag.speed * speedMult;
        if (ag.progress >= len - 1) ag.progress = 0;

        const pA = this.tileToWorld(currNode.x, currNode.z);
        const pB = this.tileToWorld(nextNode.x, nextNode.z);
        const baseY =
          ag.kind === 'metro'
            ? -0.55
            : this.currentGrid && this.currentGrid[currNode.z][currNode.x].terrain === 'water'
            ? 0.17
            : 0.08;
        _vA.set(pA.wx, baseY, pA.wz);
        _vB.set(pB.wx, baseY, pB.wz);

        const dx = pB.wx - pA.wx;
        const dz = pB.wz - pA.wz;
        const mag = Math.hypot(dx, dz) || 1;
        const laneOffset = ag.kind === 'train' || ag.kind === 'metro' ? 0 : 0.24;
        const nx = (-dz / mag) * laneOffset;
        const nz = (dx / mag) * laneOffset;

        ag.mesh.position.set(
          THREE.MathUtils.lerp(_vA.x, _vB.x, frac) + nx,
          baseY,
          THREE.MathUtils.lerp(_vA.z, _vB.z, frac) + nz
        );
        ag.mesh.rotation.y = Math.atan2(dx, dz);
      }

      for (const as of this.airSeaAgents) {
        as.phase += dt * as.speed;
        if (as.kind === 'ship') {
          const sx = as.cx + Math.sin(as.phase) * 9.5;
          const sz = as.cz + 4.2 + Math.cos(as.phase * 0.5) * 3.5;
          const vx = Math.cos(as.phase) * 9.5 * as.speed;
          const vz = -Math.sin(as.phase * 0.5) * 3.5 * 0.5 * as.speed;
          as.mesh.position.set(sx, -0.24, sz);
          as.mesh.rotation.y = Math.atan2(vx, vz);
        } else {
          const radiusX = 18;
          const radiusZ = 10;
          const px = as.cx + Math.cos(as.phase) * radiusX;
          const pz = as.cz + Math.sin(as.phase) * radiusZ;
          const alt = 3.2 + Math.sin(as.phase) * 2.2 + 2.4;
          const vx = -Math.sin(as.phase) * radiusX;
          const vz = Math.cos(as.phase) * radiusZ;
          as.mesh.position.set(px, alt, pz);
          as.mesh.rotation.y = Math.atan2(vx, vz);
          as.mesh.rotation.z = -0.24;
        }
      }

      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };

    if (this.isSoftwareGl) this.afterDraw(tick);
    else this.frameId = requestAnimationFrame(tick);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.mats.dispose();
    this.ghostMat.dispose();
    this.xrayGhostMat.dispose();
    this.rainPoints.geometry.dispose();
    (this.rainPoints.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
