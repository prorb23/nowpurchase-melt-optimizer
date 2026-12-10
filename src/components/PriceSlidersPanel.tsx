import { RotateCcw, TrendingUp } from 'lucide-react';
import type { RawMaterial } from '../engine/types';

interface PriceSlidersPanelProps {
  materials: RawMaterial[];
  priceOverrides: Record<string, number>;
  onPriceChange: (materialId: string, price: number) => void;
  onResetPrices: () => void;
}

const CATEGORY_BADGE_STYLES: Record<RawMaterial['category'], string> = {
  'Base Scrap': 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  'Pig Iron': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  Returns: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  'Ferro-Alloy': 'border-purple-500/30 bg-purple-500/10 text-purple-300',
  Carburizer: 'border-slate-500/30 bg-slate-500/10 text-slate-300',
};

export function PriceSlidersPanel({
  materials,
  priceOverrides,
  onPriceChange,
  onResetPrices,
}: PriceSlidersPanelProps) {
  const hasAnyOverride = materials.some(
    (m) => Math.abs((priceOverrides[m.id] ?? m.defaultPricePerKg) - m.defaultPricePerKg) > 0.01,
  );

  return (
    <section
      aria-label="Raw Material Market Prices"
      className="flex flex-col rounded-2xl border border-[#1e293b] bg-[#111a24] p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Raw Material Market Prices (₹/kg)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Adjust spot procurement rates to re-optimize charge mix in real time
          </p>
        </div>

        <button
          type="button"
          onClick={onResetPrices}
          disabled={!hasAnyOverride}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1e293b] bg-[#162230] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-500/50 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Market Prices</span>
        </button>
      </div>

      <div className="mt-4 space-y-3.5">
        {materials.map((mat) => {
          const currentPrice = priceOverrides[mat.id] ?? mat.defaultPricePerKg;
          const delta = currentPrice - mat.defaultPricePerKg;

          return (
            <div
              key={mat.id}
              className="rounded-xl border border-[#1e293b]/80 bg-[#0d151e] px-3.5 py-2.5 transition hover:border-slate-700"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: mat.color }}
                  />
                  <span className="truncate text-xs font-semibold text-slate-200">{mat.name}</span>
                  <span
                    className={`hidden rounded border px-1.5 py-0.5 text-[10px] font-medium sm:inline-block ${CATEGORY_BADGE_STYLES[mat.category]}`}
                  >
                    {mat.category}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {Math.abs(delta) >= 0.25 && (
                    <span
                      className={`font-mono-num text-[10px] font-medium ${
                        delta > 0 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {delta > 0 ? `+₹${delta.toFixed(1)}` : `-₹${Math.abs(delta).toFixed(1)}`}
                    </span>
                  )}
                  <span className="font-mono-num text-sm font-semibold text-amber-300">
                    ₹{currentPrice.toFixed(2)}
                  </span>
                </div>
              </div>

              <input
                aria-label={`${mat.name} price per kg`}
                type="range"
                min={mat.minPricePerKg}
                max={mat.maxPricePerKg}
                step={0.5}
                value={currentPrice}
                onChange={(e) => onPriceChange(mat.id, Number(e.target.value))}
                className="foundry-slider mt-2 w-full"
              />

              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 font-mono-num">
                <span>₹{mat.minPricePerKg}</span>
                <span className="text-slate-400">
                  Yield {mat.yieldPct}% • Cap {mat.maxSharePct}%
                </span>
                <span>₹{mat.maxPricePerKg}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
