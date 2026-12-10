import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Sparkles, Zap } from 'lucide-react';
import { formatInr } from '../engine/meltMetrics';
import {
  ELEMENT_SYMBOLS,
  type AlloyGrade,
  type SpectrometerDriftScenario,
  type SpectrometerTrimResult,
} from '../engine/types';

interface SpectrometerTrimPanelProps {
  grade: AlloyGrade;
  bathMassKg: number;
  scenarios: SpectrometerDriftScenario[];
  activeScenarioIndex: number;
  onSelectScenario: (index: number) => void;
  onCycleScenario: () => void;
  trimResult: SpectrometerTrimResult;
}

export function SpectrometerTrimPanel({
  grade,
  bathMassKg,
  scenarios,
  activeScenarioIndex,
  onSelectScenario,
  onCycleScenario,
  trimResult,
}: SpectrometerTrimPanelProps) {
  const activeScenario = scenarios[activeScenarioIndex] ?? scenarios[0];

  return (
    <section
      aria-label="Live Spectrometer Trim Simulator"
      className="rounded-2xl border border-[#1e293b] bg-[#111a24] p-5 shadow-sm"
    >
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 border-b border-[#1e293b] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Live Spectrometer Trim Simulator (Mid-Heat Correction)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Molten Bath:{' '}
            <span className="font-mono-num text-slate-200">{bathMassKg.toFixed(1)} kg</span> •{' '}
            {activeScenario.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {scenarios.map((scenario, idx) => {
            const active = idx === activeScenarioIndex;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectScenario(idx)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                    : 'border-[#1e293b] bg-[#0d151e] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {scenario.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onCycleScenario}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-sm transition hover:bg-amber-400"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Simulate Bath Sample Drift</span>
          </button>
        </div>
      </div>

      {/* 3-Column Side-by-Side Pipeline */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.15fr_1fr]">
        {/* Step 1: Off-Spec Bath Reading */}
        <div className="rounded-xl border border-[#1e293b] bg-[#0d151e] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              1. Off-Spec Bath Reading
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-rose-300">
              <AlertTriangle className="h-3 w-3" />
              {trimResult.preTrimOutOfSpec.length} Out-of-Spec
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {ELEMENT_SYMBOLS.map((el) => {
              const val = trimResult.preTrimReading[el];
              const { min, max } = grade.targets[el];
              const isOut = trimResult.preTrimOutOfSpec.includes(el);
              const decimals = el === 'S' || el === 'P' ? 3 : 2;
              const direction = val < min ? 'LOW' : val > max ? 'HIGH' : 'OK';

              return (
                <div
                  key={el}
                  className={`rounded-lg border px-2.5 py-2 ${
                    isOut
                      ? 'border-rose-500/50 bg-rose-500/10'
                      : 'border-[#1e293b] bg-[#111a24]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-200">{el}</span>
                    {isOut && (
                      <span className="rounded bg-rose-500/20 px-1 text-[9px] font-bold text-rose-300">
                        {direction}
                      </span>
                    )}
                  </div>
                  <div
                    className={`mt-1 font-mono-num text-sm font-semibold ${
                      isOut ? 'text-rose-300' : 'text-slate-300'
                    }`}
                  >
                    {val.toFixed(decimals)}%
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-500">
                    {min.toFixed(decimals)}–{max.toFixed(decimals)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 2: Recommended Corrective Trim Addition */}
        <div className="rounded-xl border border-amber-500/30 bg-[#0d151e] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                2. Recommended Corrective Trim
              </span>
            </div>
            <span className="font-mono-num text-xs font-semibold text-amber-300">
              {trimResult.totalTrimKg.toFixed(2)} kg • {formatInr(trimResult.totalTrimCostInr)}
            </span>
          </div>

          <div className="mt-3 space-y-2">
            {trimResult.trimAdditions.map((item) => (
              <div
                key={item.materialId}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#1e293b] bg-[#111a24] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100">{item.materialName}</div>
                  <div className="truncate text-[11px] text-slate-400">{item.reason}</div>
                </div>
                <div className="shrink-0 text-right font-mono-num">
                  <div className="text-xs font-bold text-amber-300">+{item.addKg.toFixed(2)} kg</div>
                  <div className="text-[11px] text-slate-400">{formatInr(item.costInr)}</div>
                </div>
              </div>
            ))}

            {trimResult.trimAdditions.length === 0 && (
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-4 text-center text-xs text-emerald-300">
                Bath chemistry is already within target bounds. No trim needed.
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Post-Trim Projected Chemistry */}
        <div className="rounded-xl border border-emerald-500/30 bg-[#0d151e] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              3. Post-Trim Chemistry
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                trimResult.isSpecResolved
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {trimResult.isSpecResolved ? 'All Elements In-Spec' : 'Check Limits'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {ELEMENT_SYMBOLS.map((el) => {
              const pre = trimResult.preTrimReading[el];
              const post = trimResult.postTrimChemistry[el];
              const { min, max } = grade.targets[el];
              const decimals = el === 'S' || el === 'P' ? 3 : 2;
              const wasOut = trimResult.preTrimOutOfSpec.includes(el);
              const isOut = trimResult.postTrimOutOfSpec.includes(el);

              return (
                <div
                  key={el}
                  className={`rounded-lg border px-2.5 py-2 ${
                    isOut
                      ? 'border-rose-500/50 bg-rose-500/10'
                      : wasOut
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : 'border-[#1e293b] bg-[#111a24]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-200">{el}</span>
                    {wasOut && !isOut && (
                      <ArrowRight className="h-3 w-3 text-emerald-400" />
                    )}
                  </div>
                  <div
                    className={`mt-1 font-mono-num text-sm font-semibold ${
                      isOut ? 'text-rose-300' : wasOut ? 'text-emerald-300' : 'text-slate-200'
                    }`}
                  >
                    {post.toFixed(decimals)}%
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-500">
                    was {pre.toFixed(decimals)}% ({min.toFixed(decimals)}–{max.toFixed(decimals)})
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
