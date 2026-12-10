import { useMemo, useState } from 'react';
import { ChargeMixPanel } from './components/ChargeMixPanel';
import { ChemistryComplianceChart } from './components/ChemistryComplianceChart';
import { Header } from './components/Header';
import { KpiGrid } from './components/KpiGrid';
import { PriceSlidersPanel } from './components/PriceSlidersPanel';
import { SpectrometerTrimPanel } from './components/SpectrometerTrimPanel';
import { ALLOY_GRADES, RAW_MATERIALS, getDefaultPriceOverrides } from './data/foundryPresets';
import { computeMeltComparison } from './engine/meltMetrics';
import { computeSpectrometerTrim, generateDriftScenarios } from './engine/spectrometerSimulator';

export function App() {
  const [selectedGradeId, setSelectedGradeId] = useState<string>(ALLOY_GRADES[0].id);
  const [heatSizeKg, setHeatSizeKg] = useState<number>(1000);
  const [heatsPerMonth, setHeatsPerMonth] = useState<number>(120);
  const [priceOverrides, setPriceOverrides] = useState<Record<string, number>>(() =>
    getDefaultPriceOverrides(RAW_MATERIALS),
  );
  const [activeScenarioIndex, setActiveScenarioIndex] = useState<number>(0);

  const selectedGrade = useMemo(
    () => ALLOY_GRADES.find((g) => g.id === selectedGradeId) ?? ALLOY_GRADES[0],
    [selectedGradeId],
  );

  const metrics = useMemo(
    () =>
      computeMeltComparison(
        selectedGrade,
        RAW_MATERIALS,
        priceOverrides,
        heatSizeKg,
        heatsPerMonth,
      ),
    [selectedGrade, priceOverrides, heatSizeKg, heatsPerMonth],
  );

  const driftScenarios = useMemo(
    () => generateDriftScenarios(selectedGrade, metrics.optimized.chemistry),
    [selectedGrade, metrics.optimized.chemistry],
  );

  const activeScenario = driftScenarios[activeScenarioIndex] ?? driftScenarios[0];

  const trimResult = useMemo(
    () =>
      computeSpectrometerTrim(
        selectedGrade,
        metrics.optimized.totalMoltenMetalKg,
        activeScenario.bathReading,
        RAW_MATERIALS,
        priceOverrides,
      ),
    [selectedGrade, metrics.optimized.totalMoltenMetalKg, activeScenario, priceOverrides],
  );

  const handlePriceChange = (materialId: string, price: number) => {
    setPriceOverrides((prev) => ({
      ...prev,
      [materialId]: price,
    }));
  };

  const handleResetPrices = () => {
    setPriceOverrides(getDefaultPriceOverrides(RAW_MATERIALS));
  };

  const handleCycleScenario = () => {
    setActiveScenarioIndex((prev) => (prev + 1) % driftScenarios.length);
  };

  return (
    <div className="min-h-screen bg-[#0b1118] text-slate-100">
      <Header
        grades={ALLOY_GRADES}
        selectedGradeId={selectedGrade.id}
        onSelectGrade={(id) => {
          setSelectedGradeId(id);
          setActiveScenarioIndex(0);
        }}
        heatSizeKg={heatSizeKg}
        onHeatSizeChange={setHeatSizeKg}
        heatsPerMonth={heatsPerMonth}
        onHeatsPerMonthChange={setHeatsPerMonth}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <KpiGrid metrics={metrics} heatsPerMonth={heatsPerMonth} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <PriceSlidersPanel
              materials={RAW_MATERIALS}
              priceOverrides={priceOverrides}
              onPriceChange={handlePriceChange}
              onResetPrices={handleResetPrices}
            />
          </div>

          <div className="space-y-6 lg:col-span-7">
            <ChargeMixPanel
              optimized={metrics.optimized}
              manual={metrics.manual}
              gradeName={selectedGrade.name}
            />
            <ChemistryComplianceChart
              grade={selectedGrade}
              optimizedChem={metrics.optimized.chemistry}
              manualChem={metrics.manual.chemistry}
            />
          </div>
        </div>

        <SpectrometerTrimPanel
          grade={selectedGrade}
          bathMassKg={metrics.optimized.totalMoltenMetalKg}
          scenarios={driftScenarios}
          activeScenarioIndex={activeScenarioIndex}
          onSelectScenario={setActiveScenarioIndex}
          onCycleScenario={handleCycleScenario}
          trimResult={trimResult}
        />
      </main>

      <footer className="border-t border-[#1e293b] py-5 text-center text-xs text-slate-500">
        Built for <span className="font-semibold text-slate-300">NowPurchase MetalCloud</span> •
        Deterministic Induction-Furnace Charge-Mix &amp; Spectrometer Trim Simulator
      </footer>
    </div>
  );
}

export default App;
