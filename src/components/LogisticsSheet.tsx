import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Droplets,
  Flame,
  Plane,
  Ship,
  Sprout,
  TrainFront,
  TramFront,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { CityStats } from '../sim/types';

interface LogisticsSheetProps {
  stats: CityStats;
  onClose: () => void;
  onFocusTile: (x: number, z: number) => void;
}

export const LogisticsSheet: React.FC<LogisticsSheetProps> = ({
  stats,
  onClose,
  onFocusTile,
}) => {
  const totalCommuters = Math.max(1, stats.roadCommuters + stats.metroRiders + stats.railRiders);
  const roadPct = Math.round((stats.roadCommuters / totalCommuters) * 100);
  const metroPct = Math.round((stats.metroRiders / totalCommuters) * 100);
  const railPct = Math.max(0, 100 - roadPct - metroPct);

  const totalFreight = Math.max(1, stats.freightByRoad + stats.freightByRail);
  const freightRailPct = Math.round((stats.freightByRail / totalFreight) * 100);

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4">
      <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-5 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-white">
              Traffic, Utilities &amp; Logistics
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Day {stats.day} · Traffic {stats.trafficEfficiency}% · Freight {stats.logisticsEfficiency}% · {stats.cityRating}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close logistics panel"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-3">
            <div className="text-xs text-slate-400">Traffic Flow</div>
            <div className={`font-mono-nums text-2xl font-bold mt-1 ${stats.trafficEfficiency >= 75 ? 'text-emerald-400' : stats.trafficEfficiency >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
              {stats.trafficEfficiency}%
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {stats.trafficEfficiency >= 75 ? 'Smooth flow' : 'Upgrade jams'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-3">
            <div className="text-xs text-slate-400">Transit Share</div>
            <div className="font-mono-nums text-2xl font-bold text-sky-400 mt-1">
              {stats.transitShare}%
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Metro &amp; Rail</div>
          </div>
          <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-3">
            <div className="text-xs text-slate-400">Freight Sync</div>
            <div className="font-mono-nums text-2xl font-bold text-amber-400 mt-1">
              {stats.logisticsEfficiency}%
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">{freightRailPct}% by rail</div>
          </div>
        </div>

        {/* Commuter Mode Split */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
            <span className="font-medium">Commuter Mode Split</span>
            <span className="font-mono-nums text-slate-400">
              {stats.roadCommuters + stats.metroRiders + stats.railRiders} active trips
            </span>
          </div>
          <div className="h-3 w-full rounded-lg overflow-hidden bg-slate-800 flex">
            <div style={{ width: `${roadPct}%` }} className="bg-slate-400 transition-all" />
            <div style={{ width: `${metroPct}%` }} className="bg-cyan-400 transition-all" />
            <div style={{ width: `${railPct}%` }} className="bg-purple-400 transition-all" />
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2 text-xs text-slate-300">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 shrink-0" />
              <span className="truncate">Cars {roadPct}%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <TramFront className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">Metro {metroPct}%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <TrainFront className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              <span className="truncate">Rail {railPct}%</span>
            </div>
          </div>
        </div>

        {/* Utilities & Food Supply */}
        <div className="mt-5 pt-4 border-t border-slate-800 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-slate-800/50 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300">
              <Zap className="w-4 h-4 text-yellow-400" />
              <span>Power Grid</span>
            </div>
            <span className={`font-mono-nums font-semibold ${stats.powerDemand > stats.powerCapacity ? 'text-rose-400' : 'text-emerald-400'}`}>
              {stats.powerDemand} / {stats.powerCapacity} MW
            </span>
          </div>
          <div className="rounded-xl bg-slate-800/50 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300">
              <Droplets className="w-4 h-4 text-sky-400" />
              <span>Water Supply</span>
            </div>
            <span className={`font-mono-nums font-semibold ${stats.waterDemand > stats.waterCapacity ? 'text-rose-400' : 'text-sky-400'}`}>
              {stats.waterDemand} / {stats.waterCapacity}
            </span>
          </div>
          <div className="rounded-xl bg-slate-800/50 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300">
              <Truck className="w-4 h-4 text-amber-400" />
              <span>Road / Rail Cargo</span>
            </div>
            <span className="font-mono-nums text-white font-semibold">
              {stats.freightByRoad} / {stats.freightByRail}
            </span>
          </div>
          <div className="rounded-xl bg-slate-800/50 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300">
              <Sprout className="w-4 h-4 text-lime-400" />
              <Ship className="w-4 h-4 text-sky-400" />
              <Plane className="w-4 h-4 text-orange-400" />
              <span>Farms / Hub</span>
            </div>
            <span className="font-mono-nums text-white font-semibold">
              {stats.farmOutput} · {stats.portCount}P/{stats.airportCount}A
            </span>
          </div>
        </div>

        {/* Active Fire / Bottleneck Alerts */}
        <div className="mt-5 pt-4 border-t border-slate-800">
          {stats.activeFires > 0 && (
            <div className="mb-3 rounded-xl bg-orange-950/60 border border-orange-700/70 px-3 py-2 text-xs text-orange-200 flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400 shrink-0" />
              <span>{stats.activeFires} active building fire(s). Place a Fire Station nearby to extinguish!</span>
            </div>
          )}

          <div className="text-xs font-semibold text-slate-200 mb-2">
            Road Bottleneck Alerts
          </div>
          {stats.bottlenecks.length === 0 ? (
            <div className="text-xs text-emerald-400 py-1">
              All streets, avenues, and highways are moving freely with zero gridlock.
            </div>
          ) : (
            <div className="space-y-1.5">
              {stats.bottlenecks.map((b) => (
                <button
                  key={`${b.x}-${b.z}`}
                  onClick={() => {
                    onFocusTile(b.x, b.z);
                    onClose();
                  }}
                  className="w-full min-h-[44px] flex items-center justify-between rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/60 px-3 py-2 text-xs transition"
                >
                  <div className="flex items-center gap-2 text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>
                      Junction ({b.x}, {b.z}) · {Math.round(b.congestion * 100)}% load ({b.load}/{b.capacity})
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-rose-300 font-medium shrink-0">
                    Focus <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
