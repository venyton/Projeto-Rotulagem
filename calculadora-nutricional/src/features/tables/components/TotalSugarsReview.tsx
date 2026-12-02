import { useId } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    getIngredientTotalSugars,
    getTotalSugarsIssue,
    isValidTotalSugarsOverride,
    type SelectedIngredient,
} from "@/features/tables/domain/nutrients";

export function TotalSugarsReview({ item, onChange }: {
    item: SelectedIngredient;
    onChange: (value: number | undefined) => void;
}) {
    const id = useId();
    const value = getIngredientTotalSugars(item);
    const issue = getTotalSugarsIssue(item);
    const invalid = item.totalSugarsOverride !== undefined && !isValidTotalSugarsOverride(item.ingredient, item.totalSugarsOverride);
    return (
        <div>
            {issue && !invalid && <p className="text-sm text-destructive">{issue}</p>}
            <details>
                <summary className="cursor-pointer text-sm">
                    Açúcares totais: {value === null ? "não informado" : value.toLocaleString("pt-BR") + " g por 100 g"}
                </summary>
                <Field className="mt-3 max-w-sm" data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={id}>Açúcares totais da ficha técnica (g por 100 g)</FieldLabel>
                    <Input
                        id={id}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={Math.min(100, item.ingredient.carbs)}
                        step="any"
                        value={item.totalSugarsOverride ?? ""}
                        aria-invalid={invalid || undefined}
                        aria-describedby={id + "-help"}
                        onChange={(event) => onChange(event.target.value === "" ? undefined : event.target.valueAsNumber)}
                    />
                    <FieldDescription id={id + "-help"}>
                        {invalid ? issue : "O valor será aplicado a este ingrediente nesta tabela."}
                    </FieldDescription>
                </Field>
            </details>
        </div>
    );
}
