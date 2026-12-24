'use client'

import { useActionState } from "react";
import { createCustomIngredient, updateCustomIngredient } from "@/features/ingredients/actions/custom-ingredient-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, X } from "lucide-react";
import { normalizeMicrogramSymbol } from "@/features/tables/domain/units";
import { sortAnnexXiRows } from "@/features/tables/domain/annex-xi-order";
import { ENERGY_COMPONENT_LABELS, ENERGY_COMPONENT_NAMES, energyCompositionSchema, type EnergyComposition } from "@/features/tables/domain/energy-composition";


const initialState: { error?: string; success?: boolean } = {};
const DECIMAL_INPUT_STEP = "any";
const nutrientInputClass = "h-9 text-sm";
const nutrientLabelClass = "flex min-h-8 items-end text-xs leading-tight text-muted-foreground";
const nutrientGridClass = "grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4";

type NutrientField = { name: string; label: string; unit: string; required?: boolean };
type CustomNutrientsInput = Record<string, { value: number; unit: string }>;
type IngredientFormData = Record<string, unknown> & {
    id?: string;
    name?: string;
    customNutrients?: unknown;
    energyComposition?: unknown;
    ingredientsText?: string | null;
    allergensText?: string | null;
    containsGluten?: boolean | null;
    glutenText?: string | null;
};

function readInitialCustomNutrients(value: unknown): CustomNutrientsInput {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).flatMap(([name, raw]) => {
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
        const item = raw as Record<string, unknown>;
        if (typeof item.value !== "number" || !Number.isFinite(item.value) || typeof item.unit !== "string") return [];
        return [[name, { value: item.value, unit: item.unit }]];
    }));
}

const MACRONUTRIENTS: NutrientField[] = [
    { name: "energy", label: "Valor energético", unit: "kcal", required: true },
    { name: "carbs", label: "Carboidratos", unit: "g", required: true },
    { name: "sugarTotal", label: "Açúcares totais", unit: "g" },
    { name: "sugarAdded", label: "Açúcares adicionados", unit: "g" },
    { name: "protein", label: "Proteínas", unit: "g", required: true },
    { name: "fatTotal", label: "Gorduras totais", unit: "g", required: true },
    { name: "fatSat", label: "Gorduras saturadas", unit: "g", required: true },
    { name: "fatTrans", label: "Gorduras trans", unit: "g", required: true },
];

const MICRONUTRIENT_GROUPS = [
    {
        title: "Gorduras e lipídeos (Anexo II)",
        items: [
            { name: "fatMono", label: "Gord. Mono", unit: "g" },
            { name: "fatPoly", label: "Gord. Poli", unit: "g" },
            { name: "omega6", label: "Ômega 6", unit: "g" },
            { name: "omega3", label: "Ômega 3", unit: "mg" },
            { name: "cholesterol", label: "Colesterol", unit: "mg" },
        ],
    },
    {
        title: "Minerais",
        items: [
            { name: "calcium", label: "Cálcio", unit: "mg" },
            { name: "chloride", label: "Cloreto", unit: "mg" },
            { name: "magnesium", label: "Magnésio", unit: "mg" },
            { name: "manganese", label: "Manganês", unit: "mg" },
            { name: "phosphorus", label: "Fósforo", unit: "mg" },
            { name: "iron", label: "Ferro", unit: "mg" },
            { name: "potassium", label: "Potássio", unit: "mg" },
            { name: "copper", label: "Cobre", unit: "µg" },
            { name: "zinc", label: "Zinco", unit: "mg" },
            { name: "selenium", label: "Selênio", unit: "µg" },
            { name: "chromium", label: "Cromo", unit: "µg" },
            { name: "molybdenum", label: "Molibdênio", unit: "µg" },
            { name: "iodine", label: "Iodo", unit: "µg" },
            { name: "fluoride", label: "Flúor", unit: "mg" },
        ],
    },
    {
        title: "Vitaminas",
        items: [
            { name: "vitaminA", label: "Vit. A", unit: "µg" },
            { name: "vitaminD", label: "Vit. D", unit: "µg" },
            { name: "vitaminE", label: "Vit. E", unit: "mg" },
            { name: "vitaminK", label: "Vit. K", unit: "µg" },
            { name: "vitaminC", label: "Vit. C", unit: "mg" },
            { name: "thiamin", label: "Tiamina B1", unit: "mg" },
            { name: "riboflavin", label: "Riboflavina B2", unit: "mg" },
            { name: "niacin", label: "Niacina B3", unit: "mg" },
            { name: "vitaminB6", label: "Vit. B6", unit: "mg" },
            { name: "biotin", label: "Biotina", unit: "µg" },
            { name: "folicAcid", label: "Ác. Fólico", unit: "µg" },
            { name: "pantothenicAcid", label: "Ác. Pantot. B5", unit: "mg" },
            { name: "vitaminB12", label: "Vit. B12", unit: "µg" },
            { name: "choline", label: "Colina", unit: "mg" },
        ],
    },
];

const inAnnexXiOrder = (fields: NutrientField[]) => sortAnnexXiRows(
    fields.map(field => ({ ...field, orderKey: field.name })),
);
const FIBER: NutrientField = { name: "fiber", label: "Fibras alimentares", unit: "g", required: true };
const SODIUM: NutrientField = { name: "sodium", label: "Sódio", unit: "mg", required: true };
const OPTIONAL_FATS = inAnnexXiOrder(MICRONUTRIENT_GROUPS[0].items);
const VITAMINS_AND_MINERALS = inAnnexXiOrder(MICRONUTRIENT_GROUPS.slice(1).flatMap(group => group.items));

function parseDecimalInput(value: string) {
    const parsed = Number(value.trim().replace(",", "."));
    return Number.isFinite(parsed) ? parsed : 0;
}

export type IngredientFormProps = {
    initialData?: IngredientFormData;
    trigger?: React.ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

export function AddIngredientForm({ initialData, trigger, open: controlledOpen, onOpenChange }: IngredientFormProps) {
    const updateAction = initialData?.id ? updateCustomIngredient.bind(null, initialData.id) : createCustomIngredient;
    const [internalOpen, setInternalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<"nutrients" | "info">("nutrients");
    const [energyComposition, setEnergyComposition] = useState<EnergyComposition>(() => {
        const parsed = energyCompositionSchema.safeParse(initialData?.energyComposition);
        return parsed.success ? parsed.data : { status: "unknown" };
    });

    const [compositionAnswered, setCompositionAnswered] = useState(() => {
        const parsed = energyCompositionSchema.safeParse(initialData?.energyComposition);
        return parsed.success && parsed.data.status !== "unknown";
    });

    // Dynamic custom nutrients
    const [customNutrients, setCustomNutrients] = useState<Record<string, { value: number; unit: string }>>(
        readInitialCustomNutrients(initialData?.customNutrients)
    );
    const [newCustomName, setNewCustomName] = useState("");
    const [newCustomValue, setNewCustomValue] = useState("");
    const [newCustomUnit, setNewCustomUnit] = useState("g");

    const [state, formAction, pending] = useActionState(async (previous: typeof initialState, data: FormData) => {
        const result = await updateAction(previous, data);
        if (result.success && !initialData?.id) {
            setEnergyComposition({ status: "unknown" });
            setCompositionAnswered(false);
            setCustomNutrients({});
            setNewCustomName("");
            setNewCustomValue("");
            setNewCustomUnit("g");
            setActiveTab("nutrients");
        }
        return result;
    }, initialState);

    const isControlled = controlledOpen !== undefined;
    const open = isControlled ? controlledOpen : internalOpen;
    const setOpen = isControlled ? onOpenChange! : setInternalOpen;

    const addCustomNutrient = () => {
        if (!newCustomName.trim() || !newCustomValue) return;
        setCustomNutrients(prev => ({
            ...prev,
            [newCustomName.trim()]: { value: parseDecimalInput(newCustomValue), unit: newCustomUnit.trim() }
        }));
        setNewCustomName("");
        setNewCustomValue("");
        setNewCustomUnit("g");
    };

    const removeCustomNutrient = (key: string) => {
        setCustomNutrients(prev => {
            const copy = { ...prev };
            delete copy[key];
            return copy;
        });
    };

    const renderNutrientField = (nutrient: NutrientField) => (
        <Field key={nutrient.name} className="gap-1.5">
            <FieldLabel htmlFor={`nutrient-${nutrient.name}`} className={nutrientLabelClass}>{nutrient.label} ({nutrient.unit})</FieldLabel>
            <Input
                id={`nutrient-${nutrient.name}`}
                className={nutrientInputClass}
                name={nutrient.name}
                type="number"
                step={DECIMAL_INPUT_STEP}
                required={nutrient.required}
                defaultValue={(() => {
                    const raw = initialData?.[nutrient.name];
                    return typeof raw === "number" || typeof raw === "string" ? raw : "";
                })()}
                placeholder={nutrient.unit}
            />
        </Field>
    );

    useEffect(() => {
            if (state?.success) {
            toast.success(initialData ? "Ingrediente atualizado!" : "Ingrediente criado com sucesso!");
            setOpen(false);
        }
    }, [initialData, setOpen, state]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {(trigger || !isControlled) && (
                <DialogTrigger asChild>
                    {trigger || <Button><Plus data-icon="inline-start" />Novo ingrediente</Button>}
                </DialogTrigger>
            )}
            <DialogContent className="flex max-h-[92vh] w-[min(94vw,52rem)] max-w-none flex-col overflow-hidden p-0">
                <DialogHeader>
                    <DialogTitle className="px-6 pt-6">{initialData ? "Editar Ingrediente" : "Adicionar Ingrediente"}</DialogTitle>
                </DialogHeader>
                <form action={formAction} className="mt-4 flex min-h-0 flex-1 flex-col">
                    <input type="hidden" name="customNutrients" value={JSON.stringify(customNutrients)} />
                    <input type="hidden" name="energyComposition" value={JSON.stringify(energyComposition)} />
                    
                    <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
                        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "nutrients" | "info")} className="w-full">
                            <TabsList variant="line" className="w-full justify-start border-b">
                                <TabsTrigger value="nutrients">Nutricional</TabsTrigger>
                                <TabsTrigger value="info">Informações opcionais</TabsTrigger>
                            </TabsList>

                            <TabsContent value="nutrients" forceMount className="flex flex-col gap-4 pt-4 data-[state=inactive]:hidden">
                                <Field>
                                    <FieldLabel htmlFor="ingredient-name">Nome do ingrediente</FieldLabel>
                                    <Input id="ingredient-name" name="name" defaultValue={initialData?.name} required placeholder="Ex: Farinha de trigo" />
                                </Field>

                                <h3 className="mt-4 text-sm font-semibold">Nutrientes por 100 g</h3>
                                <FieldGroup className={nutrientGridClass}>
                                    {MACRONUTRIENTS.map(renderNutrientField)}
                                </FieldGroup>
                                <FieldGroup className={nutrientGridClass}>
                                    {renderNutrientField(FIBER)}
                                    <Field className="gap-1.5">
                                        <FieldLabel htmlFor="ingredient-soluble-fiber" className={nutrientLabelClass}>Fibra alimentar solúvel (g)</FieldLabel>
                                        <Input
                                            id="ingredient-soluble-fiber"
                                            className={nutrientInputClass}
                                            type="number" min="0" max="100" step={DECIMAL_INPUT_STEP}
                                            aria-describedby="ingredient-soluble-fiber-help"
                                            value={energyComposition.solubleFiber ?? ""}
                                            onChange={event => {
                                                const value = event.target.value;
                                                setEnergyComposition(current => ({ ...current, solubleFiber: value === "" ? undefined : Number(value) }));
                                            }}
                                        />
                                        <FieldDescription id="ingredient-soluble-fiber-help">Informe a parte solúvel da fibra total. Digite 0 se a ficha confirmar a ausência ou deixe em branco se o teor for desconhecido.</FieldDescription>
                                    </Field>
                                    {renderNutrientField(SODIUM)}
                                </FieldGroup>

                                <FieldGroup>
                                    <Field>
                                        <FieldLabel htmlFor="energy-composition-status">Componentes com fator energético específico *</FieldLabel>
                                        <NativeSelect
                                            id="energy-composition-status"
                                            name="energyCompositionStatus"
                                            required
                                            aria-describedby="energy-composition-help"
                                            value={compositionAnswered ? energyComposition.status : ""}
                                            onInvalid={(event) => {
                                                const control = event.currentTarget;
                                                setActiveTab("nutrients");
                                                requestAnimationFrame(() => control.focus());
                                            }}
                                            onChange={(event) => {
                                            const status = event.target.value;
                                            setCompositionAnswered(status !== "");
                                            setEnergyComposition(current => {
                                                const solubleFiber = current.solubleFiber;
                                                if (status === "present") return { status, complete: false, components: {}, polydextroseInSolubleFiber: "unknown", solubleFiber };
                                                return { status: status === "absent" ? "absent" : "unknown", solubleFiber };
                                            });
                                        }}>
                                            <NativeSelectOption value="" disabled>Selecione conforme a ficha técnica</NativeSelectOption>
                                            <NativeSelectOption value="unknown">Ficha técnica sem informação</NativeSelectOption>
                                            <NativeSelectOption value="absent">Não contém</NativeSelectOption>
                                            <NativeSelectOption value="present">Contém</NativeSelectOption>
                                        </NativeSelect>
                                        <FieldDescription id="energy-composition-help">
                                            Confira polióis, tagatose, polidextrose, álcool e ácidos orgânicos. Uma ficha sem informação deixa a revisão pendente para exportar o rótulo.
                                        </FieldDescription>
                                    </Field>
                                    {energyComposition.status === "present" && <>
                                        <p className="text-sm">Informe em gramas por 100 g de ingrediente; campos vazios permanecem desconhecidos.</p>
                                        {ENERGY_COMPONENT_NAMES.map((name) => <Field key={name}>
                                            <FieldLabel htmlFor={`energy-${name}`}>{ENERGY_COMPONENT_LABELS[name]}</FieldLabel>
                                            <Input id={`energy-${name}`} type="number" min="0" max="100" step="any" value={energyComposition.components[name] ?? ""} onChange={(event) => {
                                                const raw = event.target.value;
                                                setEnergyComposition((current) => {
                                                    if (current.status !== "present") return current;
                                                    const components = { ...current.components };
                                                    if (raw === "") delete components[name]; else components[name] = Number(raw);
                                                    return { ...current, components };
                                                });
                                            }} />
                                        </Field>)}
                                        {energyComposition.components.polidextrose !== undefined && energyComposition.components.polidextrose > 0 && <Field>
                                            <FieldLabel htmlFor="polydextrose-in-fiber">Polidextrose está incluída na fibra solúvel?</FieldLabel>
                                            <NativeSelect id="polydextrose-in-fiber" value={energyComposition.polydextroseInSolubleFiber} onChange={(event) => setEnergyComposition(current => current.status === "present" ? { ...current, polydextroseInSolubleFiber: event.target.value === "included" ? "included" : event.target.value === "separate" ? "separate" : "unknown" } : current)}>
                                                <NativeSelectOption value="unknown">Não informado</NativeSelectOption>
                                                <NativeSelectOption value="included">Sim</NativeSelectOption>
                                                <NativeSelectOption value="separate">Não</NativeSelectOption>
                                            </NativeSelect>
                                        </Field>}
                                        <Field><label className="flex items-center gap-2"><input type="checkbox" checked={energyComposition.complete} onChange={(event) => setEnergyComposition(current => current.status === "present" ? { ...current, complete: event.target.checked } : current)} /> Confirmei todos os componentes e quantidades na ficha técnica</label></Field>
                                    </>}
                                </FieldGroup>

                                <details className="rounded-md border p-3">
                                    <summary className="cursor-pointer text-sm font-medium">Outras gorduras e colesterol</summary>
                                    <FieldGroup className={`${nutrientGridClass} mt-3`}>{OPTIONAL_FATS.map(renderNutrientField)}</FieldGroup>
                                </details>
                                <details className="rounded-md border p-3">
                                    <summary className="cursor-pointer text-sm font-medium">Vitaminas e minerais</summary>
                                    <FieldGroup className={`${nutrientGridClass} mt-3`}>{VITAMINS_AND_MINERALS.map(renderNutrientField)}</FieldGroup>
                                </details>
                                <details className="rounded-md border p-3">
                                    <summary className="cursor-pointer text-sm font-medium">Outros constituintes</summary>
                                    <section className="mt-3 flex flex-col gap-3">
                                        <div className="flex flex-col gap-2">
                                            {Object.entries(customNutrients).map(([key, data]) => (
                                                <div key={key} className="flex items-center gap-2 rounded-md border p-2">
                                                    <span className="min-w-0 flex-1 break-words text-sm font-medium">{key}</span>
                                                    <span className="shrink-0 text-sm text-muted-foreground">{data.value} {normalizeMicrogramSymbol(data.unit)}</span>
                                                    <Button type="button" variant="destructive" size="icon-sm" aria-label={`Remover ${key}`} onClick={() => removeCustomNutrient(key)}><X data-icon="inline-start" /></Button>
                                                </div>
                                            ))}
                                        </div>
                                        <FieldGroup className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end">
                                            <Field className="col-span-2 sm:col-span-1">
                                                <FieldLabel htmlFor="custom-nutrient-name">Nome</FieldLabel>
                                                <Input id="custom-nutrient-name" value={newCustomName} onChange={e => setNewCustomName(e.target.value)} placeholder="Ex.: Cafeína" />
                                            </Field>
                                            <Field>
                                                <FieldLabel htmlFor="custom-nutrient-value">Quantidade</FieldLabel>
                                                <Input id="custom-nutrient-value" type="number" step="any" value={newCustomValue} onChange={e => setNewCustomValue(e.target.value)} />
                                            </Field>
                                            <Field>
                                                <FieldLabel htmlFor="custom-nutrient-unit">Unidade</FieldLabel>
                                                <Input id="custom-nutrient-unit" value={newCustomUnit} onChange={e => setNewCustomUnit(e.target.value)} />
                                            </Field>
                                            <Button type="button" variant="outline" onClick={addCustomNutrient}><Plus data-icon="inline-start" />Adicionar</Button>
                                        </FieldGroup>
                                    </section>
                                </details>
                            </TabsContent>

                            <TabsContent value="info" forceMount className="flex flex-col gap-4 pt-4 data-[state=inactive]:hidden">
                                <Alert><AlertDescription>Estes campos organizam as informações da ficha técnica e não alteram os cálculos nutricionais.</AlertDescription></Alert>
                                <FieldGroup className="gap-4">
                                    <Field>
                                        <FieldLabel htmlFor="ingredients-text">Lista de ingredientes</FieldLabel>
                                        <Textarea id="ingredients-text" name="ingredientsText" defaultValue={initialData?.ingredientsText || ""} placeholder="Ex: Farinha de trigo enriquecida com ferro e ácido fólico..." rows={3} />
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="allergens-text">Declaração de alergênicos</FieldLabel>
                                        <Textarea id="allergens-text" name="allergensText" defaultValue={initialData?.allergensText || ""} placeholder="Ex: ALÉRGICOS: CONTÉM DERIVADOS DE TRIGO E SOJA." rows={2} />
                                    </Field>
                                </FieldGroup>
                                <div className="grid grid-cols-2 gap-4">
                                    <Field>
                                        <FieldLabel htmlFor="contains-gluten">Contém glúten?</FieldLabel>
                                        <NativeSelect id="contains-gluten" name="containsGluten" defaultValue={initialData?.containsGluten === true ? "true" : initialData?.containsGluten === false ? "false" : ""} className="w-full">
                                            <NativeSelectOption value="">Não informado</NativeSelectOption>
                                            <NativeSelectOption value="true">Sim (contém glúten)</NativeSelectOption>
                                            <NativeSelectOption value="false">Não (não contém glúten)</NativeSelectOption>
                                        </NativeSelect>
                                    </Field>
                                    <Field>
                                        <FieldLabel htmlFor="gluten-text">Texto de glúten</FieldLabel>
                                        <Input id="gluten-text" name="glutenText" defaultValue={initialData?.glutenText || ""} placeholder="Ex: CONTÉM GLÚTEN" />
                                    </Field>
                                </div>
                            </TabsContent>
                        </Tabs>

                        {!initialData && <p className="text-xs text-muted-foreground mt-4">Valores por 100g de alimento.</p>}
                        {initialData && <p className="mt-4 text-xs text-warning">Atenção: As alterações afetam todas as tabelas associadas.</p>}
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border/70 bg-input-background px-6 py-4">
                        {state.error && !pending && (
                            <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>
                        )}
                        <Button type="submit" className="w-full" disabled={pending}>
                            {pending ? <Spinner data-icon="inline-start" /> : null}
                            {pending ? "Salvando..." : "Salvar ingrediente"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
