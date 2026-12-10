import { describe, expect, it } from 'vitest';
import { ALLOY_GRADES, RAW_MATERIALS, getDefaultPriceOverrides } from '../../data/foundryPresets';
import { optimizeChargeMix } from '../chargeMixOptimizer';
import { computeSpectrometerTrim, generateDriftScenarios } from '../spectrometerSimulator';

describe('spectrometerSimulator', () => {
  const defaultPrices = getDefaultPriceOverrides(RAW_MATERIALS);

  it('resolves all 3 drift scenarios to isSpecResolved === true for SG Iron 500/7 and Alloy Steel EN-19', () => {
    const targetIds = ['sg-iron-500-7', 'alloy-steel-en19'];
    for (const id of targetIds) {
      const grade = ALLOY_GRADES.find((g) => g.id === id)!;
      const baseMix = optimizeChargeMix(grade, RAW_MATERIALS, defaultPrices, 1000);
      const scenarios = generateDriftScenarios(grade, baseMix.chemistry);

      expect(scenarios).toHaveLength(3);

      for (const scenario of scenarios) {
        const trim = computeSpectrometerTrim(
          grade,
          baseMix.totalMoltenMetalKg,
          scenario.bathReading,
          RAW_MATERIALS,
          defaultPrices,
        );
        expect(trim.trimAdditions.length).toBeGreaterThan(0);
        expect(trim.isSpecResolved).toBe(true);
        expect(trim.postTrimOutOfSpec).toEqual([]);
      }
    }
  });

  it('triggers crca-scrap dilution on the High Sulfur Pickup scenario', () => {
    const sgGrade = ALLOY_GRADES.find((g) => g.id === 'sg-iron-500-7')!;
    const baseMix = optimizeChargeMix(sgGrade, RAW_MATERIALS, defaultPrices, 1000);
    const scenarios = generateDriftScenarios(sgGrade, baseMix.chemistry);
    const highSulfur = scenarios.find((s) => s.id === 'high-sulfur')!;

    const trim = computeSpectrometerTrim(
      sgGrade,
      baseMix.totalMoltenMetalKg,
      highSulfur.bathReading,
      RAW_MATERIALS,
      defaultPrices,
    );

    const crcaLine = trim.trimAdditions.find((a) => a.materialId === 'crca-scrap');
    expect(crcaLine).toBeDefined();
    expect(crcaLine!.addKg).toBeGreaterThan(0);
  });

  it('triggers cpc-carburizer addition with positive costInr on Low Carbon scenario', () => {
    const sgGrade = ALLOY_GRADES.find((g) => g.id === 'sg-iron-500-7')!;
    const baseMix = optimizeChargeMix(sgGrade, RAW_MATERIALS, defaultPrices, 1000);
    const scenarios = generateDriftScenarios(sgGrade, baseMix.chemistry);
    const lowC = scenarios.find((s) => s.id === 'low-c-si')!;

    const trim = computeSpectrometerTrim(
      sgGrade,
      baseMix.totalMoltenMetalKg,
      lowC.bathReading,
      RAW_MATERIALS,
      defaultPrices,
    );

    const cpcLine = trim.trimAdditions.find((a) => a.materialId === 'cpc-carburizer');
    expect(cpcLine).toBeDefined();
    expect(cpcLine!.costInr).toBeGreaterThan(0);
  });

  it('returns 0 trim additions when bath reading is already in spec', () => {
    const sgGrade = ALLOY_GRADES.find((g) => g.id === 'sg-iron-500-7')!;
    const baseMix = optimizeChargeMix(sgGrade, RAW_MATERIALS, defaultPrices, 1000);

    const trim = computeSpectrometerTrim(
      sgGrade,
      baseMix.totalMoltenMetalKg,
      baseMix.chemistry,
      RAW_MATERIALS,
      defaultPrices,
    );

    expect(trim.preTrimOutOfSpec).toEqual([]);
    expect(trim.trimAdditions).toHaveLength(0);
    expect(trim.totalTrimKg).toBe(0);
    expect(trim.totalTrimCostInr).toBe(0);
    expect(trim.isSpecResolved).toBe(true);
  });
});
