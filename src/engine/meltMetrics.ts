import { evaluateManualBaseline, optimizeChargeMix } from './chargeMixOptimizer';
import {
  ELEMENT_SYMBOLS,
  type AlloyGrade,
  type ChemistryChartRow,
  type ElementSymbol,
  type MeltComparisonMetrics,
  type RawMaterial,
} from './types';

/**
 * Formats an INR amount using Indian numbering conventions (e.g. ₹1,24,500).
 */
export function formatInr(amount: number, decimals = 0): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(safe));
  return safe < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

/**
 * Computes full side-by-side comparison between optimized charge mix and manual baseline.
 */
export function computeMeltComparison(
  grade: AlloyGrade,
  materials: RawMaterial[],
  priceOverrides: Record<string, number>,
  heatSizeKg: number,
  heatsPerMonth: number,
): MeltComparisonMetrics {
  const optimized = optimizeChargeMix(grade, materials, priceOverrides, heatSizeKg);
  const manual = evaluateManualBaseline(grade, materials, priceOverrides, heatSizeKg);

  const savingsPerHeatInr = manual.totalCostInr - optimized.totalCostInr;
  const savingsPerMtInr = manual.costPerMtInr - optimized.costPerMtInr;
  const savingsPct =
    manual.costPerMtInr > 0 ? (savingsPerMtInr / manual.costPerMtInr) * 100 : 0;
  const monthlySavingsInr = savingsPerHeatInr * Math.max(0, heatsPerMonth);

  return {
    optimized,
    manual,
    savingsPerHeatInr,
    savingsPerMtInr,
    savingsPct,
    monthlySavingsInr,
  };
}

function clamp01to100(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/**
 * Builds normalized [0, 100] SVG chart geometry for all 6 elemental chemistry bands.
 */
export function buildChemistryChartRows(
  grade: AlloyGrade,
  optimizedChem: Record<ElementSymbol, number>,
  manualChem: Record<ElementSymbol, number>,
): ChemistryChartRow[] {
  return ELEMENT_SYMBOLS.map((element) => {
    const { min, max } = grade.targets[element];
    const manualPct = manualChem[element] ?? 0;
    const optimizedPct = optimizedChem[element] ?? 0;

    const span = Math.max(max - min, 0.015);
    const pad = span * 0.45;
    const domainMin = Math.max(0, min === 0 ? 0 : min - pad);
    const domainMax = Math.max(max + pad, optimizedPct + span * 0.12, manualPct + span * 0.12);
    const domainSpan = Math.max(domainMax - domainMin, 1e-6);

    const toPctPos = (val: number) => clamp01to100(((val - domainMin) / domainSpan) * 100);

    const bandStartPct = toPctPos(min);
    const bandEndPct = toPctPos(max);
    const bandWidthPct = Math.max(1.5, bandEndPct - bandStartPct);

    const inSpec = optimizedPct >= min - 1e-6 && optimizedPct <= max + 1e-6;
    const manualInSpec = manualPct >= min - 1e-6 && manualPct <= max + 1e-6;

    return {
      element,
      min,
      max,
      domainMin,
      domainMax,
      bandStartPct,
      bandWidthPct,
      manualPct,
      manualPosPct: toPctPos(manualPct),
      optimizedPct,
      optimizedPosPct: toPctPos(optimizedPct),
      inSpec,
      manualInSpec,
    };
  });
}
