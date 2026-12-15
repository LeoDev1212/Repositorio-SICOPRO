"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { FileText, FileUp, FolderOpen, Search, Upload } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/providers/auth-provider";
import { EmptyState } from "@/components/shell/empty-state";
import { InlineError } from "@/components/shell/inline-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch, ApiError } from "@/lib/api";
import type { Contract, ContractDocument, DocumentBloque } from "@/lib/types";

const DOCUMENT_BLOCKS: { value: DocumentBloque; label: string }[] = [
  { value: "catalogo", label: "Catálogo de conceptos" },
  { value: "programa", label: "Programa de obra" },
  { value: "garantias", label: "Garantías" },
  { value: "amortizacion", label: "Amortización del anticipo" },
  { value: "juridico", label: "Información jurídica" },
  { value: "contrato", label: "Contrato digitalizado" },
];

const ALLOWED_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png", "dwg", "xml"]);
const MAX_FILE_SIZE = 50 * 1024 * 1024;

function getErrorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError) || !error.body || typeof error.body !== "object") {
    return fallback;
  }

  const body = error.body as Record<string, unknown>;
  if (typeof body.detail === "string") return body.detail;
  if (typeof body.archivo === "string") return body.archivo;
  if (Array.isArray(body.archivo) && typeof body.archivo[0] === "string") {
    return body.archivo[0];
  }
  return fallback;
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function blockLabel(block: DocumentBloque) {
  return DOCUMENT_BLOCKS.find((item) => item.value === block)?.label ?? block;
}

function documentDate(value: string) {
  return new Date(value).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function DocumentosPage() {
  const { me } = useAuth();
  const canManageDocuments = me?.role === "dependencia" || me?.role === "residente";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [contratos, setContratos] = useState<Contract[]>([]);
  const [documentos, setDocumentos] = useState<ContractDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState<number | null>(null);

  const [contratoFiltro, setContratoFiltro] = useState("todos");
  const [bloqueFiltro, setBloqueFiltro] = useState("todos");
  const [estadoFiltro, setEstadoFiltro] = useState("todos");
  const [busqueda, setBusqueda] = useState("");

  const [contratoCarga, setContratoCarga] = useState("");
  const [bloqueCarga, setBloqueCarga] = useState<DocumentBloque>("contrato");

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [contractsData, documentsData] = await Promise.all([
        apiFetch<Contract[]>("/contratos/"),
        apiFetch<ContractDocument[]>("/documentos/archivos/"),
      ]);
      setContratos(contractsData);
      setDocumentos(documentsData);
      setContratoCarga((current) =>
        contractsData.some((contract) => String(contract.id) === current)
          ? current
          : String(contractsData[0]?.id ?? ""),
      );
    } catch (error) {
      setLoadError(getErrorMessage(error, "No se pudieron cargar los documentos."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timeout);
  }, [load]);

  const contratoPorId = useMemo(
    () => new Map(contratos.map((contract) => [contract.id, contract])),
    [contratos],
  );

  const documentosFiltrados = useMemo(() => {
    const query = busqueda.trim().toLocaleLowerCase("es-MX");
    return documentos.filter((document) => {
      const contract = contratoPorId.get(document.contrato);
      const matchesContract =
        contratoFiltro === "todos" || String(document.contrato) === contratoFiltro;
      const matchesBlock = bloqueFiltro === "todos" || document.bloque === bloqueFiltro;
      const matchesStatus = estadoFiltro === "todos" || document.estado === estadoFiltro;
      const matchesQuery =
        !query ||
        document.nombre.toLocaleLowerCase("es-MX").includes(query) ||
        (contract?.no_contrato.toLocaleLowerCase("es-MX").includes(query) ?? false);
      return matchesContract && matchesBlock && matchesStatus && matchesQuery;
    });
  }, [bloqueFiltro, busqueda, contratoFiltro, contratoPorId, documentos, estadoFiltro]);

  const vigentes = documentos.filter((document) => document.estado === "vigente").length;
  const contratosConDocumentos = new Set(
    documentos.filter((document) => document.estado === "vigente").map((document) => document.contrato),
  ).size;

  async function uploadFile(file: File, contractId: string, block: DocumentBloque) {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      setActionError("Formato no permitido. Usa PDF, JPG, JPEG, PNG, DWG o XML.");
      return false;
    }
    if (file.size > MAX_FILE_SIZE) {
      setActionError("El archivo no puede pesar más de 50 MB.");
      return false;
    }

    const formData = new FormData();
    formData.append("contrato", contractId);
    formData.append("bloque", block);
    formData.append("nombre", file.name);
    formData.append("archivo", file);

    setActionError(null);
    setUploading(true);
    try {
      await apiFetch<ContractDocument>("/documentos/archivos/", {
        method: "POST",
        body: formData,
      });
      await load();
      toast.success("Documento cargado.");
      return true;
    } catch (error) {
      setActionError(getErrorMessage(error, "No se pudo cargar el documento."));
      return false;
    } finally {
      setUploading(false);
    }
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = fileInputRef.current?.files?.[0];
    if (!contratoCarga || !file) {
      setActionError("Selecciona un contrato y un archivo.");
      return;
    }

    if (await uploadFile(file, contratoCarga, bloqueCarga)) {
      form.reset();
    }
  }

  async function handleReplace(documentId: number, event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    const currentDocument = documentos.find((document) => document.id === documentId);
    if (!currentDocument) {
      setActionError("No se encontró el documento que quieres sustituir.");
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      setActionError("Formato no permitido. Usa PDF, JPG, JPEG, PNG, DWG o XML.");
      input.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setActionError("El archivo no puede pesar más de 50 MB.");
      input.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("nombre", file.name);
    formData.append("archivo", file);
    setActionError(null);
    setReplacingId(documentId);
    try {
      await apiFetch<ContractDocument>(`/documentos/archivos/${documentId}/sustituir/`, {
        method: "POST",
        body: formData,
      });
      await load();
      toast.success("Documento sustituido; la versión anterior se conserva en el historial.");
    } catch (error) {
      setActionError(getErrorMessage(error, "No se pudo sustituir el documento."));
    } finally {
      setReplacingId(null);
      input.value = "";
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-wide text-primary">
          Repositorio de obra
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Documentos</h1>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">
          Consulta y administra los archivos de los contratos disponibles para tu rol.
        </p>
      </header>

      <section aria-label="Resumen de documentos" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[
          { label: "Archivos vigentes", value: vigentes, icon: FileText },
          { label: "Contratos con archivos", value: contratosConDocumentos, icon: FolderOpen },
          { label: "Bloques por contrato", value: DOCUMENT_BLOCKS.length, icon: FileUp },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="rounded-2xl border-border/70 shadow-sm">
            <CardContent className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="line-clamp-2 text-xs font-medium leading-4 text-muted-foreground">
                  {label}
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {loading ? <Skeleton className="h-7 w-10" /> : value}
                </p>
              </div>
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </CardContent>
          </Card>
        ))}
      </section>

      {canManageDocuments ? (
        <Card className="rounded-2xl border-primary/15 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="size-4 text-primary" aria-hidden="true" />
              Cargar al expediente
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Dependencia y Residente pueden cargar documentos. Cada bloque requiere un archivo vigente
              para completar la documentación del contrato.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <form className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.2fr_auto]" onSubmit={handleUpload}>
              <Select value={contratoCarga} onValueChange={(value) => setContratoCarga(value ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona un contrato" />
                </SelectTrigger>
                <SelectContent>
                  {contratos.map((contract) => (
                    <SelectItem key={contract.id} value={String(contract.id)}>
                      {contract.no_contrato} — {contract.objeto}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={bloqueCarga}
                onValueChange={(value) => {
                  if (value) setBloqueCarga(value as DocumentBloque);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona un bloque" />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_BLOCKS.map((block) => (
                    <SelectItem key={block.value} value={block.value}>
                      {block.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.dwg,.xml"
                aria-label="Seleccionar archivo"
                disabled={uploading || contratos.length === 0}
                className="h-10 cursor-pointer bg-background text-sm file:mr-3 file:rounded-md file:bg-primary/10 file:px-2 file:py-1 file:text-primary"
              />
              <Button
                type="submit"
                disabled={uploading || !contratoCarga || contratos.length === 0}
                className="w-full xl:w-auto"
              >
                {uploading ? "Cargando..." : "Subir documento"}
              </Button>
            </form>
            <p className="text-xs text-muted-foreground">
              Formatos: PDF, JPG, JPEG, PNG, DWG y XML. Tamaño máximo: 50 MB.
            </p>
            {contratos.length === 0 && !loading ? (
              <p className="text-sm text-muted-foreground">
                No hay contratos disponibles en tu cartera para cargar documentos.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
          Tienes acceso de consulta. La carga y sustitución están disponibles para Dependencia y
          Residente.
        </p>
      )}

      {actionError ? <InlineError>{actionError}</InlineError> : null}

      <Card className="min-w-0 overflow-hidden rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">Archivos del expediente</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Buscar archivo o contrato"
                aria-label="Buscar archivo o contrato"
                className="pl-9"
              />
            </div>

            <Select value={contratoFiltro} onValueChange={(value) => setContratoFiltro(value ?? "todos")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Todos los contratos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los contratos</SelectItem>
                {contratos.map((contract) => (
                  <SelectItem key={contract.id} value={String(contract.id)}>
                    {contract.no_contrato}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={bloqueFiltro} onValueChange={(value) => setBloqueFiltro(value ?? "todos")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Todos los bloques" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los bloques</SelectItem>
                {DOCUMENT_BLOCKS.map((block) => (
                  <SelectItem key={block.value} value={block.value}>
                    {block.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={estadoFiltro} onValueChange={(value) => setEstadoFiltro(value ?? "todos")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Todos los estados" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los estados</SelectItem>
                <SelectItem value="vigente">Vigentes</SelectItem>
                <SelectItem value="sustituido">Versiones anteriores</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loadError ? (
            <div className="space-y-3">
              <InlineError>{loadError}</InlineError>
              <Button variant="outline" onClick={() => void load()}>
                Reintentar
              </Button>
            </div>
          ) : loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : documentosFiltrados.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              eyebrow="Expediente contractual"
              title={documentos.length === 0 ? "Aún no hay documentos cargados" : "No hay resultados"}
              description={
                documentos.length === 0
                  ? "Al cargar archivos en los bloques de un contrato, aparecerán aquí con su estado y versiones."
                  : "Prueba con otros filtros o cambia el texto de búsqueda."
              }
            />
          ) : (
            <>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {documentosFiltrados.length} archivo{documentosFiltrados.length === 1 ? "" : "s"}
              </p>

              <div className="grid gap-3 md:hidden">
                {documentosFiltrados.map((document) => {
                  const contract = contratoPorId.get(document.contrato);
                  const inputId = `replace-document-${document.id}`;
                  return (
                    <article key={document.id} className="min-w-0 rounded-xl border bg-background p-4">
                      <div className="flex min-w-0 items-start justify-between gap-3">
                        <div className="min-w-0">
                          <a
                            href={document.archivo}
                            target="_blank"
                            rel="noreferrer"
                            className="break-words font-medium text-primary underline-offset-2 hover:underline"
                          >
                            {document.nombre}
                          </a>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {contract?.no_contrato ?? `Contrato #${document.contrato}`}
                          </p>
                        </div>
                        <Badge variant={document.estado === "vigente" ? "default" : "secondary"}>
                          {document.estado === "vigente" ? "Vigente" : "Sustituido"}
                        </Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                        <span>{blockLabel(document.bloque)}</span>
                        <span>{document.formato.toUpperCase()}</span>
                        <span>{formatBytes(document.tamano)}</span>
                        <span>{documentDate(document.fecha_carga)}</span>
                      </div>
                      {canManageDocuments && document.estado === "vigente" ? (
                        <div className="mt-3 border-t pt-3">
                          <label
                            htmlFor={inputId}
                            className="cursor-pointer text-sm font-medium text-primary hover:underline"
                          >
                            {replacingId === document.id ? "Sustituyendo..." : "Sustituir versión"}
                          </label>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Archivo</TableHead>
                      <TableHead>Contrato</TableHead>
                      <TableHead>Bloque</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Tamaño</TableHead>
                      <TableHead>Fecha de carga</TableHead>
                      {canManageDocuments ? <TableHead className="text-right">Acción</TableHead> : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documentosFiltrados.map((document) => {
                      const contract = contratoPorId.get(document.contrato);
                      const inputId = `replace-document-${document.id}`;
                      return (
                        <TableRow key={document.id}>
                          <TableCell className="max-w-64">
                            <a
                              href={document.archivo}
                              target="_blank"
                              rel="noreferrer"
                              className="block truncate font-medium text-primary underline-offset-2 hover:underline"
                            >
                              {document.nombre}
                            </a>
                            <span className="font-mono text-[10px] uppercase text-muted-foreground">
                              {document.formato}
                            </span>
                          </TableCell>
                          <TableCell>{contract?.no_contrato ?? `#${document.contrato}`}</TableCell>
                          <TableCell>{blockLabel(document.bloque)}</TableCell>
                          <TableCell>
                            <Badge variant={document.estado === "vigente" ? "default" : "secondary"}>
                              {document.estado === "vigente" ? "Vigente" : "Sustituido"}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatBytes(document.tamano)}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            {documentDate(document.fecha_carga)}
                          </TableCell>
                          {canManageDocuments ? (
                            <TableCell className="text-right">
                              {document.estado === "vigente" ? (
                                <label
                                  htmlFor={inputId}
                                  className="cursor-pointer text-sm font-medium text-primary hover:underline"
                                >
                                  {replacingId === document.id ? "Sustituyendo..." : "Sustituir"}
                                </label>
                              ) : (
                                <span className="text-xs text-muted-foreground">Historial</span>
                              )}
                            </TableCell>
                          ) : null}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              {canManageDocuments
                ? documentosFiltrados
                    .filter((document) => document.estado === "vigente")
                    .map((document) => (
                      <input
                        key={document.id}
                        id={`replace-document-${document.id}`}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.dwg,.xml"
                        className="sr-only"
                        disabled={replacingId !== null}
                        onChange={(event) => void handleReplace(document.id, event)}
                      />
                    ))
                : null}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
