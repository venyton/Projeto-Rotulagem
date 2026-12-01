import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateReviewedIngredientEnergy, energyCompositionIssues } from "./energy-composition";

test("distingue composição desconhecida de ausência confirmada", () => {
  assert.equal(energyCompositionIssues(null, 10, 0).length, 1);
  assert.deepEqual(energyCompositionIssues({ status: "absent" }, 10, 0), []);
});

test("calcula o exemplo de eritritol sem retirar carboidratos declarados", () => {
  const result = calculateReviewedIngredientEnergy({ composition: { status: "present", complete: true, components: { eritritol: 20 }, polydextroseInSolubleFiber: "unknown" }, carbs: 53, protein: 6, fat: 10, solubleFiber: 0 });
  assert.equal(result.energy, 246);
});

test("diferencia polidextrose incluída e separada da fibra solúvel", () => {
  const composition = { status: "present", complete: true, components: { polidextrose: 2 }, polydextroseInSolubleFiber: "included" };
  const input = { composition, carbs: 0, protein: 0, fat: 0, solubleFiber: 4 };
  assert.equal(calculateReviewedIngredientEnergy(input).energy, 6);
  assert.equal(calculateReviewedIngredientEnergy({ ...input, composition: { ...composition, polydextroseInSolubleFiber: "separate" } }).energy, 10);
});

test("rejeita quantidades inválidas em vez de produzir energia não confiável", () => {
  const composition = { status: "present", complete: true, components: { eritritol: 60, xilitol: 50 }, polydextroseInSolubleFiber: "unknown" };
  assert.ok(energyCompositionIssues(composition, 120, 0).some((issue) => issue.includes("100 g")));
  assert.equal(calculateReviewedIngredientEnergy({ composition: { status: "absent" }, carbs: NaN, protein: 0, fat: 0, solubleFiber: 0 }).energy, null);
});

test("exige composição completa e impede subtração negativa", () => {
  const value = { status: "present", complete: false, components: { eritritol: 6, tagatose: 5 }, polydextroseInSolubleFiber: "unknown" };
  assert.equal(energyCompositionIssues(value, 10, 0).length, 2);
  assert.deepEqual(energyCompositionIssues({ ...value, complete: true }, 11, 0), []);
});

test("exige identificação da inclusão de polidextrose na fibra", () => {
  const value = { status: "present", complete: true, components: { polidextrose: 2 }, polydextroseInSolubleFiber: "unknown" };
  assert.equal(energyCompositionIssues(value, 10, 3).length, 1);
  assert.equal(energyCompositionIssues({ ...value, polydextroseInSolubleFiber: "included" }, 10, 1).length, 1);
  assert.deepEqual(energyCompositionIssues({ ...value, polydextroseInSolubleFiber: "separate" }, 10, 1), []);
});
