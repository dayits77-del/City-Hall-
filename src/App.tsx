import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Anchor,
  Building2,
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudLightning,
  CloudRain,
  Coins,
  Droplets,
  Factory,
  FastForward,
  Flame,
  Gauge,
  GraduationCap,
  Hammer,
  Hand,
  HeartPulse,
  Home,
  Layers,
  Menu,
  Minus,
  Mountain,
  Pause,
  Plane,
  Play,
  Plus,
  Recycle,
  RotateCw,
  Search,
  Shield,
  Sparkles,
  Sprout,
  Store,
  Sun,
  TrainFront,
  TramFront,
  Trash2,
  Trees,
  Trophy,
  Waves,
  Waypoints,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { playMissionSound, playPlaceSound } from './audio/sfx';
import { CityMenuModal } from './components/CityMenuModal';
import { EconomyMissionsSheet } from './components/EconomyMissionsSheet';
import { LogisticsSheet } from './components/LogisticsSheet';
import { PWAInstallButton } from './pwa/PWAInstallButton';
import { useOnlineStatus } from './pwa/usePWAInstall';
import { CitySceneController } from './render/cityScene';
import { TOOL_CATALOG, TOOL_MAP, ToolCategory } from './sim/catalog';
import { generateTerrain } from './sim/mapGen';
import {
  applyToolToGrid,
  createInitialStats,
  stepCitySimulation,
} from './sim/simulation';
import {
  deserializeCity,
  loadCityOffline,
  saveCityOffline,
  serializeCity,
} from './sim/storage';
import {
  CitySaveState,
  CityStats,
  GameMode,
  GraphicsQuality,
  OverlayMode,
  TaxRates,
  TileData,
  TimeOfDayMode,
  ToolId,
  WeatherType,
} from './sim/types';

function renderToolIcon(id: ToolId, className = 'w-4 h-4') {
  switch (id) {
    case 'inspect':
      return <Search className={className} />;
    case 'bulldoze':
      return <Trash2 className={className} />;
    case 'residential':
      return <Home className={className} />;
    case 'commercial':
      return <Store className={className} />;
    case 'industry':
      return <Factory className={className} />;
    case 'agriculture':
      return <Sprout className={className} />;
    case 'park':
      return <Trees className={className} />;
    case 'stadium':
      return <Trophy className={className} />;
    case 'dirt_road':
    case 'road':
      return <Waypoints className={className} />;
    case 'avenue':
    case 'highway':
      return <Building2 className={className} />;
    case 'rail':
    case 'train_station':
      return <TrainFront className={className} />;
    case 'metro_tunnel':
    case 'metro_station':
      return <TramFront className={className} />;
    case 'power':
      return <Zap className={className} />;
    case 'water_tower':
    case 'water_plant':
    case 'water_pipe':
      return <Droplets className={className} />;
    case 'police':
      return <Shield className={className} />;
    case 'fire_station':
      return <Flame className={className} />;
    case 'hospital':
      return <HeartPulse className={className} />;
    case 'school':
      return <GraduationCap className={className} />;
    case 'recycling':
      return <Recycle className={className} />;
    case 'port':
      return <Anchor className={className} />;
    case 'airport':
      return <Plane className={className} />;
    case 'terrain_water':
      return <Waves className={className} />;
    case 'terrain_grass':
    case 'terrain_sand':
      return <Layers className={className} />;
    case 'terrain_forest':
      return <Trees className={className} />;
    case 'terrain_hill':
      return <Mountain className={className} />;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CitySceneController | null>(null);

  const initialData = useMemo(() => {
    const saved = loadCityOffline();
    if (saved) {
      const restored = deserializeCity(saved);
      if (restored) {
        return {
          grid: restored,
          seed: saved.seed ?? 42,
          day: saved.day ?? 1,
          treasury: saved.treasury ?? 4800,
          loanBalance: saved.loanBalance ?? 0,
          mode: (saved.mode ?? 'career') as GameMode,
          taxRates: saved.taxRates ?? { residential: 9, commercial: 9, industrial: 9 },
          completedMissions: saved.completedMissions ?? [],
          name: saved.name ?? 'Urbanist Peak',
        };
      }
    }
    return {
      grid: generateTerrain(42, true),
      seed: 42,
      day: 1,
      treasury: 4800,
      loanBalance: 0,
      mode: 'career' as GameMode,
      taxRates: { residential: 9, commercial: 9, industrial: 9 },
      completedMissions: [] as string[],
      name: 'Urbanist Peak',
    };
  }, []);

  const gridRef = useRef<TileData[][]>(initialData.grid);
  const seedRef = useRef<number>(initialData.seed);
  const completedMissionsRef = useRef<Set<string>>(new Set(initialData.completedMissions));
  const statsRef = useRef<CityStats>(createInitialStats(initialData.treasury));
  statsRef.current.day = initialData.day;
  statsRef.current.loanBalance = initialData.loanBalance;

  const [cityName, setCityName] = useState(initialData.name);
  const [gameMode, setGameMode] = useState<GameMode>(initialData.mode);
  const [taxRates, setTaxRates] = useState<TaxRates>(initialData.taxRates);
  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>('auto');
  const [quality, setQuality] = useState<GraphicsQuality>('high');
  const [disastersEnabled, setDisastersEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [stats, setStats] = useState<CityStats>(statsRef.current);
  const [activeCategory, setActiveCategory] = useState<ToolCategory>('transit');
  const [activeTool, setActiveTool] = useState<ToolId>('road');
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('standard');
  const [navMode, setNavMode] = useState<'build' | 'pan'>('build');
  const [simSpeed, setSimSpeed] = useState<0 | 1 | 2>(1);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [inspectedTile, setInspectedTile] = useState<TileData | null>(null);
  const [showLogistics, setShowLogistics] = useState(false);
  const [showEconomy, setShowEconomy] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; tone: 'error' | 'success' } | null>(null);

  const toolRef = useRef<ToolId>(activeTool);
  const overlayRef = useRef<OverlayMode>(overlayMode);
  const navModeRef = useRef<'build' | 'pan'>(navMode);
  const modeRef = useRef<GameMode>(gameMode);
  const taxRef = useRef<TaxRates>(taxRates);
  const weatherRef = useRef<WeatherType>(weather);
  const disastersRef = useRef<boolean>(disastersEnabled);
  const soundRef = useRef<boolean>(soundEnabled);

  useEffect(() => {
    toolRef.current = activeTool;
    overlayRef.current = overlayMode;
    navModeRef.current = navMode;
    modeRef.current = gameMode;
    taxRef.current = taxRates;
    weatherRef.current = weather;
    disastersRef.current = disastersEnabled;
    soundRef.current = soundEnabled;

    sceneRef.current?.setInteractionState(
      activeTool,
      overlayMode,
      navMode,
      statsRef.current.treasury,
      gameMode === 'sandbox'
    );
    sceneRef.current?.setEnvironment(weather, timeMode, quality, statsRef.current.day);
  }, [
    activeTool,
    overlayMode,
    navMode,
    gameMode,
    taxRates,
    weather,
    timeMode,
    quality,
    disastersEnabled,
    soundEnabled,
    stats.treasury,
    stats.day,
  ]);

  const showToast = useCallback((text: string, tone: 'error' | 'success' = 'error') => {
    setFeedbackMsg({ text, tone });
  }, []);

  useEffect(() => {
    if (!feedbackMsg) return;
    const t = window.setTimeout(() => setFeedbackMsg(null), 2800);
    return () => clearTimeout(t);
  }, [feedbackMsg]);

  const runSimStep = useCallback(
    (grow: boolean) => {
      const { stats: nextStats, paths, newMissionsUnlocked } = stepCitySimulation(
        gridRef.current,
        statsRef.current,
        {
          growBuildings: grow,
          mode: modeRef.current,
          taxRates: taxRef.current,
          weather: weatherRef.current,
          disastersEnabled: disastersRef.current,
          completedMissions: completedMissionsRef.current,
        }
      );
      statsRef.current = nextStats;
      setStats(nextStats);
      sceneRef.current?.syncGrid(gridRef.current, overlayRef.current);
      sceneRef.current?.syncActivePaths(paths);

      if (newMissionsUnlocked.length > 0) {
        const m = newMissionsUnlocked[0];
        playMissionSound(soundRef.current);
        showToast(
          modeRef.current === 'sandbox'
            ? `Milestone: ${m.title}`
            : `Mission Complete: ${m.title} (+$${m.reward})`,
          'success'
        );
      }
    },
    [showToast]
  );

  const persistOffline = useCallback(() => {
    const save = serializeCity(
      gridRef.current,
      cityName,
      modeRef.current,
      seedRef.current,
      statsRef.current.day,
      statsRef.current.treasury,
      statsRef.current.loanBalance,
      taxRef.current,
      Array.from(completedMissionsRef.current)
    );
    saveCityOffline(save);
  }, [cityName]);

  const handleTileTap = useCallback(
    (x: number, z: number) => {
      const tool = toolRef.current;
      const overlay = overlayRef.current;
      if (tool === 'inspect' || navModeRef.current === 'pan') {
        const tile = gridRef.current[z][x];
        setInspectedTile({ ...tile });
        return;
      }

      const result = applyToolToGrid(
        gridRef.current,
        x,
        z,
        tool,
        statsRef.current.treasury,
        overlay,
        modeRef.current === 'sandbox'
      );

      if (!result.applied) {
        if (result.reason) showToast(result.reason, 'error');
        return;
      }

      playPlaceSound(soundRef.current);

      if (result.cost > 0 && modeRef.current !== 'sandbox') {
        statsRef.current = {
          ...statsRef.current,
          treasury: statsRef.current.treasury - result.cost,
        };
      }

      runSimStep(false);
      persistOffline();
    },
    [persistOffline, runSimStep, showToast]
  );

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const controller = new CitySceneController(host, {
      onTileTap: handleTileTap,
      onTileHover: () => {},
    });
    sceneRef.current = controller;

    const { stats: initStats, paths } = stepCitySimulation(
      gridRef.current,
      statsRef.current,
      {
        growBuildings: false,
        mode: modeRef.current,
        taxRates: taxRef.current,
        weather: weatherRef.current,
        disastersEnabled: disastersRef.current,
        completedMissions: completedMissionsRef.current,
      }
    );
    statsRef.current = initStats;
    setStats(initStats);
    controller.syncGrid(gridRef.current, overlayRef.current);
    controller.syncActivePaths(paths);
    controller.setInteractionState(
      toolRef.current,
      overlayRef.current,
      navModeRef.current,
      initStats.treasury,
      modeRef.current === 'sandbox'
    );

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
  }, [handleTileTap]);

  useEffect(() => {
    if (simSpeed === 0) return;
    const ms = simSpeed === 2 ? 1200 : 2400;
    const timer = window.setInterval(() => {
      // Gentle natural weather evolution every ~18 days
      if (statsRef.current.day % 18 === 0) {
        const cycle: WeatherType[] = ['sunny', 'sunny', 'rain', 'sunny', 'fog', 'storm'];
        setWeather(cycle[Math.floor(Math.random() * cycle.length)]);
      }
      runSimStep(true);
      persistOffline();
    }, ms);
    return () => clearInterval(timer);
  }, [simSpeed, runSimStep, persistOffline]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'q' || e.key === 'Q') sceneRef.current?.rotateCamera(-1);
      else if (e.key === 'e' || e.key === 'E') sceneRef.current?.rotateCamera(1);
      else if (e.key === 'm' || e.key === 'M') setOverlayMode((p) => (p === 'underground' ? 'standard' : 'underground'));
      else if (e.key === 't' || e.key === 'T') setOverlayMode((p) => (p === 'traffic' ? 'standard' : 'traffic'));
      else if (e.key === ' ') {
        e.preventDefault();
        setSimSpeed((s) => (s === 0 ? 1 : 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectTool = (toolId: ToolId) => {
    setActiveTool(toolId);
    setNavMode('build');
    if (toolId === 'metro_tunnel') {
      setOverlayMode('underground');
    } else if (toolId === 'water_pipe') {
      setOverlayMode('water');
    } else if (overlayMode === 'underground' && toolId !== 'metro_station' && toolId !== 'bulldoze') {
      setOverlayMode('standard');
    } else if (overlayMode === 'water' && toolId !== 'water_tower' && toolId !== 'water_plant' && toolId !== 'bulldoze') {
      setOverlayMode('standard');
    }
    if (toolId !== 'inspect') setInspectedTile(null);
  };

  const handleNewMap = (withStarter: boolean, mode: GameMode) => {
    const newSeed = Math.floor(Math.random() * 9000) + 100;
    seedRef.current = newSeed;
    gridRef.current = generateTerrain(newSeed, withStarter);
    completedMissionsRef.current = new Set();
    const startFunds = mode === 'challenge' ? 2800 : withStarter ? 4800 : 6500;
    statsRef.current = createInitialStats(startFunds);
    setGameMode(mode);
    setCityName('Urbanist Peak');
    setInspectedTile(null);
    runSimStep(false);
    persistOffline();
  };

  const handleTakeLoan = () => {
    statsRef.current = {
      ...statsRef.current,
      treasury: statsRef.current.treasury + 2500,
      loanBalance: statsRef.current.loanBalance + 2500,
    };
    setStats({ ...statsRef.current });
    persistOffline();
    showToast('Issued $2,500 municipal bond.', 'success');
  };

  const handleRepayLoan = () => {
    const pay = Math.min(500, statsRef.current.loanBalance);
    if (statsRef.current.treasury < pay || pay <= 0) return;
    statsRef.current = {
      ...statsRef.current,
      treasury: statsRef.current.treasury - pay,
      loanBalance: statsRef.current.loanBalance - pay,
    };
    setStats({ ...statsRef.current });
    persistOffline();
  };

  const handleExportSave = () => {
    const save = serializeCity(
      gridRef.current,
      cityName,
      gameMode,
      seedRef.current,
      statsRef.current.day,
      statsRef.current.treasury,
      statsRef.current.loanBalance,
      taxRates,
      Array.from(completedMissionsRef.current)
    );
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `urbanist-peak-day-${statsRef.current.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSave = (jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<CitySaveState>;
      const restored = deserializeCity(parsed);
      if (!restored) return false;
      gridRef.current = restored;
      seedRef.current = parsed.seed ?? 42;
      completedMissionsRef.current = new Set(parsed.completedMissions ?? []);
      const restoredMode = (parsed.mode ?? 'career') as GameMode;
      setGameMode(restoredMode);
      setTaxRates(parsed.taxRates ?? { residential: 9, commercial: 9, industrial: 9 });
      statsRef.current = createInitialStats(parsed.treasury ?? 4800);
      statsRef.current.day = parsed.day ?? 1;
      statsRef.current.loanBalance = parsed.loanBalance ?? 0;
      setCityName(parsed.name || 'Urbanist Peak');
      runSimStep(false);
      persistOffline();
      return true;
    } catch {
      return false;
    }
  };

  const visibleTools = useMemo(
    () => TOOL_CATALOG.filter((t) => t.category === activeCategory),
    [activeCategory]
  );

  const selectedDef = TOOL_MAP[activeTool];

  const weatherIcon =
    weather === 'rain' ? (
      <CloudRain className="w-3.5 h-3.5 text-sky-400" />
    ) : weather === 'storm' ? (
      <CloudLightning className="w-3.5 h-3.5 text-amber-400" />
    ) : weather === 'fog' ? (
      <CloudFog className="w-3.5 h-3.5 text-slate-300" />
    ) : (
      <Sun className="w-3.5 h-3.5 text-amber-300" />
    );

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* Top HUD Bar */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-2 sm:p-3 flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-3 sm:gap-4 rounded-xl bg-slate-900/95 border border-slate-700/80 px-3 py-1.5 shadow-lg max-w-[calc(100vw-190px)] overflow-x-auto no-scrollbar">
          <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
            Urbanist Peak
          </span>

          <div className="h-4 w-px bg-slate-700 shrink-0 hidden sm:block" />

          <div className="flex items-center gap-2.5 sm:gap-3.5 text-xs whitespace-nowrap shrink-0">
            <div className="flex items-baseline gap-1">
              <span className="text-slate-400">$</span>
              <span className="font-mono-nums font-bold text-emerald-400">
                {gameMode === 'sandbox' ? '∞' : stats.treasury.toLocaleString()}
              </span>
              {gameMode !== 'sandbox' && (
                <span className={`font-mono-nums text-[11px] hidden md:inline ${stats.netIncome >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                  ({stats.netIncome >= 0 ? '+' : ''}{stats.netIncome})
                </span>
              )}
            </div>

            <span className="text-slate-600" aria-hidden="true">·</span>

            <div className="flex items-baseline gap-1">
              <span className="text-slate-400">Pop</span>
              <span className="font-mono-nums font-semibold text-white">
                {stats.population.toLocaleString()}
              </span>
            </div>

            <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>

            <div className="hidden sm:flex items-baseline gap-1">
              <span className="text-slate-400">Happy</span>
              <span className={`font-mono-nums font-semibold ${stats.happiness >= 70 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {stats.happiness}%
              </span>
            </div>

            <span className="text-slate-600 hidden md:inline" aria-hidden="true">·</span>

            <div className="hidden md:flex items-baseline gap-1">
              <span className="text-slate-400">Traffic</span>
              <span className={`font-mono-nums font-semibold ${stats.trafficEfficiency >= 75 ? 'text-emerald-400' : stats.trafficEfficiency >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                {stats.trafficEfficiency}%
              </span>
            </div>

            <div className="hidden xl:flex items-center gap-1.5 pl-2 border-l border-slate-700/80" title="Weather & Simulation Day">
              {weatherIcon}
              <span className="font-mono-nums text-slate-300">Day {stats.day}</span>
            </div>

            {/* R / C / I Demand Bars */}
            <div className="hidden lg:flex items-center gap-1 pl-2 border-l border-slate-700/80" title="Residential / Commercial / Industrial Demand">
              {[
                { label: 'R', val: stats.demandR, color: 'bg-emerald-400' },
                { label: 'C', val: stats.demandC, color: 'bg-sky-400' },
                { label: 'I', val: stats.demandI, color: 'bg-amber-400' },
              ].map((d) => {
                const hPct = Math.max(15, Math.min(100, Math.round((d.val + 100) / 2)));
                return (
                  <div key={d.label} className="w-2 h-4 bg-slate-800 rounded-xs overflow-hidden flex items-end">
                    <div className={`w-full ${d.color}`} style={{ height: `${hPct}%` }} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Action Cluster */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <div className="flex items-center rounded-xl bg-slate-900/95 border border-slate-700/80 p-0.5 shadow-lg">
            <button
              onClick={() => setSimSpeed(0)}
              aria-label="Pause simulation"
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg transition ${simSpeed === 0 ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'}`}
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setSimSpeed(1)}
              aria-label="Normal speed"
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg transition ${simSpeed === 1 ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'}`}
            >
              <Play className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setSimSpeed(2)}
              aria-label="Fast speed"
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg transition ${simSpeed === 2 ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'}`}
            >
              <FastForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => setShowEconomy(true)}
            aria-label="Open Economy and Missions"
            className="min-h-[40px] flex items-center gap-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/80 px-2.5 sm:px-3 text-xs font-semibold text-white shadow-lg transition whitespace-nowrap"
          >
            <Coins className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">City Hall</span>
          </button>

          <button
            onClick={() => setShowLogistics(true)}
            aria-label="Open Traffic and Logistics"
            className="min-h-[40px] flex items-center gap-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/80 px-2.5 sm:px-3 text-xs font-semibold text-white shadow-lg transition whitespace-nowrap"
          >
            <Gauge className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline">Logistics</span>
          </button>

          <div className="hidden xl:block">
            <PWAInstallButton compact />
          </div>

          <button
            onClick={() => setShowMenu(true)}
            aria-label="Open city settings"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/80 text-slate-200 shadow-lg transition"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Offline Status Banner */}
      {!isOnline && (
        <div className="fixed top-16 left-3 z-20 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode · Saved Locally</span>
        </div>
      )}

      {/* Right-Edge Ergonomic Thumb Camera & Layer Stack */}
      <div className="fixed right-2 sm:right-3 bottom-36 sm:bottom-32 z-20 flex flex-col gap-1.5">
        <button
          onClick={() => setNavMode((m) => (m === 'build' ? 'pan' : 'build'))}
          title={navMode === 'pan' ? 'Switch to Build Tap' : 'Switch to 1-Finger Pan'}
          className={`min-w-[44px] min-h-[44px] flex flex-col items-center justify-center rounded-xl border shadow-lg transition text-[10px] font-semibold ${
            navMode === 'pan'
              ? 'bg-sky-500 border-sky-400 text-slate-950'
              : 'bg-slate-900/95 border-slate-700/80 text-slate-200 hover:bg-slate-800'
          }`}
        >
          {navMode === 'pan' ? <Hand className="w-4 h-4" /> : <Hammer className="w-4 h-4" />}
          <span className="leading-none mt-0.5">{navMode === 'pan' ? 'Pan' : 'Build'}</span>
        </button>

        <button
          onClick={() => sceneRef.current?.rotateCamera(1)}
          aria-label="Rotate camera 90 degrees"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/80 text-slate-200 shadow-lg transition"
        >
          <RotateCw className="w-4 h-4" />
        </button>

        <div className="flex flex-col rounded-xl bg-slate-900/95 border border-slate-700/80 overflow-hidden shadow-lg">
          <button
            onClick={() => sceneRef.current?.zoomBy(1.22)}
            aria-label="Zoom in"
            className="min-w-[44px] min-h-[38px] flex items-center justify-center text-slate-200 hover:bg-slate-800 border-b border-slate-800 transition"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={() => sceneRef.current?.zoomBy(0.82)}
            aria-label="Zoom out"
            className="min-w-[44px] min-h-[38px] flex items-center justify-center text-slate-200 hover:bg-slate-800 transition"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Overlay Mode Switcher */}
        <div className="flex flex-col rounded-xl bg-slate-900/95 border border-slate-700/80 overflow-hidden shadow-lg">
          <button
            onClick={() => setOverlayMode('standard')}
            title="Standard Surface View"
            className={`min-w-[44px] min-h-[36px] flex flex-col items-center justify-center text-[9px] font-semibold border-b border-slate-800 transition ${
              overlayMode === 'standard' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>City</span>
          </button>
          <button
            onClick={() => setOverlayMode((m) => (m === 'traffic' ? 'standard' : 'traffic'))}
            title="Traffic Heatmap"
            className={`min-w-[44px] min-h-[36px] flex flex-col items-center justify-center text-[9px] font-semibold border-b border-slate-800 transition ${
              overlayMode === 'traffic' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Traffic</span>
          </button>
          <button
            onClick={() => setOverlayMode((m) => (m === 'logistics' ? 'standard' : 'logistics'))}
            title="Transit & Logistics Coverage"
            className={`min-w-[44px] min-h-[36px] flex flex-col items-center justify-center text-[9px] font-semibold border-b border-slate-800 transition ${
              overlayMode === 'logistics' ? 'bg-purple-500 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Transit</span>
          </button>
          <button
            onClick={() => setOverlayMode((m) => (m === 'underground' ? 'standard' : 'underground'))}
            title="Underground Metro X-Ray"
            className={`min-w-[44px] min-h-[36px] flex flex-col items-center justify-center text-[9px] font-semibold border-b border-slate-800 transition ${
              overlayMode === 'underground' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <TramFront className="w-3.5 h-3.5" />
            <span>Metro</span>
          </button>
          <button
            onClick={() => setOverlayMode((m) => (m === 'water' ? 'standard' : 'water'))}
            title="Water Pipes & Coverage"
            className={`min-w-[44px] min-h-[36px] flex flex-col items-center justify-center text-[9px] font-semibold border-b border-slate-800 transition ${
              overlayMode === 'water' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>Water</span>
          </button>
          <button
            onClick={() => setOverlayMode((m) => (m === 'services' ? 'standard' : 'services'))}
            title="Public Services Coverage"
            className={`min-w-[44px] min-h-[36px] flex flex-col items-center justify-center text-[9px] font-semibold transition ${
              overlayMode === 'services' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Civic</span>
          </button>
        </div>
      </div>

      {/* Tile Inspector Card */}
      {inspectedTile && (
        <div className="fixed left-3 bottom-36 sm:bottom-32 z-20 w-68 rounded-2xl bg-slate-900/95 border border-slate-700/80 p-3.5 shadow-2xl text-xs text-slate-200">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="font-display text-sm font-bold text-white capitalize">
              {inspectedTile.structure === 'none'
                ? `${inspectedTile.terrain} terrain`
                : inspectedTile.structure.replace('_', ' ')}
              {inspectedTile.tier > 0 &&
              !['dirt_road', 'road', 'avenue', 'highway'].includes(inspectedTile.structure)
                ? ` · Tier ${inspectedTile.tier}`
                : ''}
            </span>
            <button
              onClick={() => setInspectedTile(null)}
              aria-label="Close inspector"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-2 space-y-1 text-[11px]">
            {inspectedTile.onFire && (
              <div className="text-orange-400 font-semibold pb-1">
                Building on fire — place a Fire Station nearby!
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">Coordinates</span>
              <span className="font-mono-nums">({inspectedTile.x}, {inspectedTile.z})</span>
            </div>
            {['dirt_road', 'road', 'avenue', 'highway'].includes(inspectedTile.structure) && (
              <div className="flex justify-between">
                <span className="text-slate-400">Traffic Load</span>
                <span className={`font-mono-nums font-semibold ${inspectedTile.congestion >= 1 ? 'text-rose-400' : inspectedTile.congestion >= 0.65 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {Math.round(inspectedTile.roadLoad)} / {inspectedTile.roadCapacity}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">Power · Water</span>
              <span className="font-mono-nums">
                {inspectedTile.powered ? 'Powered' : 'No Power'} · {inspectedTile.watered ? 'Watered' : 'Dry'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Metro · Rail</span>
              <span className="font-mono-nums">
                {inspectedTile.metroAccess ? 'Metro' : '—'} · {inspectedTile.railAccess ? 'Rail' : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Safety · Health · Edu</span>
              <span className="font-mono-nums">
                {inspectedTile.safetyScore}% · {inspectedTile.healthScore}% · {inspectedTile.educationScore}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Land Value · Pollution</span>
              <span className="font-mono-nums">
                <span className="text-emerald-400">{inspectedTile.landValue}</span> ·{' '}
                <span className={inspectedTile.pollution > 35 ? 'text-rose-400' : 'text-slate-300'}>
                  {inspectedTile.pollution}%
                </span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Build Dock */}
      <div className="fixed bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(940px,96vw)] flex flex-col items-center">
        {feedbackMsg ? (
          <div
            className={`mb-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-white shadow-lg ${
              feedbackMsg.tone === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
            }`}
          >
            {feedbackMsg.text}
          </div>
        ) : !dockCollapsed ? (
          <div className="mb-1.5 rounded-lg bg-slate-900/90 border border-slate-700/70 px-3 py-1 text-[11px] text-slate-300 shadow max-w-full truncate">
            <span className="font-semibold text-white">{selectedDef.label}</span>
            <span className="mx-1.5 text-slate-500">·</span>
            <span>{selectedDef.footprint[0]}x{selectedDef.footprint[1]}</span>
            <span className="mx-1.5 text-slate-500">·</span>
            <span>{selectedDef.description}</span>
          </div>
        ) : null}

        <button
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1 min-h-[28px] px-3 rounded-lg bg-slate-900/95 border border-slate-700/80 text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1 shadow transition"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Build Tools</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Dock</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-2xl p-2">
            <div className="flex items-center gap-1 pb-2 border-b border-slate-800 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'tools', label: 'Tools' },
                  { id: 'zones', label: 'Zones & Parks' },
                  { id: 'transit', label: 'Roads, Bridges & Rail' },
                  { id: 'services', label: 'Power, Water & Civic' },
                  { id: 'hubs', label: 'Port & Airport' },
                  { id: 'terrain', label: 'Terrain' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    activeCategory === cat.id
                      ? 'bg-slate-100 text-slate-950'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 pt-2 overflow-x-auto no-scrollbar">
              {visibleTools.map((tool) => {
                const selected = activeTool === tool.id && navMode === 'build';
                const cost = gameMode === 'sandbox' ? 0 : tool.cost;
                const canAfford = gameMode === 'sandbox' || stats.treasury >= cost;
                return (
                  <button
                    key={tool.id}
                    onClick={() => selectTool(tool.id)}
                    className={`min-w-[84px] min-h-[50px] px-2.5 py-1.5 rounded-xl border flex flex-col items-start justify-between text-left transition shrink-0 ${
                      selected
                        ? 'bg-slate-800 border-emerald-400 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full gap-1.5">
                      <span style={{ color: tool.accent }}>
                        {renderToolIcon(tool.id, 'w-4 h-4')}
                      </span>
                      <span className={`font-mono-nums text-[10px] font-semibold ${canAfford ? 'text-slate-400' : 'text-rose-400'}`}>
                        {cost > 0 ? `$${cost}` : 'Free'}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold leading-tight mt-1 whitespace-nowrap">
                      {tool.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {showLogistics && (
        <LogisticsSheet
          stats={stats}
          onClose={() => setShowLogistics(false)}
          onFocusTile={(x, z) => sceneRef.current?.focusTile(x, z)}
        />
      )}

      {showEconomy && (
        <EconomyMissionsSheet
          stats={stats}
          mode={gameMode}
          taxRates={taxRates}
          onChangeTaxes={(next) => {
            setTaxRates(next);
            persistOffline();
          }}
          onTakeLoan={handleTakeLoan}
          onRepayLoan={handleRepayLoan}
          onClose={() => setShowEconomy(false)}
        />
      )}

      {showMenu && (
        <CityMenuModal
          isOnline={isOnline}
          cityName={cityName}
          mode={gameMode}
          quality={quality}
          weather={weather}
          timeMode={timeMode}
          disastersEnabled={disastersEnabled}
          soundEnabled={soundEnabled}
          onChangeMode={(m) => {
            setGameMode(m);
            persistOffline();
          }}
          onChangeQuality={setQuality}
          onChangeWeather={setWeather}
          onChangeTimeMode={setTimeMode}
          onToggleDisasters={() => setDisastersEnabled((d) => !d)}
          onToggleSound={() => setSoundEnabled((s) => !s)}
          onClose={() => setShowMenu(false)}
          onNewMap={handleNewMap}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
        />
      )}
    </div>
  );
}
