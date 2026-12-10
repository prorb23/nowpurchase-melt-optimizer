import {
  ELEMENT_SYMBOLS,
  type AlloyGrade,
  type ElementSymbol,
  type RawMaterial,
  type SpectrometerDriftScenario,
  type SpectrometerTrimResult,
  type TrimAdditionLine,
} from './types';

function resolvePrice(material: RawMaterial, priceOverrides: Record<string, number>): number {
  const override = priceOverrides[material.id];
  return Number.isFinite(override) && override > 0 ? override : material.defaultPricePerKg;
}

function getOutOfSpecElements(
  grade: AlloyGrade,
  chemistry: Record<ElementSymbol, number>,
): ElementSymbol[] {
  const out: ElementSymbol[] = [];
  for (const el of ELEMENT_SYMBOLS) {
    const { min, max } = grade.targets[el];
    const val = chemistry[el];
    if (val < min - 1e-6 || val > max + 1e-6) {
      out.push(el);
    }
  }
  return out;
}

/**
 * Generates 3 realistic mid-heat spectrometer drift scenarios tailored to the selected alloy grade.
 */
export function generateDriftScenarios(
  grade: AlloyGrade,
  baseChemistry: Record<ElementSymbol, number>,
): SpectrometerDriftScenario[] {
  const lowCarbonSi: Record<ElementSymbol, number> = {
    ...baseChemistry,
    C: Math.max(0.05, Number((grade.targets.C.min - 0.18).toFixed(3))),
    Si: Math.max(0.02, Number((grade.targets.Si.min - Math.min(0.22, grade.targets.Si.min * 0.65)).toFixed(3))),
  };

  const highSulfur: Record<ElementSymbol, number> = {
    ...baseChemistry,
    S: Number((grade.targets.S.max + 0.012).toFixed(3)),
  };

  const alloyFade: Record<ElementSymbol, number> = {
    ...baseChemistry,
    Mn: Math.max(0.02, Number((grade.targets.Mn.min - 0.15).toFixed(3))),
    Cr:
      grade.targets.Cr.min > 0
        ? Math.max(0.05, Number((grade.targets.Cr.min - 0.18).toFixed(3)))
        : baseChemistry.Cr,
  };

  return [
    {
      id: 'low-c-si',
      label: 'Low Carbon & Silicon Fade',
      description: 'Extended furnace holding oxidized bath C and Si below specification.',
      bathReading: lowCarbonSi,
    },
    {
      id: 'high-sulfur',
      label: 'High Sulfur Pickup',
      description: 'High-S scrap pocket spiked bath sulfur above upper limit; requires CRCA dilution.',
      bathReading: highSulfur,
    },
    {
      id: 'alloy-fade',
      label: 'Alloy Fade (Mn / Cr Loss)',
      description:
        grade.targets.Cr.min > 0
          ? 'Slag oxidation depleted Mn and Cr below target band.'
          : 'Manganese oxidation dropped bath Mn below target minimum.',
      bathReading: alloyFade,
    },
  ];
}

const TRIM_MATERIAL_MAP: Array<{ element: ElementSymbol; materialId: string; reason: string }> = [
  { element: 'Cr', materialId: 'fe-cr-65', reason: 'Restore Cr to target band' },
  { element: 'Mn', materialId: 'fe-mn-75', reason: 'Restore Mn to target band' },
  { element: 'Si', materialId: 'fe-si-75', reason: 'Restore Si to target band' },
  { element: 'C', materialId: 'cpc-carburizer', reason: 'Restore Carbon to target band' },
];

/**
 * Computes exact corrective dilution and ferro-alloy/carburizer trim additions (kg & ₹)
 * to bring an off-spec molten bath back into specification.
 */
export function computeSpectrometerTrim(
  grade: AlloyGrade,
  bathMassKg: number,
  bathReading: Record<ElementSymbol, number>,
  materials: RawMaterial[],
  priceOverrides: Record<string, number>,
): SpectrometerTrimResult {
  const preTrimOutOfSpec = getOutOfSpecElements(grade, bathReading);
  const materialById = new Map(materials.map((m) => [m.id, m]));

  let currentMoltenKg = Math.max(1, bathMassKg);
  const currentElKg: Record<ElementSymbol, number> = {
    C: currentMoltenKg * (bathReading.C / 100),
    Si: currentMoltenKg * (bathReading.Si / 100),
    Mn: currentMoltenKg * (bathReading.Mn / 100),
    S: currentMoltenKg * (bathReading.S / 100),
    P: currentMoltenKg * (bathReading.P / 100),
    Cr: currentMoltenKg * (bathReading.Cr / 100),
  };

  const trimAdditions: TrimAdditionLine[] = [];

  const rawAdditions = new Map<string, { mat: RawMaterial; addKg: number; reasons: Set<string> }>();

  const applyMaterialAddition = (mat: RawMaterial, addKg: number, reason: string) => {
    if (addKg <= 0.01) return;
    const y = mat.yieldPct / 100;

    currentMoltenKg += addKg * y;
    for (const el of ELEMENT_SYMBOLS) {
      currentElKg[el] += addKg * y * (mat.composition[el] / 100);
    }

    const existing = rawAdditions.get(mat.id);
    if (existing) {
      existing.addKg += addKg;
      existing.reasons.add(reason);
    } else {
      rawAdditions.set(mat.id, { mat, addKg, reasons: new Set([reason]) });
    }
  };

  const crca = materialById.get('crca-scrap');

  // Run up to 3 dilute-then-boost cycles so high-C ferro-alloy additions never leave C > max
  for (let cycle = 0; cycle < 3; cycle++) {
    let changed = false;

    // Step 1: Dilution for excess S, P, Cr, or C using low-impurity CRCA Steel Scrap
    if (crca) {
      let requiredDilutionKg = 0;
      const excessReasons: string[] = [];

      for (const el of ['S', 'P', 'Cr', 'C'] as ElementSymbol[]) {
        const currentPct = (currentElKg[el] / currentMoltenKg) * 100;
        const { min, max } = grade.targets[el];
        if (currentPct > max + 1e-6) {
          const margin = el === 'C' ? Math.min(0.015, (max - min) * 0.25) : 0.002;
          const targetPct = Math.max(min, max - margin);
          const cDil = crca.composition[el] / 100;
          const tFrac = targetPct / 100;
          const yDil = crca.yieldPct / 100;

          if (tFrac > cDil && yDil > 0) {
            const neededMolten = (currentElKg[el] - tFrac * currentMoltenKg) / (tFrac - cDil);
            const neededChargeKg = neededMolten / yDil;
            if (neededChargeKg > requiredDilutionKg) {
              requiredDilutionKg = neededChargeKg;
            }
            excessReasons.push(el);
          }
        }
      }

      if (requiredDilutionKg > 0.01) {
        applyMaterialAddition(
          crca,
          requiredDilutionKg,
          `Dilute excess ${excessReasons.join(', ')} below upper limit`,
        );
        changed = true;
      }
    }

    // Step 2: Boost deficient elements (Cr -> Mn -> Si -> C order prevents carbon overshoot)
    for (const { element, materialId, reason } of TRIM_MATERIAL_MAP) {
      const mat = materialById.get(materialId);
      if (!mat) continue;

      const currentPct = (currentElKg[element] / currentMoltenKg) * 100;
      const { min, max } = grade.targets[element];
      if (currentPct < min - 1e-6) {
        const targetPct = min + 0.25 * (max - min);
        const tFrac = targetPct / 100;
        const cTrim = mat.composition[element] / 100;
        const yTrim = mat.yieldPct / 100;

        if (cTrim > tFrac && yTrim > 0) {
          const addKg =
            (tFrac * currentMoltenKg - currentElKg[element]) / (yTrim * (cTrim - tFrac));
          if (addKg > 0.01) {
            applyMaterialAddition(mat, addKg, reason);
            changed = true;
          }
        }
      }
    }

    if (!changed) break;
  }

  for (const { mat, addKg, reasons } of rawAdditions.values()) {
    const roundedKg = Number(addKg.toFixed(2));
    const price = resolvePrice(mat, priceOverrides);
    trimAdditions.push({
      materialId: mat.id,
      materialName: mat.name,
      addKg: roundedKg,
      costInr: roundedKg * price,
      reason: Array.from(reasons).join('; '),
    });
  }

  const postTrimChemistry: Record<ElementSymbol, number> = {
    C: 0,
    Si: 0,
    Mn: 0,
    S: 0,
    P: 0,
    Cr: 0,
  };
  for (const el of ELEMENT_SYMBOLS) {
    postTrimChemistry[el] = (currentElKg[el] / currentMoltenKg) * 100;
  }

  const postTrimOutOfSpec = getOutOfSpecElements(grade, postTrimChemistry);
  const totalTrimKg = trimAdditions.reduce((acc, item) => acc + item.addKg, 0);
  const totalTrimCostInr = trimAdditions.reduce((acc, item) => acc + item.costInr, 0);

  return {
    preTrimReading: { ...bathReading },
    preTrimOutOfSpec,
    trimAdditions,
    totalTrimKg,
    totalTrimCostInr,
    postTrimChemistry,
    postTrimOutOfSpec,
    isSpecResolved: postTrimOutOfSpec.length === 0,
  };
}
