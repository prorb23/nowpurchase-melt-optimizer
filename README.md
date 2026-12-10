# NowPurchase MetalCloud • Metal Scrap Mix & Melt-Cost Optimizer

An interactive, 100% client-side induction-furnace **charge-mix optimizer** and **live spectrometer trim simulator** tailored for Indian metal foundries and **NowPurchase MetalCloud** workflows.

## Features

- **4 Indian Foundry Alloy Grades:** `SG Iron 500/7` (Auto Brake Caliper), `Grey Cast Iron FG-260` (Pump Housing), `Ductile Iron GGG-40` (Valve Body), and `Alloy Steel EN-19` (Forged Shaft).
- **Deterministic Constrained Charge-Mix Solver:** Multi-start projected coordinate-descent optimizer over 9 raw materials (`CRCA Steel Scrap`, `Foundry Pig Iron`, `Low-S SG Pig Iron`, `In-House Returns`, `MS Steel Punchings`, `FeSi-75`, `FeMn-HC`, `CPC Carburizer`, `FeCr-HC`) respecting operational share caps and elemental chemistry bounds (`C, Si, Mn, S, P, Cr`).
- **Live Spot-Price Sensitivity:** Real-time `₹/kg` market price sliders immediately re-solve the least-cost recipe and recalculate ₹/MT, per-heat, and monthly savings (`₹ Lakhs / mo`).
- **SVG Chemistry Compliance Chart:** Visualizes target `[Min%, Max%]` bands against both traditional manual baseline and optimized mixes.
- **Interactive Spectrometer Trim Simulator:** Simulates mid-heat bath drift (`Low Carbon & Silicon Fade`, `High Sulfur Pickup`, `Alloy Fade`) and computes exact corrective CRCA dilution and ferro-alloy/carburizer trim additions (`kg` & `₹`).

## Chemistry & Yield Math Model

Given charge masses $m_i$ (kg) and furnace metallic recovery `yieldPct` $y_i \in (0, 100]$:

$$\text{totalMoltenMetalKg} = \sum_i m_i \cdot \frac{y_i}{100}$$

$$\text{actualPct}_e = \frac{\sum_i m_i \cdot \frac{\text{comp}_{i,e}}{100} \cdot \frac{y_i}{100}}{\text{totalMoltenMetalKg}} \times 100$$

$$\text{costPerMtInr} = \left(\frac{\sum_i m_i \cdot \text{pricePerKg}_i}{\sum_i m_i}\right) \times 1000$$

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, `lucide-react`
- **Testing:** Vitest (pure TypeScript engine unit tests under `src/engine/__tests__/`)
- **Deployment:** Static bundle (`base: './'`) ready for GitHub Pages via `.github/workflows/deploy.yml`

## Local Setup & Verification

```bash
npm install
npm test -- --run
npm run build
npm run dev
```

*(On Windows PowerShell, use `npm.cmd` instead of `npm`.)*
