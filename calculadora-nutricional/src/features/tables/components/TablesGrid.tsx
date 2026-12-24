'use client';

import Link from "next/link";
import { Download, FileText, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { DeleteTableButton } from "@/features/tables/components/DeleteTableButton";
import { useSiteLanguage } from "@/features/i18n/components/LanguageSwitcher";

type TableType = {
    id: string;
    title: string;
    portion: number;
    uom: string;
    popGroup: string;
    createdAt: string;
};

export function TablesGrid({
    tables,
    hasExports,
    page,
    pageSize,
    total,
    searchQuery,
}: {
    tables: TableType[];
    hasExports: boolean;
    page: number;
    pageSize: number;
    total: number;
    searchQuery: string;
}) {
    const { language } = useSiteLanguage();

    const pageHref = (targetPage: number) => {
        const params = new URLSearchParams();
        if (searchQuery) params.set("q", searchQuery);
        if (targetPage > 1) params.set("page", String(targetPage));
        const query = params.toString();
        return `/dashboard/tables${query ? `?${query}` : ""}`;
    };

    const formatDate = (value: string) =>
        new Date(value).toLocaleDateString(language, {
            timeZone: "America/Sao_Paulo",
        });

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <form action="/dashboard/tables" method="get" className="w-full max-w-sm">
                    <InputGroup>
                        <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
                        <InputGroupInput
                            type="search"
                            name="q"
                            placeholder="Buscar tabela..."
                            defaultValue={searchQuery}
                            aria-label="Buscar tabela por nome"
                        />
                    </InputGroup>
                </form>
            </div>

            {tables.length === 0 ? (
                    <Empty className="bg-card">
                        <EmptyHeader>
                            <EmptyMedia variant="icon"><FileText aria-hidden="true" /></EmptyMedia>
                            <EmptyTitle>{searchQuery ? "Nenhuma tabela encontrada" : "Nenhuma tabela salva"}</EmptyTitle>
                            <EmptyDescription>
                                {searchQuery ? "Tente buscar com outro nome." : "Crie sua primeira tabela nutricional para começar."}
                            </EmptyDescription>
                        </EmptyHeader>
                        {!searchQuery ? (
                            <EmptyContent>
                                <Button asChild><Link href="/dashboard/new"><Plus data-icon="inline-start" />Criar tabela</Link></Button>
                            </EmptyContent>
                        ) : null}
                    </Empty>
            ) : (
                <ul aria-label="Tabelas salvas" className="divide-y rounded-lg border bg-card">
                    {tables.map(table => (
                        <li key={table.id} className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-start gap-3">
                                <FileText className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                                <div className="flex min-w-0 flex-col gap-1 [overflow-wrap:anywhere]">
                                    <Link href={`/dashboard/edit/${table.id}`} className="font-semibold hover:underline">
                                        {table.title}
                                    </Link>
                                    <ul aria-label="Dados da tabela" className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                                        <li>Porção: {table.portion} {table.uom}</li>
                                        <li>Grupo: {table.popGroup}</li>
                                        <li><time dateTime={table.createdAt}>Criado em {formatDate(table.createdAt)}</time></li>
                                    </ul>
                                </div>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-1 sm:justify-end">
                                <Button variant="outline" size="sm" asChild>
                                    <Link href={`/dashboard/edit/${table.id}`} aria-label={`Editar ${table.title}`}>Editar</Link>
                                </Button>
                                {hasExports && (
                                    <Button variant="ghost" size="sm" asChild>
                                        <a href={`/api/export/memorial?tableId=${encodeURIComponent(table.id)}`} download aria-label={`Baixar memorial em PDF de ${table.title}`}>
                                            <Download data-icon="inline-start" />
                                            Memorial
                                        </a>
                                    </Button>
                                )}
                                <DeleteTableButton tableId={table.id} title={table.title} />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {total > pageSize ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm text-muted-foreground">
                    <span>Mostrando {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} de {total}</span>
                    <div className="flex gap-2">
                        {page > 1 ? (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={pageHref(page - 1)}>Anterior</Link>
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" disabled>Anterior</Button>
                        )}
                        {page * pageSize < total ? (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={pageHref(page + 1)}>Próxima</Link>
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" disabled>Próxima</Button>
                        )}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
