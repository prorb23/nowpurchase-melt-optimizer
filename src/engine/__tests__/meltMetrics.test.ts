import { describe, expect, it } from 'vitest';
import { ALLOY_GRADES, RAW_MATERIALS, getDefaultPriceOverrides } from '../../data/foundryPresets';
import { buildChemistryChartRows, computeMeltComparison, formatInr } from '../meltMetrics';

describe('meltMetrics', () => {
  const defaultPrices = getDefaultPriceOverrides(RAW_MATERIALS);

  it('computes monthlySavingsInr = savingsPerHeatInr * heatsPerMonth', () => {
    const grade = ALLOY_GRADES[0];
    const heatsPerMonth = 120;
    const metrics = computeMeltComparison(grade, RAW_MATERIALS, defaultPrices, 1000, heatsPerMonth);

    expect(metrics.savingsPerHeatInr).toBeGreaterThan(0);
    expect(metrics.monthlySavingsInr).toBeCloseTo(metrics.savingsPerHeatInr * heatsPerMonth, 6);
    expect(metrics.savingsPct).toBeGreaterThan(0);
  });

  it('builds 6 chemistry chart rows with [0, 100] clamped SVG positions', () => {
    const grade = ALLOY_GRADES[0];
    const metrics = computeMeltComparison(grade, RAW_MATERIALS, defaultPrices, 1000, 120);
    const rows = buildChemistryChartRows(
      grade,
      metrics.optimized.chemistry,
      metrics.manual.chemistry,
    );

    expect(rows).toHaveLength(6);
    for (const row of rows) {
      expect(row.bandStartPct).toBeGreaterThanOrEqual(0);
      expect(row.bandStartPct).toBeLessThanOrEqual(100);
      expect(row.bandWidthPct).toBeGreaterThan(0);
      expect(row.manualPosPct).toBeGreaterThanOrEqual(0);
      expect(row.manualPosPct).toBeLessThanOrEqual(100);
      expect(row.optimizedPosPct).toBeGreaterThanOrEqual(0);
      expect(row.optimizedPosPct).toBeLessThanOrEqual(100);
      expect(row.inSpec).toBe(true);
    }
  });

  it('formats Indian currency cleanly using en-IN grouping', () => {
    expect(formatInr(124500)).toBe('₹1,24,500');
    expect(formatInr(4250)).toBe('₹4,250');
    expect(formatInr(-1500)).toBe('-₹1,500');
  });
});
