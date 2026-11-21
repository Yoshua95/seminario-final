import type { Snapshot } from "./types";
import { code } from "./types";
import { operationWork } from "./workbench-state";
import { agreedOperationRoute } from "./delivery-presentation";
// Snapshot is already participant-authorized by loadSnapshot on the server.
export function operationListRows(data: Snapshot) {
  return data.operations.map((o) => {
    const cargo = data.cargos.find((c) => c.id === o.cargo_id),
      offer = data.offers.find((f) => f.id === o.accepted_offer_id),
      work = operationWork(data, o.id),
      route = agreedOperationRoute(data, o.id),
      parts = route.split("→");
    return {
      id: o.id,
      code: code(o),
      title: cargo?.title ?? "Operación",
      origin: parts[0]?.trim() ?? cargo?.origin ?? "Sin origen",
      destination:
        parts[1]?.trim() ?? cargo?.destination ?? "Sin destino acordado",
      phase: o.phase,
      stage: work.stage,
      last: work.last
        ? {
            title: work.last.title,
            at: work.last.occurred_at || work.last.created_at,
            location: work.last.location,
          }
        : null,
      next: {
        label: work.action,
        responsible: work.responsible,
        tone: work.tone,
      },
      amount: offer?.total_usd ?? null,
      currency: o.contract_currency ?? offer?.payment_currency ?? "ARS",
      days: offer?.estimated_days ?? null,
      documents: data.documents
        .filter((d) => d.operation_id === o.id)
        .map((d) => ({ type: d.document_type, status: d.validation_status })),
      paymentApproved:
        data.payments?.some(
          (p) => p.operation_id === o.id && p.status === "approved",
        ) ?? false,
    };
  });
}
export type OperationListRow = ReturnType<typeof operationListRows>[number];
