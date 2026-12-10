import { CheckCircle2, FlaskConical, XCircle } from 'lucide-react';
import { buildChemistryChartRows } from '../engine/meltMetrics';
import type { AlloyGrade, ElementSymbol } from '../engine/types';

interface ChemistryComplianceChartProps {
  grade: AlloyGrade;
  optimizedChem: Record<ElementSymbol, number>;
  manualChem: Record<ElementSymbol, number>;
}

export function ChemistryComplianceChart({
  grade,
  optimizedChem,
  manualChem,
}: ChemistryComplianceChartProps) {
  const rows = buildChemistryChartRows(grade, optimizedChem, manualChem);

  return (
    <section
      aria-label="Target Chemistry Compliance Chart"
      className="rounded-2xl border border-[#1e293b] bg-[#111a24] p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Target Chemistry Compliance (Weight %)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Yield-adjusted molten bath analysis vs. {grade.name} specification band
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm border border-emerald-500/50 bg-emerald-500/20" />
            Target Band
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rotate-45 bg-slate-400" />
            Manual Mix
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Optimized Mix
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {rows.map((row) => {
          const decimals = row.element === 'S' || row.element === 'P' ? 3 : 2;
          return (
            <div
              key={row.element}
              className="grid grid-cols-[44px_110px_1fr_84px] items-center gap-3 rounded-xl border border-[#1e293b]/70 bg-[#0d151e] px-3 py-2"
            >
              {/* Element Symbol */}
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-sm font-bold text-slate-100">
                  {row.element}
                </span>
              </div>

              {/* Spec Range */}
              <div className="font-mono-num text-[11px] text-slate-400">
                [{row.min.toFixed(decimals)} – {row.max.toFixed(decimals)}%]
              </div>

              {/* SVG Range Bar */}
              <div className="w-full">
                <svg
                  viewBox="0 0 240 24"
                  className="h-6 w-full overflow-visible"
                  role="img"
                  aria-label={`${row.element} compliance bar`}
                >
                  {/* Full track */}
                  <rect
                    x={0}
                    y={9}
                    width={240}
                    height={6}
                    rx={3}
                    fill="#1e293b"
                  />

                  {/* Target emerald band */}
                  <rect
                    x={(row.bandStartPct / 100) * 240}
                    y={5}
                    width={Math.max(4, (row.bandWidthPct / 100) * 240)}
                    height={14}
                    rx={3}
                    fill="rgba(16, 185, 129, 0.22)"
                    stroke="#10b981"
                    strokeWidth={1.2}
                  />

                  {/* Manual diamond marker */}
                  <g
                    transform={`translate(${(row.manualPosPct / 100) * 240}, 12)`}
                  >
                    <polygon
                      points="0,-5 5,0 0,5 -5,0"
                      fill="#94a3b8"
                      stroke="#0b1118"
                      strokeWidth={1}
                    />
                  </g>

                  {/* Optimized circle marker */}
                  <circle
                    cx={(row.optimizedPosPct / 100) * 240}
                    cy={12}
                    r={5.5}
                    fill={row.inSpec ? '#f59e0b' : '#f43f5e'}
                    stroke="#0b1118"
                    strokeWidth={1.5}
                  />
                </svg>
              </div>

              {/* Optimized Readout + Status */}
              <div className="flex items-center justify-end gap-1.5 font-mono-num text-xs font-semibold">
                <span className={row.inSpec ? 'text-amber-300' : 'text-rose-400'}>
                  {row.optimizedPct.toFixed(decimals)}%
                </span>
                {row.inSpec ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
