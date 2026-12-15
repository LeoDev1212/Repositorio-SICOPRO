"use client";

import { useState } from "react";
import { CircleHelp, ListChecks } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ROLE_LABELS } from "@/lib/roles";
import type { Role } from "@/lib/types";

interface GuideContent {
  title: string;
  description: string;
  steps: string[];
  note?: string;
}

function getGuide(pathname: string, role: Role | null): GuideContent {
  const [section = "contratos", recordId] = pathname.split("/").filter(Boolean);
  const isDetail = Boolean(recordId && !(section === "contratos" && recordId === "nuevo"));

  switch (section) {
    case "contratos":
      if (recordId === "nuevo") {
        return {
          title: "Registrar un contrato",
          description: "Captura la información base y prepara la documentación antes de activarlo.",
          steps: [
            "Completa los datos del contrato, monto, vigencia y responsables.",
            "Guarda el registro y revisa sus pestañas de catálogo, programa y documentos.",
            "La Dependencia puede activarlo cuando el checklist documental esté completo.",
          ],
        };
      }
      if (isDetail) {
        return {
          title: "Revisar un contrato",
          description: "El detalle reúne los datos principales y la documentación de la obra.",
          steps: [
            "Confirma el estado, monto, vigencia y responsables.",
            "Revisa el checklist y las pestañas de catálogo, programa, garantías y documentos.",
            "Si eres Dependencia, activa el contrato solo cuando la documentación esté completa.",
          ],
        };
      }
      return {
        title: "Tu cartera de contratos",
        description:
          role === "dependencia"
            ? "Desde aquí puedes registrar contratos y consultar el estado de tu cartera."
            : "Aquí aparecen los contratos disponibles para tu perfil y sus estados.",
        steps:
          role === "dependencia"
            ? [
                "Usa Nuevo contrato para registrar una obra.",
                "Consulta los conteos para ubicar contratos registrados, activos o en cierre.",
                "Abre una tarjeta para revisar datos, responsables y documentación.",
              ]
            : [
                "Consulta los conteos por estado para ubicar tus contratos.",
                "Abre una tarjeta para revisar datos, responsables y documentación.",
                "Usa los accesos rápidos para entrar a Bitácora, Estimaciones u otros módulos.",
              ],
      };

    case "bitacora":
      if (isDetail) {
        return {
          title: "Trabajar con la bitácora",
          description: "Las notas quedan foliadas y forman el historial oficial de obra.",
          steps:
            role === "residente"
              ? [
                  "Registra cada evento con su clasificación y una descripción clara.",
                  "Revisa las notas anteriores y conserva el orden cronológico.",
                  "Cierra la bitácora cuando corresponda; después ya no se pueden agregar notas.",
                ]
              : ["Consulta las notas por folio, clasificación y fecha.", "Si la bitácora sigue abierta, los perfiles autorizados pueden agregar notas."],
          note: "Residente, Superintendente y Supervisión pueden agregar notas mientras la bitácora esté abierta.",
        };
      }
      return {
        title: "Bitácora de obra",
        description: "Selecciona un contrato para consultar el historial de eventos.",
        steps:
          role === "residente"
            ? [
                "Abre una bitácora para un contrato activo que todavía no tenga una.",
                "Después entra al registro para añadir notas con folio.",
                "Usa la clasificación adecuada para avances, incidencias y otros eventos.",
              ]
            : ["Abre una bitácora asignada para revisar sus notas.", "Los botones disponibles dependen de tu rol y de si el registro sigue abierto."],
      };

    case "estimaciones":
      if (isDetail) {
        const steps =
          role === "superintendente"
            ? [
                "Verifica cantidades ejecutadas, generadores y evidencias.",
                "Revisa importes y deducciones antes de presentar la estimación.",
                "Atiende cualquier rechazo y vuelve a presentar cuando esté corregida; firma si queda pendiente tu firma.",
              ]
            : role === "residente"
              ? [
                  "Compara cantidades y evidencias con el trabajo ejecutado.",
                  "Revisa las deducciones y usa Aprobar o Rechazar cuando el estado lo permita.",
                  "Consulta firmas e historial para dar seguimiento.",
                ]
              : role === "finanzas"
                ? [
                    "Confirma que la estimación esté firmada y revisa el importe neto.",
                    "En el panel de pago, registra el pago una vez que se haya realizado.",
                    "Consulta el historial para verificar el cambio de estado.",
                  ]
                : role === "supervision"
                  ? [
                      "Revisa resumen, cuadro de cantidades y evidencias.",
                      "Firma cuando la estimación esté pendiente de tu firma.",
                      "Consulta el historial para saber quién realizó cada paso.",
                    ]
                  : [
                      "Revisa el estado, los importes, las firmas y el historial.",
                      "Da seguimiento al trámite; las acciones de revisión y pago corresponden a otros roles.",
                    ];
        return {
          title: "Revisar una estimación",
          description: "Sigue el estado del trámite y usa únicamente la acción habilitada para tu perfil.",
          steps,
          note: "Las acciones cambian según el estado de la estimación y las firmas pendientes.",
        };
      }
      return {
        title: "Estimaciones",
        description: "La lista muestra periodo, importe y etapa de revisión o pago.",
        steps:
          role === "superintendente"
            ? [
                "Crea una estimación para un contrato activo e indica el mes del programa.",
                "Abre el borrador para capturar cantidades ejecutadas y evidencias.",
                "Preséntala cuando los datos estén completos.",
              ]
            : role === "finanzas"
              ? ["Abre las estimaciones firmadas.", "Revisa el importe neto y registra el pago desde su detalle cuando corresponda."]
              : role === "residente"
                ? ["Abre las estimaciones pendientes de revisión.", "Verifica cantidades e importes y aprueba o rechaza con el motivo necesario."]
                : role === "supervision"
                  ? [
                      "Abre una estimación para revisar su avance.",
                      "Firma desde el detalle cuando esté pendiente tu firma.",
                    ]
                  : [
                      "Abre una estimación para consultar su estado e historial.",
                      "El detalle muestra las firmas y el estado del pago.",
                    ],
      };

    case "convenios":
      if (isDetail) {
        return {
          title: "Revisar un convenio",
          description: "Verifica la justificación y los cambios de monto, plazo o cantidades.",
          steps:
            role === "dependencia"
              ? [
                  "Comprueba que los cambios requeridos estén completos.",
                  "Aprueba el borrador o recházalo indicando el motivo.",
                  "Revisa el estado final del convenio.",
                ]
              : role === "residente"
                ? [
                    "Completa la justificación y los conceptos que correspondan.",
                    "Revisa el delta de monto o plazo antes de guardar.",
                    "Da seguimiento a la decisión de la Dependencia.",
                  ]
                : ["Consulta la justificación, los conceptos y el estado del convenio."],
          note: "Solo Dependencia puede aprobar o rechazar; Residentes y Dependencia pueden editar borradores.",
        };
      }
      return {
        title: "Convenios modificatorios",
        description: "Aquí se consultan las solicitudes que modifican cantidades, monto o plazo.",
        steps:
          role === "residente" || role === "dependencia"
            ? [
                "Crea un borrador y selecciona el contrato y tipo de modificación.",
                "Completa la justificación y los cambios requeridos.",
                "Abre el convenio para revisar su estado y continuar el trámite.",
              ]
            : ["Abre un convenio para revisar su justificación y estado.", "Coordina las modificaciones necesarias con Residente o Dependencia."],
      };

    case "seguimiento":
      return {
        title: isDetail ? "Seguimiento del contrato" : "Seguimiento de obra",
        description: "Usa esta sección para consultar el avance; las notas se capturan en Bitácora.",
        steps: isDetail
          ? [
              "Compara la curva S programada con el avance real.",
              "Revisa monto ejecutado, saldo, anticipo y fondo de garantía.",
              "Consulta las notas de avance e incidencia registradas en Bitácora.",
            ]
          : ["Elige un contrato activo.", "Abre su detalle para consultar la curva S, el resumen financiero y las notas."],
      };

    case "cierre":
      if (isDetail) {
        return {
          title: "Continuar un proceso de cierre",
          description: "Las tareas disponibles dependen del tipo de cierre, su etapa y tu rol.",
          steps:
            role === "dependencia"
              ? [
                  "Revisa notificaciones, plazos y documentos del expediente.",
                  "Completa la resolución o el finiquito cuando la etapa lo habilite.",
                  "Verifica que los cambios de estado queden registrados.",
                ]
              : role === "superintendente"
                ? [
                    "Revisa qué documentos o alegatos solicita la etapa actual.",
                    "Vincula la liquidación o captura alegatos cuando la acción esté disponible.",
                    "Da seguimiento a las fechas y a la resolución de Dependencia.",
                  ]
                : [
                    "Consulta el motivo, estado y fechas del proceso.",
                    "Completa el acta de entrega o circunstanciada cuando esté habilitada.",
                    "Da seguimiento a la resolución y al finiquito.",
                  ],
          note: "Si no aparece una acción, puede que el proceso aún no esté en esa etapa o que corresponda a otro rol.",
        };
      }
      return {
        title: "Cierre y rescisión",
        description: "Revisa el tipo de trámite y sus efectos antes de iniciar una acción.",
        steps:
          role === "dependencia"
            ? [
                "Revisa los cierres y suspensiones registrados.",
                "Inicia o resuelve el proceso que corresponda al expediente.",
                "Abre cada cierre para atender su etapa y documentación.",
              ]
            : role === "superintendente"
              ? [
                  "Notifica la terminación por cumplimiento o solicita una terminación anticipada.",
                  "Abre el expediente para vincular la liquidación o atender solicitudes.",
                  "Confirma las fechas y el efecto sobre el contrato antes de enviar.",
                ]
              : [
                  "Revisa las suspensiones registradas para tus contratos.",
                  "Propón una rescisión o solicita terminación anticipada solo cuando corresponda.",
                  "Abre el expediente para dar seguimiento a sus etapas.",
                ],
      };

    case "documentos":
      return {
        title: "Documentos",
        description: "Consulta y administra los archivos de los contratos disponibles para tu rol.",
        steps: [
          "Filtra por contrato, bloque o nombre para localizar un archivo.",
          "Abre un documento desde su enlace; el estado indica si está vigente o fue sustituido.",
          "Dependencia y Residente pueden cargar o sustituir archivos; los demás roles consultan.",
        ],
        note: "Cada contrato requiere un archivo vigente en cada bloque para poder activarse.",
      };

    case "notificaciones":
      return {
        title: "Notificaciones",
        description: "La bandeja reúne avisos de cambios y acciones de tus procesos.",
        steps: [
          "Abre una notificación para ir al trámite relacionado.",
          "Revisa la fecha y el mensaje para identificar qué cambió.",
          "Marca como leída cada notificación o usa la acción para marcarlas todas.",
        ],
      };

    case "auditoria":
      return {
        title: "Auditoría",
        description: "Este registro es de consulta y permite rastrear las operaciones del sistema.",
        steps: [
          "Filtra por módulo, acción, usuario o resultado.",
          "Selecciona un evento para ver su detalle.",
          "Distingue operaciones exitosas de fallidas por su resultado y código HTTP.",
        ],
      };

    default:
      return {
        title: "Guía rápida",
        description: "Selecciona una sección desde el menú lateral para ver consejos específicos.",
        steps: ["Las acciones disponibles se ajustan a tu rol y al estado del proceso."],
      };
  }
}

export function ContextualGuide({
  pathname,
  role,
}: {
  pathname: string;
  role: Role | null;
}) {
  const [open, setOpen] = useState(false);
  const guide = getGuide(pathname, role);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            aria-label="Abrir guía contextual"
            title="¿Qué hago aquí?"
            className="px-2 sm:px-3"
          />
        }
      >
        <CircleHelp className="size-4" />
        <span className="hidden sm:inline">¿Qué hago aquí?</span>
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <div className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary">
            <ListChecks className="size-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-lg">{guide.title}</DialogTitle>
          <DialogDescription>{guide.description}</DialogDescription>
          {role ? (
            <p className="font-mono text-[10px] uppercase text-primary">{ROLE_LABELS[role]}</p>
          ) : null}
        </DialogHeader>

        <ol className="space-y-3">
          {guide.steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3 text-sm leading-5">
              <span
                aria-hidden="true"
                className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary"
              >
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>

        <p className="rounded-xl border bg-muted/50 px-3 py-2 text-xs leading-5 text-muted-foreground">
          {guide.note ?? "Las acciones visibles dependen de tu rol y del estado actual del proceso."}
        </p>
      </DialogContent>
    </Dialog>
  );
}
