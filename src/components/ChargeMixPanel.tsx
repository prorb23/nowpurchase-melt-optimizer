import { Layers } from 'lucide-react';
import { formatInr } from '../engine/meltMetrics';
import type { ChargeMixResult } from '../engine/types';

interface ChargeMixPanelProps {
  optimized: ChargeMixResult;
  manual: ChargeMixResult;
  gradeName: string;
}

export function ChargeMixPanel({ optimized, manual, gradeName }: ChargeMixPanelProps) {
  const manualMassById = new Map(manual.lines.map((l) => [l.materialId, l.massKg]));
  const allMaterialIds = Array.from(
    new Set([
      ...optimized.lines.map((l) => l.materialId),
      ...manual.lines.map((l) => l.materialId),
    ]),
  );

  const optimizedById = new Map(optimized.lines.map((l) => [l.materialId, l]));
  const manualById = new Map(manual.lines.map((l) => [l.materialId, l]));

  return (
    <section
      aria-label="Optimal Charge Mix Recipe"
      className="rounded-2xl border border-[#1e293b] bg-[#111a24] p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Optimal Charge Mix Recipe — {gradeName}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Total Charge:{' '}
            <span className="font-mono-num text-slate-200">
              {optimized.totalChargeKg.toLocaleString('en-IN')} kg
            </span>{' '}
            • Heat Cost:{' '}
            <span className="font-mono-num font-semibold text-amber-300">
              {formatInr(optimized.totalCostInr)}
            </span>
          </p>
        </div>

        <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono-num text-xs font-medium text-emerald-300">
          {optimized.lines.length} Active Materials
        </span>
      </div>

      {/* Stacked Proportion Bar */}
      <div className="mt-4">
        <div
          className="flex h-7 w-full overflow-hidden rounded-xl border border-[#1e293b] bg-[#0b1118]"
          role="img"
          aria-label="Charge mix proportion bar"
        >
          {optimized.lines.map((line) => (
            <div
              key={line.materialId}
              style={{
                width: `${Math.max(line.sharePct, 0.5)}%`,
                backgroundColor: line.color,
              }}
              title={`${line.materialName}: ${line.sharePct.toFixed(1)}% (${line.massKg.toFixed(1)} kg)`}
              className="flex items-center justify-center border-r border-[#0b1118]/60 text-[10px] font-bold text-slate-950 transition-all last:border-r-0"
            >
              {line.sharePct >= 9 ? `${line.sharePct.toFixed(0)}%` : ''}
            </div>
          ))}
        </div>

        {/* Compact Legend */}
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {optimized.lines.map((line) => (
            <div key={line.materialId} className="flex items-center gap-1.5 text-xs text-slate-300">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: line.color }}
              />
              <span>{line.shortName}</span>
              <span className="font-mono-num text-slate-400">
                {line.sharePct.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recipe Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#1e293b] text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-2 pr-3 font-medium">Material</th>
              <th className="py-2 px-2 font-medium">Category</th>
              <th className="py-2 px-2 text-right font-medium">Optimized (kg)</th>
              <th className="py-2 px-2 text-right font-medium">Share</th>
              <th className="py-2 px-2 text-right font-medium">Manual (kg)</th>
              <th className="py-2 pl-2 text-right font-medium">Cost (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b]/60">
            {allMaterialIds.map((id) => {
              const opt = optimizedById.get(id);
              const man = manualById.get(id);
              const ref = opt ?? man!;
              const optMass = opt?.massKg ?? 0;
              const manMass = manualMassById.get(id) ?? 0;

              return (
                <tr key={id} className="hover:bg-[#162230]/50">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: ref.color }}
                      />
                      <span className="font-medium text-slate-200">{ref.materialName}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-slate-400">{ref.category}</td>
                  <td className="py-2.5 px-2 text-right font-mono-num font-semibold text-amber-300">
                    {optMass > 0 ? optMass.toFixed(1) : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">
                    {opt ? `${opt.sharePct.toFixed(1)}%` : '0.0%'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-num text-slate-400">
                    {manMass > 0 ? manMass.toFixed(1) : '—'}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono-num font-medium text-slate-200">
                    {opt ? formatInr(opt.costInr) : '₹0'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
