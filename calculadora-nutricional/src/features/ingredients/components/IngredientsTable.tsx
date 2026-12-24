'use client'

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"
import { Download, Edit2, Trash2 } from "lucide-react"
import { ImportIngredientsDialog } from "./ImportIngredientsDialog"
import { InspectIngredientDialog } from "./InspectIngredientDialog";
import { AddIngredientForm } from "./AddIngredientForm";
import { deleteCustomIngredient } from "@/features/ingredients/actions/custom-ingredient-actions";
import { useState } from "react";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import type { CustomIngredientListDto } from "@/features/ingredients/domain/ingredient-dto";

export type IngredientTableRow = CustomIngredientListDto;

const comparisonColumns = [
    { key: "energy", label: "Energia", unit: "kcal" },
    { key: "carbs", label: "Carboidratos", unit: "g" },
    { key: "sugarTotal", label: "Açúcares totais", unit: "g" },
    { key: "sugarAdded", label: "Açúcares adicionados", unit: "g" },
    { key: "protein", label: "Proteínas", unit: "g" },
    { key: "fatTotal", label: "Gorduras totais", unit: "g" },
    { key: "fatSat", label: "Gorduras saturadas", unit: "g" },
    { key: "fatTrans", label: "Gorduras trans", unit: "g" },
    { key: "fiber", label: "Fibras alimentares", unit: "g" },
    { key: "sodium", label: "Sódio", unit: "mg" },
] as const;

const nutrientFormat = new Intl.NumberFormat("pt-BR", { maximumSignificantDigits: 15 });

function formatComparisonValue(value: number | null | undefined) {
    return value == null ? "—" : nutrientFormat.format(value);
}

export function IngredientsTable({
    ingredients,
    canExport = false,
}: {
    ingredients: IngredientTableRow[];
    canExport?: boolean;
}) {
    const [editingId, setEditingId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<IngredientTableRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const visibleIngredients = ingredients.filter(ingredient => ingredient.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const handleExport = async () => {
        if (!canExport) return;
        const data = ingredients.map(ing => ({
            'Nome': ing.name.replace(/^\[Meu\]\s*/, ''),
            'Energia': ing.energy,
            'Proteína': ing.protein,
            'Carboidratos': ing.carbs,
            'Gorduras Totais': ing.fatTotal,
            'Gorduras Saturadas': ing.fatSat,
            'Gorduras Trans': ing.fatTrans,
            'Fibra': ing.fiber,
            'Sódio': ing.sodium,
            'Açúcares Totais': ing.sugarTotal,
            'Açúcares Adicionados': ing.sugarAdded,
        }));

        try {
            const { default: ExcelJS } = await import("exceljs");
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet("Meus Ingredientes");
            const headers = Object.keys(data[0] ?? {
                'Nome': '',
                'Energia': '',
                'Proteína': '',
                'Carboidratos': '',
                'Gorduras Totais': '',
                'Gorduras Saturadas': '',
                'Gorduras Trans': '',
                'Fibra': '',
                'Sódio': '',
                'Açúcares Totais': '',
                'Açúcares Adicionados': '',
            });

            worksheet.columns = headers.map((header) => ({
                header,
                key: header,
                width: Math.max(14, header.length + 2),
            }));
            worksheet.addRows(data);

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "meus-ingredientes.xlsx";
            link.click();
            URL.revokeObjectURL(url);
        } catch {
            toast.error("Erro ao exportar ingredientes.");
        }
    };

    const handleDelete = async () => {
        if (deleteTarget) {
            setDeleting(true);
            const res = await deleteCustomIngredient(deleteTarget.id);
            if (res.error) {
                toast.error(res.error);
            } else {
                toast.success("Ingrediente excluído.");
                setDeleteTarget(null);
            }
            setDeleting(false);
        }
    };

    return (
        <Card>
            <CardHeader className="border-b">
                <CardTitle>Ingredientes cadastrados</CardTitle>
                <CardDescription>Valores por 100 g de ingrediente. O traço indica dado não informado.</CardDescription>
                <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
                    <InputGroup className="w-full sm:max-w-xs">
                        <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
                        <InputGroupInput
                            type="search"
                            placeholder="Buscar ingrediente..."
                            aria-label="Buscar ingrediente cadastrado"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </InputGroup>
                    <ImportIngredientsDialog />
                    {canExport ? (
                        <Button onClick={handleExport} variant="outline">
                            <Download data-icon="inline-start" />
                            Exportar
                        </Button>
                    ) : null}
                </div>
            </CardHeader>

            <CardContent className="overflow-x-auto px-0">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead scope="col" className="min-w-32">Ingrediente</TableHead>
                            {comparisonColumns.map(({ key, label, unit }) => (
                                <TableHead key={key} scope="col" className="hidden h-auto whitespace-normal py-2 text-right xl:table-cell">
                                    {label} <span className="block">({unit})</span>
                                </TableHead>
                            ))}
                            <TableHead scope="col" className="w-px">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {visibleIngredients.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={comparisonColumns.length + 2} className="h-24 whitespace-normal text-center">
                                    {ingredients.length ? "Nenhum ingrediente corresponde à busca." : "Adicione ou importe seu primeiro ingrediente."}
                                </TableCell>
                            </TableRow>
                        ) : (
                            visibleIngredients.map((ingredient) => (
                                <TableRow key={ingredient.id}>
                                    <TableCell className="whitespace-normal align-top">
                                        <span className="break-words font-medium">{ingredient.name}</span>
                                        <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3 xl:hidden">
                                            {comparisonColumns.map(({ key, label, unit }) => (
                                                <div key={key} className="flex flex-wrap justify-between gap-x-2 text-xs">
                                                    <dt className="text-muted-foreground">{label}</dt>
                                                    <dd className="tabular-nums">
                                                        {ingredient[key] == null ? <span aria-label="Não informado">—</span> : formatComparisonValue(ingredient[key]) + " " + unit}
                                                    </dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </TableCell>
                                    {comparisonColumns.map(({ key }) => (
                                        <TableCell key={key} className="hidden text-right tabular-nums xl:table-cell">
                                            {ingredient[key] == null ? <span aria-label="Não informado">—</span> : formatComparisonValue(ingredient[key])}
                                        </TableCell>
                                    ))}
                                    <TableCell className="align-top">
                                        <div className="flex flex-col gap-1 sm:flex-row">
                                            <InspectIngredientDialog ingredient={ingredient} />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => setEditingId(ingredient.id)}
                                            >
                                                <Edit2 aria-hidden="true" />
                                                <span className="sr-only">Editar {ingredient.name}</span>
                                            </Button>
                                            <Button
                                                variant="destructive"
                                                size="icon"
                                                onClick={() => setDeleteTarget(ingredient)}
                                            >
                                                <Trash2 aria-hidden="true" />
                                                <span className="sr-only">Excluir {ingredient.name}</span>
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </CardContent>

            {/* Edit Dialog */}
            {editingId && (
                <AddIngredientForm
                    key={editingId}
                    initialData={ingredients.find(i => i.id === editingId)}
                    open={true}
                    onOpenChange={(open) => !open && setEditingId(null)}
                />
            )}

            <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir ingrediente?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta ação remove “{deleteTarget?.name}” da sua biblioteca e não pode ser desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={deleting}>
                            {deleting ? <Spinner data-icon="inline-start" /> : <Trash2 data-icon="inline-start" />}
                            {deleting ? "Excluindo..." : "Excluir ingrediente"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    )
}
