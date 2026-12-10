export type ElementSymbol = 'C' | 'Si' | 'Mn' | 'S' | 'P' | 'Cr';

export const ELEMENT_SYMBOLS: ElementSymbol[] = ['C', 'Si', 'Mn', 'S', 'P', 'Cr'];

export interface ElementBounds {
  min: number;
  max: number;
}

export type AlloyCategory = 'Ductile Iron' | 'Grey Iron' | 'Alloy Steel';

export interface AlloyGrade {
  id: string;
  name: string;
  application: string;
  category: AlloyCategory;
  targets: Record<ElementSymbol, ElementBounds>;
  manualBaselineShares: Record<string, number>;
}

export type MaterialCategory =
  | 'Base Scrap'
  | 'Pig Iron'
  | 'Returns'
  | 'Ferro-Alloy'
  | 'Carburizer';

export interface RawMaterial {
  id: string;
  name: string;
  shortName: string;
  category: MaterialCategory;
  defaultPricePerKg: number;
  minPricePerKg: number;
  maxPricePerKg: number;
  yieldPct: number;
  maxSharePct: number;
  color: string;
  composition: Record<ElementSymbol, number>;
}

export interface ChargeMixLine {
  materialId: string;
  materialName: string;
  shortName: string;
  category: RawMaterial['category'];
  color: string;
  massKg: number;
  sharePct: number;
  pricePerKg: number;
  costInr: number;
}

export interface ChargeMixResult {
  lines: ChargeMixLine[];
  totalChargeKg: number;
  totalMoltenMetalKg: number;
  totalCostInr: number;
  costPerMtInr: number;
  chemistry: Record<ElementSymbol, number>;
  inSpecCount: number;
  totalElements: number;
  isAllInSpec: boolean;
  outOfSpecElements: ElementSymbol[];
}

export interface MeltComparisonMetrics {
  optimized: ChargeMixResult;
  manual: ChargeMixResult;
  savingsPerHeatInr: number;
  savingsPerMtInr: number;
  savingsPct: number;
  monthlySavingsInr: number;
}

export interface SpectrometerDriftScenario {
  id: string;
  label: string;
  description: string;
  bathReading: Record<ElementSymbol, number>;
}

export interface TrimAdditionLine {
  materialId: string;
  materialName: string;
  addKg: number;
  costInr: number;
  reason: string;
}

export interface SpectrometerTrimResult {
  preTrimReading: Record<ElementSymbol, number>;
  preTrimOutOfSpec: ElementSymbol[];
  trimAdditions: TrimAdditionLine[];
  totalTrimKg: number;
  totalTrimCostInr: number;
  postTrimChemistry: Record<ElementSymbol, number>;
  postTrimOutOfSpec: ElementSymbol[];
  isSpecResolved: boolean;
}

export interface ChemistryChartRow {
  element: ElementSymbol;
  min: number;
  max: number;
  domainMin: number;
  domainMax: number;
  bandStartPct: number;
  bandWidthPct: number;
  manualPct: number;
  manualPosPct: number;
  optimizedPct: number;
  optimizedPosPct: number;
  inSpec: boolean;
  manualInSpec: boolean;
}
