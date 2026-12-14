"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FileText, FolderCheck, FolderOpen, Plus, TrendingUp } from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { EmptyState } from "@/components/shell/empty-state";
import { InlineError } from "@/components/shell/inline-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { apiFetch } from "@/lib/api";
import { STATUS_LABELS, STATUS_VARIANTS } from "@/lib/contract-status";
import { formatMoney } from "@/lib/format";
import { NAV_ITEMS } from "@/lib/nav";
import type { Contract } from "@/lib/types";

function ResponsablesCell({ contrato }: { contrato: Contract }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <div className="cursor-default space-y-0.5 text-xs">
            <p className="truncate">
              <span className="text-muted-foreground">Res:</span>{" "}
              {contrato.residente_detalle.nombre}
            </p>
            <p className="truncate">
              <span className="text-muted-foreground">Sup:</span>{" "}
              {contrato.supervisor_detalle?.nombre ?? "—"}
            </p>
            <p className="truncate">
              <span className="text-muted-foreground">Sprt:</span>{" "}
              {contrato.superintendente_detalle?.nombre ?? "—"}
            </p>
          </div>
        }
      />
      <TooltipContent side="left" className="max-w-none">
        <div className="space-y-1 text-left">
          <p>
            <span className="text-background/60">Contratista:</span>{" "}
            {contrato.contratista_detalle.nombre}
          </p>
          <p>
            <span className="text-background/60">Empresa de supervisión:</span>{" "}
            {contrato.empresa_supervision_detalle?.nombre ?? "—"}
          </p>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

export default function ContratosPage() {
  const { me } = useAuth();
  const [contratos, setContratos] = useState<Contract[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<Contract[]>("/contratos/")
      .then((data) => {
        if (active) setContratos(data);
      })
      .catch(() => {
        if (active) setError("No se pudieron cargar los contratos.");
      });
    return () => {
      active = false;
    };
  }, []);

  const resumen = contratos
    ? [
        {
          label: "Registrados",
          value: contratos.filter((contrato) => contrato.status === "registrado").length,
          icon: FileText,
        },
        {
          label: "Activos",
          value: contratos.filter((contrato) => contrato.status === "activo").length,
          icon: TrendingUp,
        },
        {
          label: "En cierre",
          value: contratos.filter((contrato) => contrato.status === "en_cierre").length,
          icon: FolderOpen,
        },
        {
          label: "Cerrados",
          value: contratos.filter((contrato) => contrato.status === "cerrado").length,
          icon: FolderCheck,
        },
      ]
    : null;
  const accesosRapidos = me
    ? NAV_ITEMS.filter(
        (item) =>
          item.href !== "/contratos" &&
          item.href !== "/auditoria" &&
          item.roles.includes(me.role),
      ).slice(0, 3)
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contratos</h1>
          <p className="text-muted-foreground">
            Contratos de obra pública registrados en la plataforma.
          </p>
        </div>
        {me?.role === "dependencia" ? (
          <Button className="w-full sm:w-auto" nativeButton={false} render={<Link href="/contratos/nuevo" />}>
            <Plus />
            Nuevo contrato
          </Button>
        ) : null}
      </div>

      {resumen && !error ? (
        <section aria-label="Resumen por estado" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {resumen.map(({ label, value, icon: Icon }) => (
            <Card key={label} className="rounded-2xl border-border/70 shadow-sm">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="line-clamp-2 text-xs font-medium leading-4 text-muted-foreground">
                    {label}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}

      {accesosRapidos.length > 0 ? (
        <section aria-label="Accesos rápidos" className="space-y-2">
          <h2 className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            Accesos rápidos
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {accesosRapidos.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-3 py-3 shadow-sm transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-4"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <item.icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="line-clamp-2 text-sm font-medium">{item.title}</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <Card>
        <CardContent className="p-0">
          {error ? (
            <div className="p-4 sm:p-6">
              <InlineError>{error}</InlineError>
            </div>
          ) : contratos === null ? (
            <div className="space-y-3 p-6">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : contratos.length === 0 ? (
            <EmptyState
              icon={FileText}
              eyebrow="Cartera contractual"
              title={me?.role === "dependencia" ? "La cartera está lista para iniciar" : "Sin contratos disponibles"}
              description={
                me?.role === "dependencia"
                  ? "Los contratos registrados aparecerán aquí con su monto, vigencia, responsables y estado documental."
                  : "Cuando te asignen a un contrato, podrás consultar aquí sus datos y seguimiento."
              }
            />
          ) : (
            <>
              <div className="grid gap-3 p-3 xl:hidden">
                {contratos.map((contrato) => (
                  <Link
                    key={contrato.id}
                    href={`/contratos/${contrato.id}`}
                    className="group min-w-0 rounded-xl border bg-background p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-muted/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{contrato.no_contrato}</p>
                        <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">
                          {contrato.objeto}
                        </p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          Residente: {contrato.residente_detalle.nombre}
                        </p>
                      </div>
                      <Badge variant={STATUS_VARIANTS[contrato.status]}>
                        {STATUS_LABELS[contrato.status]}
                      </Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
                      <span className="font-semibold tabular-nums">{formatMoney(contrato.monto)}</span>
                      <span className="text-muted-foreground">
                        {contrato.fecha_inicio} — {contrato.fecha_termino}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-end gap-1 text-xs font-medium text-primary">
                      Ver contrato
                      <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                ))}
              </div>
              <div className="hidden xl:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No. de contrato</TableHead>
                      <TableHead>Objeto</TableHead>
                      <TableHead>Monto</TableHead>
                      <TableHead>Inicio</TableHead>
                      <TableHead>Término</TableHead>
                      <TableHead>Estatus</TableHead>
                      <TableHead>Responsables</TableHead>
                      <TableHead className="text-right">Documentación</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contratos.map((contrato) => (
                      <TableRow key={contrato.id}>
                        <TableCell className="font-medium">{contrato.no_contrato}</TableCell>
                        <TableCell className="max-w-xs truncate">{contrato.objeto}</TableCell>
                        <TableCell>{formatMoney(contrato.monto)}</TableCell>
                        <TableCell>{contrato.fecha_inicio}</TableCell>
                        <TableCell>{contrato.fecha_termino}</TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANTS[contrato.status]}>
                            {STATUS_LABELS[contrato.status]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <ResponsablesCell contrato={contrato} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href={`/contratos/${contrato.id}`} />}
                          >
                            Ver
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
