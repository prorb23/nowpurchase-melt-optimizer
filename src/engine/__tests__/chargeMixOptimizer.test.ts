import { describe, expect, it } from 'vitest';
import { ALLOY_GRADES, RAW_MATERIALS, getDefaultPriceOverrides } from '../../data/foundryPresets';
import { evaluateManualBaseline, optimizeChargeMix } from '../chargeMixOptimizer';

describe('chargeMixOptimizer', () => {
  const defaultPrices = getDefaultPriceOverrides(RAW_MATERIALS);

  it('conserves total charge mass within 0.05 kg for all 4 preset grades', () => {
    const heatSizeKg = 1000;
    for (const grade of ALLOY_GRADES) {
      const result = optimizeChargeMix(grade, RAW_MATERIALS, defaultPrices, heatSizeKg);
      const sumMass = result.lines.reduce((acc, line) => acc + line.massKg, 0);
      expect(Math.abs(sumMass - heatSizeKg)).toBeLessThanOrEqual(0.05);
      expect(Math.abs(result.totalChargeKg - heatSizeKg)).toBeLessThanOrEqual(0.05);
    }
  });

  it('achieves 100% chemistry compliance (isAllInSpec === true) for all 4 grades at default prices', () => {
    for (const grade of ALLOY_GRADES) {
      const result = optimizeChargeMix(grade, RAW_MATERIALS, defaultPrices, 1000);
      expect(result.isAllInSpec).toBe(true);
      expect(result.outOfSpecElements).toEqual([]);
      expect(result.inSpecCount).toBe(6);
    }
  });

  it('achieves strictly lower costPerMtInr than manualBaselineShares for all 4 grades', () => {
    for (const grade of ALLOY_GRADES) {
      const optimized = optimizeChargeMix(grade, RAW_MATERIALS, defaultPrices, 1000);
      const manual = evaluateManualBaseline(grade, RAW_MATERIALS, defaultPrices, 1000);
      expect(optimized.costPerMtInr).toBeLessThan(manual.costPerMtInr);
    }
  });

  it('shifts away from sg-pig-iron when its price spikes while remaining in spec', () => {
    const sgGrade = ALLOY_GRADES.find((g) => g.id === 'sg-iron-500-7')!;
    const baseResult = optimizeChargeMix(sgGrade, RAW_MATERIALS, defaultPrices, 1000);
    const baseSgShare =
      baseResult.lines.find((l) => l.materialId === 'sg-pig-iron')?.sharePct ?? 0;

    const spikedPrices = { ...defaultPrices, 'sg-pig-iron': 72 };
    const spikedResult = optimizeChargeMix(sgGrade, RAW_MATERIALS, spikedPrices, 1000);
    const spikedSgShare =
      spikedResult.lines.find((l) => l.materialId === 'sg-pig-iron')?.sharePct ?? 0;

    expect(spikedResult.isAllInSpec).toBe(true);
    expect(spikedSgShare).toBeLessThan(baseSgShare);
  });

  it('never violates operational maxSharePct caps', () => {
    const capById = new Map(RAW_MATERIALS.map((m) => [m.id, m.maxSharePct]));
    for (const grade of ALLOY_GRADES) {
      const result = optimizeChargeMix(grade, RAW_MATERIALS, defaultPrices, 1500);
      for (const line of result.lines) {
        const cap = capById.get(line.materialId) ?? 100;
        expect(line.sharePct).toBeLessThanOrEqual(cap + 0.01);
      }
    }
  });
});
