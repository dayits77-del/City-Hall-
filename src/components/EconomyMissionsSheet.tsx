import React, { useState } from 'react';
import { Award, CheckCircle2, Coins, Landmark, X } from 'lucide-react';
import { CityStats, GameMode, TaxRates } from '../sim/types';

interface EconomyMissionsSheetProps {
  stats: CityStats;
  mode: GameMode;
  taxRates: TaxRates;
  onChangeTaxes: (next: TaxRates) => void;
  onTakeLoan: () => void;
  onRepayLoan: () => void;
  onClose: () => void;
}

export const EconomyMissionsSheet: React.FC<EconomyMissionsSheetProps> = ({
  stats,
  mode,
  taxRates,
  onChangeTaxes,
  onTakeLoan,
  onRepayLoan,
  onClose,
}) => {
  const [tab, setTab] = useState<'economy' | 'missions'>('economy');

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4">
      <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-5 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-white">
              City Hall &amp; Economy
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {stats.cityRating} · Happiness {stats.happiness}% · Day {stats.day}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close City Hall panel"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tab Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-xl mt-4">
          <button
            onClick={() => setTab('economy')}
            className={`flex-1 min-h-[40px] flex items-center justify-center gap-2 rounded-lg text-xs font-semibold transition ${
              tab === 'economy' ? 'bg-slate-100 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>Taxes, Budget &amp; Loans</span>
          </button>
          <button
            onClick={() => setTab('missions')}
            className={`flex-1 min-h-[40px] flex items-center justify-center gap-2 rounded-lg text-xs font-semibold transition ${
              tab === 'missions' ? 'bg-slate-100 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Missions &amp; City Rating</span>
          </button>
        </div>

        {tab === 'economy' ? (
          <div className="mt-4 space-y-5">
            {/* Budget Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-3">
                <div className="text-xs text-slate-400">Treasury</div>
                <div className="font-mono-nums text-lg font-bold text-emerald-400 mt-1">
                  {mode === 'sandbox' ? 'Unlimited' : `$${stats.treasury.toLocaleString()}`}
                </div>
              </div>
              <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-3">
                <div className="text-xs text-slate-400">Net / Cycle</div>
                <div className={`font-mono-nums text-lg font-bold mt-1 ${stats.netIncome >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {stats.netIncome >= 0 ? '+' : ''}${stats.netIncome}
                </div>
              </div>
              <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-3">
                <div className="text-xs text-slate-400">Debt Balance</div>
                <div className="font-mono-nums text-lg font-bold text-amber-400 mt-1">
                  ${stats.loanBalance.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Income vs Expenses */}
            <div className="rounded-xl bg-slate-800/50 border border-slate-800 p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between text-slate-300">
                <span>Zone Taxes (R · C · I)</span>
                <span className="font-mono-nums text-emerald-400">+${stats.taxIncome}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Port, Airport &amp; Farm Trade</span>
                <span className="font-mono-nums text-sky-400">+${stats.tradeIncome}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Services &amp; Infrastructure Upkeep</span>
                <span className="font-mono-nums text-rose-400">-${stats.upkeepCost}</span>
              </div>
              {stats.loanInterest > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>Municipal Bond Interest (4%)</span>
                  <span className="font-mono-nums text-amber-400">-${stats.loanInterest}</span>
                </div>
              )}
            </div>

            {/* Adjustable Tax Sliders */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-200">Tax Rates (5% – 18%)</div>
              {(
                [
                  { key: 'residential', label: 'Residential Tax', color: 'accent-emerald-400' },
                  { key: 'commercial', label: 'Commercial Tax', color: 'accent-sky-400' },
                  { key: 'industrial', label: 'Industrial Tax', color: 'accent-amber-400' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 text-xs">
                  <span className="w-28 text-slate-300">{item.label}</span>
                  <input
                    type="range"
                    min={5}
                    max={18}
                    value={taxRates[item.key]}
                    onChange={(e) =>
                      onChangeTaxes({ ...taxRates, [item.key]: Number(e.target.value) })
                    }
                    className={`flex-1 ${item.color}`}
                  />
                  <span className="font-mono-nums w-10 text-right font-semibold text-white">
                    {taxRates[item.key]}%
                  </span>
                </div>
              ))}
            </div>

            {/* Municipal Loans */}
            {mode !== 'sandbox' && (
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-400">
                  <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5 text-amber-400" />
                    Municipal Bond Financing
                  </div>
                  <div>Borrow $2,500 immediately at 4% cycle interest.</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={onTakeLoan}
                    className="min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 transition"
                  >
                    +$2,500 Loan
                  </button>
                  {stats.loanBalance > 0 && (
                    <button
                      onClick={onRepayLoan}
                      disabled={stats.treasury < 500}
                      className="min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-semibold text-white transition"
                    >
                      Repay $500
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Civic Quality Scorecard */}
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'Safety', val: stats.safetyIndex, color: 'text-sky-400' },
                { label: 'Health', val: stats.healthIndex, color: 'text-rose-400' },
                { label: 'Education', val: stats.educationIndex, color: 'text-purple-400' },
                { label: 'Clean Air', val: stats.environmentIndex, color: 'text-emerald-400' },
              ].map((m) => (
                <div key={m.label} className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-2.5">
                  <div className="text-[11px] text-slate-400">{m.label}</div>
                  <div className={`font-mono-nums text-lg font-bold mt-0.5 ${m.color}`}>{m.val}%</div>
                </div>
              ))}
            </div>

            {/* Active & Completed Missions */}
            <div className="space-y-2">
              {stats.missions.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                    m.completed
                      ? 'bg-emerald-950/30 border-emerald-800/60'
                      : 'bg-slate-800/50 border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                      {m.completed && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      <span>{m.title}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{m.description}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-nums text-xs font-bold text-amber-400">
                      +${m.reward}
                    </div>
                    <div className="font-mono-nums text-[11px] text-slate-400 mt-0.5">
                      {m.progressText}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
