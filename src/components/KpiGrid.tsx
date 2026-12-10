import { AlertTriangle, CheckCircle2, IndianRupee, ShieldCheck, TrendingDown } from 'lucide-react';
import { formatInr } from '../engine/meltMetrics';
import type { MeltComparisonMetrics } from '../engine/types';

interface KpiGridProps {
  metrics: MeltComparisonMetrics;
  heatsPerMonth: number;
}

export function KpiGrid({ metrics, heatsPerMonth }: KpiGridProps) {
  const { optimized, manual, savingsPerMtInr, savingsPct, monthlySavingsInr } = metrics;
  const monthlyLakhs = monthlySavingsInr / 100_000;

  return (
    <section aria-label="Key Melt Performance Indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* KPI 1: Optimized Cost / MT */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#111a24] p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Optimized Cost / MT
          </span>
          <IndianRupee className="h-4 w-4 text-amber-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-bold text-slate-100">
            {formatInr(optimized.costPerMtInr)}
          </span>
          <span className="text-xs text-slate-400">/ MT</span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          vs Manual Mix{' '}
          <span className="font-mono-num text-slate-300 line-through">
            {formatInr(manual.costPerMtInr)} / MT
          </span>
        </p>
      </div>

      {/* KPI 2: Savings vs Manual Mix */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#111a24] p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Savings vs. Manual Mix
          </span>
          <TrendingDown className="h-4 w-4 text-emerald-400" />
        </div>
        <div className="mt-2 flex items-center gap-2.5">
          <span className="font-mono-num text-2xl font-bold text-emerald-400">
            {formatInr(savingsPerMtInr)}
          </span>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-num text-xs font-semibold text-emerald-300">
            {savingsPct >= 0 ? `-${savingsPct.toFixed(1)}%` : `+${Math.abs(savingsPct).toFixed(1)}%`}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          Per heat ({optimized.totalChargeKg.toLocaleString('en-IN')} kg):{' '}
          <span className="font-mono-num font-medium text-emerald-300">
            {formatInr(metrics.savingsPerHeatInr)}
          </span>
        </p>
      </div>

      {/* KPI 3: Projected Monthly Savings */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#111a24] p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Projected Monthly Savings
          </span>
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-amber-300">
            {heatsPerMonth} heats/mo
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="font-mono-num text-2xl font-bold text-amber-300">
            ₹{monthlyLakhs.toFixed(2)} Lakhs
          </span>
          <span className="text-xs text-slate-400">/ mo</span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          Exact:{' '}
          <span className="font-mono-num text-slate-300">{formatInr(monthlySavingsInr)}</span>
        </p>
      </div>

      {/* KPI 4: Zero-Defect Spec Compliance */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#111a24] p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Zero-Defect Spec Compliance
          </span>
          {optimized.isAllInSpec ? (
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-rose-400" />
          )}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono-num text-sm font-semibold ${
              optimized.isAllInSpec
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {optimized.isAllInSpec ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            {optimized.inSpecCount} / {optimized.totalElements} Elements In-Spec
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          {optimized.isAllInSpec
            ? `Molten yield: ${optimized.totalMoltenMetalKg.toFixed(1)} kg (${((optimized.totalMoltenMetalKg / optimized.totalChargeKg) * 100).toFixed(1)}%)`
            : `Out of spec: ${optimized.outOfSpecElements.join(', ')}`}
        </p>
      </div>
    </section>
  );
}
