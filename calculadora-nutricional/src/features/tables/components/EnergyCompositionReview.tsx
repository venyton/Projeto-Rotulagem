"use client";

import { useId } from "react";
import { ENERGY_COMPONENT_LABELS, ENERGY_COMPONENT_NAMES, energyCompositionSchema, type EnergyComposition } from "@/features/tables/domain/energy-composition";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";

export function EnergyCompositionReview({ value, issues, onChange }: { value: unknown; issues: string[]; onChange: (value: EnergyComposition) => void }) {
  const id = useId();
  const parsed = energyCompositionSchema.safeParse(value);
  const current: EnergyComposition = parsed.success ? parsed.data : { status: "unknown" };
  return <div className="mt-2">
    {issues.length > 0 && <p className="text-sm text-destructive">{issues[0]}</p>}
    <details>
    <summary className="cursor-pointer text-sm">
      Composição energética {issues.length > 0 ? <Badge variant="outline">Revisão pendente</Badge> : null}
    </summary>
    {issues.length > 1 && <ul className="mt-2 list-disc pl-5 text-sm text-destructive">
      {issues.slice(1).map(issue => <li key={issue}>{issue}</li>)}
    </ul>}
    <FieldGroup className="mt-3">
      <Field><FieldLabel htmlFor={`${id}-status`}>Componentes com fator energético específico</FieldLabel>
        <NativeSelect id={`${id}-status`} value={current.status} onChange={e => {
          const solubleFiber = current.solubleFiber;
          if (e.target.value === "present") onChange({ status: "present", complete: false, components: {}, polydextroseInSolubleFiber: "unknown", solubleFiber });
          else onChange({ status: e.target.value === "absent" ? "absent" : "unknown", solubleFiber });
        }}>
          <NativeSelectOption value="unknown">Não informado</NativeSelectOption><NativeSelectOption value="absent">Não contém</NativeSelectOption><NativeSelectOption value="present">Contém</NativeSelectOption>
        </NativeSelect><p className="text-sm text-muted-foreground">Consulte a ficha técnica. A revisão vale para este ingrediente nesta tabela.</p>
      </Field>
      <Field><FieldLabel htmlFor={`${id}-soluble`}>Fibra solúvel em g por 100 g</FieldLabel><Input id={`${id}-soluble`} type="number" min="0" max="100" step="any" value={current.solubleFiber ?? ""} onChange={e => { const raw = e.target.value; const next = { ...current }; if (raw === "") delete next.solubleFiber; else next.solubleFiber = Number(raw); onChange(next); }} /></Field>
      {current.status === "present" && <>
        <p className="text-sm">Quantidades em gramas por 100 g de ingrediente.</p>
        {ENERGY_COMPONENT_NAMES.map(name => <Field key={name}><FieldLabel htmlFor={`${id}-${name}`}>{ENERGY_COMPONENT_LABELS[name]}</FieldLabel><Input id={`${id}-${name}`} type="number" min="0" max="100" step="any" value={current.components[name] ?? ""} onChange={e => { const components = { ...current.components }; if (e.target.value === "") delete components[name]; else components[name] = Number(e.target.value); onChange({ ...current, components }); }} /></Field>)}
        {(current.components.polidextrose ?? 0) > 0 && <Field><FieldLabel htmlFor={`${id}-fiber`}>Polidextrose incluída na fibra solúvel?</FieldLabel><NativeSelect id={`${id}-fiber`} value={current.polydextroseInSolubleFiber} onChange={e => onChange({ ...current, polydextroseInSolubleFiber: e.target.value === "included" ? "included" : e.target.value === "separate" ? "separate" : "unknown" })}><NativeSelectOption value="unknown">Não informado</NativeSelectOption><NativeSelectOption value="included">Sim</NativeSelectOption><NativeSelectOption value="separate">Não</NativeSelectOption></NativeSelect></Field>}
        <Field><label className="flex items-center gap-2"><input type="checkbox" checked={current.complete} onChange={e => onChange({ ...current, complete: e.target.checked })} /> Confirmei todos os componentes e quantidades</label></Field>
      </>}
    </FieldGroup>
    </details>
  </div>;
}
