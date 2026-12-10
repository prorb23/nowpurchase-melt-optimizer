import {
  ELEMENT_SYMBOLS,
  type AlloyGrade,
  type ChargeMixLine,
  type ChargeMixResult,
  type ElementSymbol,
  type RawMaterial,
} from './types';

const PENALTY_LAMBDA = 500_000_000;
const LINEAR_PENALTY = 100_000;
const STEP_SIZES = [0.05, 0.02, 0.01, 0.005, 0.002, 0.0005, 0.0001];

function resolvePrice(material: RawMaterial, priceOverrides: Record<string, number>): number {
  const override = priceOverrides[material.id];
  return Number.isFinite(override) && override > 0 ? override : material.defaultPricePerKg;
}

/**
 * Evaluates a charge mix given exact material masses (kg) against the alloy grade's targets.
 */
export function evaluateChargeMix(
  grade: AlloyGrade,
  materials: RawMaterial[],
  priceOverrides: Record<string, number>,
  massesKg: number[],
): ChargeMixResult {
  let totalChargeKg = 0;
  let totalMoltenMetalKg = 0;
  let totalCostInr = 0;

  const effectiveElementKg: Record<ElementSymbol, number> = {
    C: 0,
    Si: 0,
    Mn: 0,
    S: 0,
    P: 0,
    Cr: 0,
  };

  for (let i = 0; i < materials.length; i++) {
    const mass = Math.max(0, massesKg[i] ?? 0);
    if (mass <= 0) continue;

    const mat = materials[i];
    const yieldFactor = mat.yieldPct / 100;
    const price = resolvePrice(mat, priceOverrides);

    totalChargeKg += mass;
    totalMoltenMetalKg += mass * yieldFactor;
    totalCostInr += mass * price;

    for (const el of ELEMENT_SYMBOLS) {
      effectiveElementKg[el] += mass * (mat.composition[el] / 100) * yieldFactor;
    }
  }

  const chemistry: Record<ElementSymbol, number> = {
    C: 0,
    Si: 0,
    Mn: 0,
    S: 0,
    P: 0,
    Cr: 0,
  };

  if (totalMoltenMetalKg > 0) {
    for (const el of ELEMENT_SYMBOLS) {
      chemistry[el] = (effectiveElementKg[el] / totalMoltenMetalKg) * 100;
    }
  }

  const outOfSpecElements: ElementSymbol[] = [];
  for (const el of ELEMENT_SYMBOLS) {
    const bounds = grade.targets[el];
    const val = chemistry[el];
    if (val < bounds.min - 1e-6 || val > bounds.max + 1e-6) {
      outOfSpecElements.push(el);
    }
  }

  const lines: ChargeMixLine[] = [];
  for (let i = 0; i < materials.length; i++) {
    const mass = Math.max(0, massesKg[i] ?? 0);
    if (mass <= 0) continue;
    const mat = materials[i];
    const price = resolvePrice(mat, priceOverrides);
    lines.push({
      materialId: mat.id,
      materialName: mat.name,
      shortName: mat.shortName,
      category: mat.category,
      color: mat.color,
      massKg: mass,
      sharePct: totalChargeKg > 0 ? (mass / totalChargeKg) * 100 : 0,
      pricePerKg: price,
      costInr: mass * price,
    });
  }

  lines.sort((a, b) => b.massKg - a.massKg);

  const costPerMtInr = totalChargeKg > 0 ? (totalCostInr / totalChargeKg) * 1000 : 0;

  return {
    lines,
    totalChargeKg,
    totalMoltenMetalKg,
    totalCostInr,
    costPerMtInr,
    chemistry,
    inSpecCount: ELEMENT_SYMBOLS.length - outOfSpecElements.length,
    totalElements: ELEMENT_SYMBOLS.length,
    isAllInSpec: outOfSpecElements.length === 0,
    outOfSpecElements,
  };
}

/**
 * Evaluates the grade's traditional manual baseline recipe scaled to heatSizeKg.
 */
export function evaluateManualBaseline(
  grade: AlloyGrade,
  materials: RawMaterial[],
  priceOverrides: Record<string, number>,
  heatSizeKg: number,
): ChargeMixResult {
  const rawShares = materials.map((m) => Math.max(0, grade.manualBaselineShares[m.id] ?? 0));
  const sumShares = rawShares.reduce((acc, v) => acc + v, 0);
  const masses =
    sumShares > 0
      ? rawShares.map((s) => (s / sumShares) * heatSizeKg)
      : materials.map(() => heatSizeKg / materials.length);

  return evaluateChargeMix(grade, materials, priceOverrides, masses);
}

/**
 * Projects an arbitrary non-negative share vector onto the capped simplex:
 * 0 <= s_i <= caps[i], sum(s_i) = 1.
 */
function projectOntoCappedSimplex(shares: number[], caps: number[]): number[] {
  const s = shares.map((v, i) => Math.min(caps[i], Math.max(0, v)));
  let sum = s.reduce((acc, v) => acc + v, 0);

  if (sum <= 1e-12) {
    // Fallback to uniform before water-filling
    for (let i = 0; i < s.length; i++) {
      s[i] = Math.min(caps[i], 1 / s.length);
    }
    sum = s.reduce((acc, v) => acc + v, 0);
  }

  // Iteratively distribute/trim residual across non-saturated coordinates
  for (let iter = 0; iter < 50; iter++) {
    const diff = 1 - sum;
    if (Math.abs(diff) < 1e-12) break;

    if (diff > 0) {
      let room = 0;
      for (let i = 0; i < s.length; i++) {
        room += Math.max(0, caps[i] - s[i]);
      }
      if (room <= 1e-12) break;
      for (let i = 0; i < s.length; i++) {
        const capRoom = Math.max(0, caps[i] - s[i]);
        s[i] += diff * (capRoom / room);
      }
    } else {
      let available = 0;
      for (let i = 0; i < s.length; i++) {
        available += s[i];
      }
      if (available <= 1e-12) break;
      for (let i = 0; i < s.length; i++) {
        s[i] = Math.max(0, s[i] + diff * (s[i] / available));
      }
    }
    sum = s.reduce((acc, v) => acc + v, 0);
  }

  return s;
}

function computeObjective(
  shares: number[],
  grade: AlloyGrade,
  materials: RawMaterial[],
  prices: number[],
): number {
  let moltenPerKg = 0;
  let costPerKg = 0;
  const effEl: Record<ElementSymbol, number> = { C: 0, Si: 0, Mn: 0, S: 0, P: 0, Cr: 0 };

  for (let i = 0; i < materials.length; i++) {
    const s = shares[i];
    if (s <= 0) continue;
    const mat = materials[i];
    const y = mat.yieldPct / 100;
    moltenPerKg += s * y;
    costPerKg += s * prices[i];
    for (const el of ELEMENT_SYMBOLS) {
      effEl[el] += s * (mat.composition[el] / 100) * y;
    }
  }

  if (moltenPerKg <= 1e-9) return Number.POSITIVE_INFINITY;

  const costPerMt = costPerKg * 1000;
  let penalty = 0;

  for (const el of ELEMENT_SYMBOLS) {
    const pct = (effEl[el] / moltenPerKg) * 100;
    const { min, max } = grade.targets[el];
    const span = Math.max(0.01, max - min);
    const safeMin = min > 0 ? min + span * 0.005 : 0;
    const safeMax = max - span * 0.005;

    if (pct < safeMin) {
      const d = safeMin - pct;
      penalty += PENALTY_LAMBDA * d * d + LINEAR_PENALTY * d;
    } else if (pct > safeMax) {
      const d = pct - safeMax;
      penalty += PENALTY_LAMBDA * d * d + LINEAR_PENALTY * d;
    }
  }

  return costPerMt + penalty;
}

function runCoordinateDescent(
  initialShares: number[],
  caps: number[],
  grade: AlloyGrade,
  materials: RawMaterial[],
  prices: number[],
): { shares: number[]; obj: number } {
  const s = projectOntoCappedSimplex(initialShares, caps);
  let currentObj = computeObjective(s, grade, materials, prices);
  const n = s.length;

  for (const delta of STEP_SIZES) {
    for (let pass = 0; pass < 80; pass++) {
      let improved = false;
      for (let i = 0; i < n; i++) {
        if (s[i] + delta > caps[i] + 1e-12) continue;
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          if (s[j] - delta < -1e-12) continue;

          const nextI = Math.min(caps[i], s[i] + delta);
          const actualDelta = nextI - s[i];
          if (actualDelta <= 1e-12 || s[j] - actualDelta < -1e-12) continue;

          const prevI = s[i];
          const prevJ = s[j];
          s[i] = nextI;
          s[j] = Math.max(0, prevJ - actualDelta);

          const nextObj = computeObjective(s, grade, materials, prices);
          if (nextObj < currentObj - 1e-6) {
            currentObj = nextObj;
            improved = true;
          } else {
            s[i] = prevI;
            s[j] = prevJ;
          }
        }
      }
      if (!improved) break;
    }
  }

  return { shares: s, obj: currentObj };
}

/**
 * Deterministic multi-start projected coordinate-descent charge-mix optimizer.
 * Minimizes ₹/MT while strictly enforcing elemental chemistry bounds and material caps.
 */
export function optimizeChargeMix(
  grade: AlloyGrade,
  materials: RawMaterial[],
  priceOverrides: Record<string, number>,
  heatSizeKg: number,
): ChargeMixResult {
  const safeHeatSize = Math.max(1, heatSizeKg);
  const caps = materials.map((m) => m.maxSharePct / 100);
  const prices = materials.map((m) => resolvePrice(m, priceOverrides));

  // Start A: Grade's manual baseline shares
  const manualSeed = materials.map((m) => (grade.manualBaselineShares[m.id] ?? 0) / 100);

  // Start B: Uniform feasible shares
  const uniformSeed = materials.map(() => 1 / materials.length);

  const solA = runCoordinateDescent(manualSeed, caps, grade, materials, prices);
  const solB = runCoordinateDescent(uniformSeed, caps, grade, materials, prices);

  const bestShares = solA.obj <= solB.obj ? solA.shares : solB.shares;

  // Scale to heatSizeKg and prune negligible lines (< 0.1 kg) while preserving exact sum & caps
  let masses = bestShares.map((s) => s * safeHeatSize);
  const filteredShares = bestShares.map((s, idx) => (masses[idx] < 0.1 ? 0 : s));
  const filteredSum = filteredShares.reduce((acc, v) => acc + v, 0);

  if (filteredSum > 0) {
    const renormShares = projectOntoCappedSimplex(filteredShares, caps);
    masses = renormShares.map((s) => s * safeHeatSize);
  }

  return evaluateChargeMix(grade, materials, priceOverrides, masses);
}
