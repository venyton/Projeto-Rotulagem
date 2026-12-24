import { ClipboardList } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PLATFORM_PERMISSIONS } from "@/features/platform-iam/domain/platform-authorization";
import { requirePlatformPagePermission } from "@/features/platform-iam/services/platform-access";
import { prisma } from "@/lib/prisma";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "medium" }).format(value);
}

function resultLabel(value: string) {
  const labels: Record<string, string> = { SUCCESS: "Permitido", DENIED: "Negado", ERROR: "Falhou" };
  return labels[value] ?? value;
}

export default async function PlatformAuditPage() {
  await requirePlatformPagePermission({
    permission: PLATFORM_PERMISSIONS.AUDIT_READ,
    action: "platform.audit.viewed",
    targetId: "/admin/audit",
  });

  const events = await prisma.securityAuditLog.findMany({
    where: { permission: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      action: true,
      permission: true,
      actorRole: true,
      result: true,
      targetType: true,
      targetId: true,
      correlationId: true,
      privilegedSessionId: true,
      createdAt: true,
      user: { select: { email: true } },
    },
  });

  return (
    <>
      <PageHeader title="Auditoria da plataforma" actions={<Badge variant="outline">50 mais recentes · dados sanitizados</Badge>} />

      {events.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><ClipboardList aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>Nenhum evento administrativo</EmptyTitle>
            <EmptyDescription>Nenhum acesso administrativo registrado.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Eventos recentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="hidden lg:block">
              <Table containerProps={{ role: "region", "aria-label": "Tabela de eventos de auditoria", tabIndex: 0, className: "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring" }}>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Ator</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Permissão</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead>Alvo</TableHead>
                    <TableHead>Acesso temporário</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell>{formatDate(event.createdAt)}</TableCell>
                      <TableCell>{event.user?.email || "Sistema"}</TableCell>
                      <TableCell>{event.action}</TableCell>
                      <TableCell>{event.permission}</TableCell>
                      <TableCell><Badge variant="outline">{resultLabel(event.result)}</Badge></TableCell>
                      <TableCell>{event.targetId || event.targetType || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{event.privilegedSessionId || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul aria-label="Eventos de auditoria" className="divide-y lg:hidden">
              {events.map((event) => (
                <li key={event.id} className="flex min-w-0 flex-col gap-2 py-3 text-sm [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-start gap-2">
                    <p className="min-w-0 flex-1 font-semibold">{event.action}</p>
                    <Badge variant="outline">{resultLabel(event.result)}</Badge>
                  </div>
                  <p className="text-muted-foreground">{formatDate(event.createdAt)} · {event.user?.email || "Sistema"}</p>
                  <details className="flex flex-col text-muted-foreground">
                    <summary className="min-h-6 cursor-pointer font-medium text-foreground">Detalhes do evento</summary>
                    {event.actorRole && <p>Perfil: {event.actorRole}</p>}
                    <p>Permissão: {event.permission}</p>
                    <p>Alvo: {event.targetId || event.targetType || "—"}</p>
                    <p>Correlação: {event.correlationId || "—"}</p>
                    <p>Acesso temporário: {event.privilegedSessionId || "—"}</p>
                  </details>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  );
}
