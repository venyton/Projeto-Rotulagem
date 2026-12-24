import { z } from "zod";

export const ENERGY_COMPONENT_NAMES = [
  "maltitol", "lactitol", "xilitol", "sorbitol", "manitol", "isomalte",
  "eritritol", "tagatose", "polidextrose", "alcool", "acidosOrganicos",
] as const;

export const ENERGY_COMPONENT_LABELS = {
  maltitol: "Maltitol",
  lactitol: "Lactitol",
  xilitol: "Xilitol",
  sorbitol: "Sorbitol",
  manitol: "Manitol",
  isomalte: "Isomalte",
  eritritol: "Eritritol",
  tagatose: "Tagatose",
  polidextrose: "Polidextrose",
  alcool: "Álcool",
  acidosOrganicos: "Ácidos orgânicos",
} satisfies Record<(typeof ENERGY_COMPONENT_NAMES)[number], string>;

/** Quantidades em gramas por 100 g de ingrediente; ausência de chave não é zero. */
export const energyCompositionSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("unknown"), solubleFiber: z.number().finite().min(0).max(100).optional() }).strict(),
  z.object({ status: z.literal("absent"), solubleFiber: z.number().finite().min(0).max(100).optional() }).strict(),
  z.object({
    status: z.literal("present"),
    solubleFiber: z.number().finite().min(0).max(100).optional(),
    complete: z.boolean(),
    components: z.partialRecord(z.enum(ENERGY_COMPONENT_NAMES), z.number().finite().min(0).max(100)),
    polydextroseInSolubleFiber: z.enum(["unknown", "included", "separate"]),
  }).strict(),
]);

export const SOLUBLE_FIBER_REQUIRED = "Informe a quantidade de fibra alimentar solúvel, inclusive zero quando aplicável.";

export type EnergyComposition = z.infer<typeof energyCompositionSchema>;
export type ReviewedEnergyContribution = { excludedCarbs: number; componentEnergy: number };

const ENERGY_FACTORS = {
  maltitol: 2.1, lactitol: 2, xilitol: 2.4, sorbitol: 2.6, manitol: 1.6,
  isomalte: 2, eritritol: 0, tagatose: 3, polidextrose: 1, alcool: 7, acidosOrganicos: 3,
} as const;

export function energyCompositionIssues(value: unknown, carbs: number, solubleFiber: number | null): string[] {
  if (!Number.isFinite(carbs) || carbs < 0 || (solubleFiber !== null && (!Number.isFinite(solubleFiber) || solubleFiber < 0))) return ["Valores nutricionais inválidos."];
  const parsed = energyCompositionSchema.safeParse(value);
  if (!parsed.success || parsed.data.status === "unknown") return ["Informe se o ingrediente contém componentes com fator energético específico."];
  const composition = parsed.data;
  if (composition.status === "absent") return [];
  const issues: string[] = [];
  const entries = Object.entries(composition.components);
  if (!composition.complete || !entries.some(([, amount]) => amount > 0)) issues.push("Informe os componentes e confirme que a composição está completa.");
  if (entries.reduce((sum, [, amount]) => sum + amount, 0) > 100 + 1e-9) issues.push("A soma dos componentes excede 100 g por 100 g de ingrediente.");
  const polyols = ["maltitol", "lactitol", "xilitol", "sorbitol", "manitol", "isomalte", "eritritol", "tagatose"] as const;
  const excludedCarbs = polyols.reduce((sum, key) => sum + (composition.components[key] ?? 0), 0);
  if (excludedCarbs > carbs + 1e-9) issues.push("Polióis e tagatose excedem os carboidratos informados.");
  const polydextrose = composition.components.polidextrose;
  if (polydextrose !== undefined && polydextrose > 0) {
    if (composition.polydextroseInSolubleFiber === "unknown") issues.push("Informe se a polidextrose está incluída na fibra solúvel.");
    if (composition.polydextroseInSolubleFiber === "included" && (solubleFiber === null || polydextrose > solubleFiber + 1e-9)) issues.push("Revise a polidextrose e a quantidade de fibra solúvel informada.");
  }
  return issues;
}

/** Cálculo na mesma base para todos os valores; retorna pendências em vez de presumir zero. */
export function calculateReviewedIngredientEnergy(input: {
  composition: unknown;
  carbs: number;
  protein: number;
  fat: number;
  solubleFiber: number | null;
}): { energy: number; contribution: ReviewedEnergyContribution; issues: [] } | { energy: null; issues: string[] } {
  const issues = energyCompositionIssues(input.composition, input.carbs, input.solubleFiber);
  if (!Number.isFinite(input.protein) || input.protein < 0 || !Number.isFinite(input.fat) || input.fat < 0) issues.push("Proteínas ou gorduras inválidas.");
  if (input.solubleFiber === null) issues.push(SOLUBLE_FIBER_REQUIRED);
  if (issues.length) return { energy: null, issues };
  const parsed = energyCompositionSchema.safeParse(input.composition);
  if (!parsed.success || input.solubleFiber === null) return { energy: null, issues: ["Composição inválida."] };
  const components = parsed.data.status === "present" ? parsed.data.components : {};
  const carbKeys = ["maltitol", "lactitol", "xilitol", "sorbitol", "manitol", "isomalte", "eritritol", "tagatose"] as const;
  const excluded = carbKeys.reduce((sum, key) => sum + (components[key] ?? 0), 0);
  const otherEnergy = ENERGY_COMPONENT_NAMES.reduce((sum, key) => sum + (components[key] ?? 0) * ENERGY_FACTORS[key], 0);
  const includedPolydextrose = parsed.data.status === "present" && parsed.data.polydextroseInSolubleFiber === "included" ? (components.polidextrose ?? 0) : 0;
  const componentEnergy = Math.max(0, input.solubleFiber - includedPolydextrose) * 2 + otherEnergy;
  const energy = Math.max(0, input.carbs - excluded) * 4 + input.protein * 4 + input.fat * 9 + componentEnergy;
  return { energy, contribution: { excludedCarbs: excluded, componentEnergy }, issues: [] };
}
