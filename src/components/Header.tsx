import { ExternalLink, Flame, Mail, SlidersHorizontal } from 'lucide-react';
import type { AlloyGrade } from '../engine/types';

interface HeaderProps {
  grades: AlloyGrade[];
  selectedGradeId: string;
  onSelectGrade: (gradeId: string) => void;
  heatSizeKg: number;
  onHeatSizeChange: (kg: number) => void;
  heatsPerMonth: number;
  onHeatsPerMonthChange: (heats: number) => void;
}

export function Header({
  grades,
  selectedGradeId,
  onSelectGrade,
  heatSizeKg,
  onHeatSizeChange,
  heatsPerMonth,
  onHeatsPerMonthChange,
}: HeaderProps) {
  return (
    <header className="border-b border-[#1e293b] bg-[#0e1620]/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        {/* Brand Row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 shadow-inner">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-amber-300">
                  NowPurchase • MetalCloud Optimizer
                </span>
                <span className="hidden text-xs text-slate-500 sm:inline">
                  Induction Furnace Charge &amp; Melt-Cost Engine
                </span>
              </div>
              <h1 className="mt-1 text-lg font-semibold tracking-tight text-slate-100 sm:text-xl">
                Metal Scrap Mix &amp; Melt-Cost Optimizer
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <a
              href="https://nowpurchase.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1e293b] bg-[#111a24] px-3 py-1.5 text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300"
            >
              <span>nowpurchase.com</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="mailto:neha@nowpurchase.com"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1e293b] bg-[#111a24] px-3 py-1.5 text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>neha@nowpurchase.com</span>
            </a>
          </div>
        </div>

        {/* Control Bar: Alloy Grade Switcher + Furnace Parameters */}
        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
              <span>Target Alloy Grade</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {grades.map((grade) => {
                const active = grade.id === selectedGradeId;
                return (
                  <button
                    key={grade.id}
                    type="button"
                    onClick={() => onSelectGrade(grade.id)}
                    aria-pressed={active}
                    className={`group flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'border-amber-500/70 bg-amber-500/10 shadow-[0_0_20px_-6px_rgba(245,158,11,0.35)]'
                        : 'border-[#1e293b] bg-[#111a24] hover:border-slate-600 hover:bg-[#162230]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          active ? 'text-amber-300' : 'text-slate-200 group-hover:text-white'
                        }`}
                      >
                        {grade.name}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          active
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {grade.category}
                      </span>
                    </div>
                    <span className="mt-0.5 text-xs text-slate-400">{grade.application}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Furnace Heat Size & Heats / Month */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[380px] lg:shrink-0">
            <div className="rounded-xl border border-[#1e293b] bg-[#111a24] px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="heat-size-slider" className="font-medium text-slate-400">
                  Furnace Heat Size
                </label>
                <span className="font-mono-num font-semibold text-amber-300">
                  {heatSizeKg.toLocaleString('en-IN')} kg
                </span>
              </div>
              <input
                id="heat-size-slider"
                type="range"
                min={500}
                max={5000}
                step={100}
                value={heatSizeKg}
                onChange={(e) => onHeatSizeChange(Number(e.target.value))}
                className="foundry-slider mt-2.5 w-full"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500 font-mono-num">
                <span>500 kg</span>
                <span>5,000 kg</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#1e293b] bg-[#111a24] px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="heats-month-slider" className="font-medium text-slate-400">
                  Heats / Month
                </label>
                <span className="font-mono-num font-semibold text-emerald-300">
                  {heatsPerMonth} heats
                </span>
              </div>
              <input
                id="heats-month-slider"
                type="range"
                min={10}
                max={300}
                step={5}
                value={heatsPerMonth}
                onChange={(e) => onHeatsPerMonthChange(Number(e.target.value))}
                className="foundry-slider mt-2.5 w-full"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500 font-mono-num">
                <span>10</span>
                <span>300</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
