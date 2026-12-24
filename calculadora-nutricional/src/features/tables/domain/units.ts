/** Normalize historical microgram spellings without changing the measured quantity. */
export function normalizeMicrogramSymbol(unit: string): string {
  const trimmed = unit.trim();
  return /^(?:µg|μg|ug|mcg|microgramas?)$/i.test(trimmed) ? "µg" : trimmed;
}

export type LabelBasisUnit = "g" | "ml";

export const MISSING_LIQUID_DENSITY = "Informe a densidade do líquido em g/mL nos dados do produto.";

export function parseLiquidDensity(value: unknown): number | null {
  if (typeof value === "string") {
    const text = value.trim();
    if (!/^\d+(?:[.,]\d+)?$/.test(text)) return null;
    value = Number(text.replace(",", "."));
  }
  return typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 100 ? value : null;
}

/** Resolve tabelas antigas em que apenas a classificação da lupa era persistida. */
export function resolveLabelReferenceUnit(portionUnit: unknown, state: {
  productFoodType?: unknown;
  fopFoodType?: unknown;
  fopReferenceMode?: unknown;
  enablePreparationSimulator?: unknown;
}): LabelBasisUnit {
  if (state.productFoodType === "liquid" || state.productFoodType === "solid") {
    return state.productFoodType === "liquid" ? "ml" : "g";
  }
  const hasPreparedReferenceOnly = state.fopReferenceMode === "prepared" && state.enablePreparationSimulator !== true;
  return portionUnit === "ml" || (state.fopFoodType === "liquid" && !hasPreparedReferenceOnly) ? "ml" : "g";
}
