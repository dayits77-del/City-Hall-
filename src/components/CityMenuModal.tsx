import React, { useRef, useState } from 'react';
import {
  CloudFog,
  CloudLightning,
  CloudRain,
  Download,
  Flame,
  Map,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import {
  GameMode,
  GraphicsQuality,
  TimeOfDayMode,
  WeatherType,
} from '../sim/types';

interface CityMenuModalProps {
  isOnline: boolean;
  cityName: string;
  mode: GameMode;
  quality: GraphicsQuality;
  weather: WeatherType;
  timeMode: TimeOfDayMode;
  disastersEnabled: boolean;
  soundEnabled: boolean;
  onChangeMode: (m: GameMode) => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onChangeWeather: (w: WeatherType) => void;
  onChangeTimeMode: (t: TimeOfDayMode) => void;
  onToggleDisasters: () => void;
  onToggleSound: () => void;
  onClose: () => void;
  onNewMap: (withStarter: boolean, mode: GameMode) => void;
  onExportSave: () => void;
  onImportSave: (jsonText: string) => boolean;
}

export const CityMenuModal: React.FC<CityMenuModalProps> = ({
  isOnline,
  cityName,
  mode,
  quality,
  weather,
  timeMode,
  disastersEnabled,
  soundEnabled,
  onChangeMode,
  onChangeQuality,
  onChangeWeather,
  onChangeTimeMode,
  onToggleDisasters,
  onToggleSound,
  onClose,
  onNewMap,
  onExportSave,
  onImportSave,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportSave(String(reader.result || ''));
      if (!ok) {
        setImportError('Invalid Urbanist Peak save file.');
      } else {
        setImportError(null);
        onClose();
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-5 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-white">{cityName} Settings</h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Online · Autosaved locally</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                  <span>Offline Mode · Playing from local cache</span>
                </>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close city menu"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Game Mode Selector */}
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-300 mb-1.5">Game Mode</div>
          <div className="grid grid-cols-3 gap-1.5 bg-slate-800 p-1 rounded-xl">
            {(
              [
                { id: 'career', label: 'Career' },
                { id: 'sandbox', label: 'Sandbox Free' },
                { id: 'challenge', label: 'Challenge' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => onChangeMode(item.id)}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition ${
                  mode === item.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Graphics Preset & Audio / Disasters */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">Graphics Preset</div>
            <div className="grid grid-cols-2 gap-1 bg-slate-800 p-1 rounded-xl">
              <button
                onClick={() => onChangeQuality('high')}
                className={`min-h-[36px] rounded-lg text-xs font-semibold transition ${
                  quality === 'high' ? 'bg-slate-100 text-slate-950' : 'text-slate-300'
                }`}
              >
                High 3D
              </button>
              <button
                onClick={() => onChangeQuality('low')}
                className={`min-h-[36px] rounded-lg text-xs font-semibold transition ${
                  quality === 'low' ? 'bg-slate-100 text-slate-950' : 'text-slate-300'
                }`}
              >
                Low Battery
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">Gameplay Options</div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={onToggleDisasters}
                className={`min-h-[44px] flex items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition ${
                  disastersEnabled
                    ? 'bg-orange-950/50 border-orange-700 text-orange-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{disastersEnabled ? 'Fires On' : 'Fires Off'}</span>
              </button>
              <button
                onClick={onToggleSound}
                className={`min-h-[44px] flex items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition ${
                  soundEnabled
                    ? 'bg-slate-800 border-slate-600 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{soundEnabled ? 'SFX On' : 'Muted'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Weather & Day/Night */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">Weather</div>
            <div className="grid grid-cols-4 gap-1 bg-slate-800 p-1 rounded-xl">
              {(
                [
                  { id: 'sunny', icon: <Sun className="w-3.5 h-3.5" />, label: 'Sun' },
                  { id: 'rain', icon: <CloudRain className="w-3.5 h-3.5" />, label: 'Rain' },
                  { id: 'storm', icon: <CloudLightning className="w-3.5 h-3.5" />, label: 'Storm' },
                  { id: 'fog', icon: <CloudFog className="w-3.5 h-3.5" />, label: 'Fog' },
                ] as const
              ).map((w) => (
                <button
                  key={w.id}
                  onClick={() => onChangeWeather(w.id)}
                  title={w.label}
                  className={`min-h-[36px] flex items-center justify-center rounded-lg transition ${
                    weather === w.id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {w.icon}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">Day / Night</div>
            <div className="grid grid-cols-3 gap-1 bg-slate-800 p-1 rounded-xl">
              {(
                [
                  { id: 'auto', label: 'Cycle' },
                  { id: 'day', label: 'Day' },
                  { id: 'night', label: 'Night' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => onChangeTimeMode(t.id)}
                  className={`min-h-[36px] flex items-center justify-center gap-1 rounded-lg text-xs font-semibold transition ${
                    timeMode === t.id ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.id === 'night' && <Moon className="w-3 h-3" />}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Maps, Offline Saves & PWA Install */}
        <div className="mt-5 pt-4 border-t border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between pb-1">
            <span className="text-xs font-medium text-slate-300">Offline App &amp; Saves</span>
            <PWAInstallButton />
          </div>

          <button
            onClick={() => {
              onNewMap(true, mode);
              onClose();
            }}
            className="w-full min-h-[46px] flex items-center gap-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700/70 px-4 text-left text-sm font-medium text-white transition"
          >
            <RotateCcw className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div>New Starter Harbor City</div>
              <div className="text-xs text-slate-400 font-normal">Fresh coastline with starter farms, water &amp; town</div>
            </div>
          </button>

          <button
            onClick={() => {
              onNewMap(false, mode);
              onClose();
            }}
            className="w-full min-h-[46px] flex items-center gap-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700/70 px-4 text-left text-sm font-medium text-white transition"
          >
            <Map className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <div>New Blank Coastline</div>
              <div className="text-xs text-slate-400 font-normal">Unbuilt map with $6,500 treasury</div>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={onExportSave}
              className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 text-xs font-semibold text-slate-200 transition"
            >
              <Download className="w-4 h-4 text-sky-400" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 text-xs font-semibold text-slate-200 transition"
            >
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          {importError && <p className="text-xs text-rose-400">{importError}</p>}
        </div>
      </div>
    </div>
  );
};
