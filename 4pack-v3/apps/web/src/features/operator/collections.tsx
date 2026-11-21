import Link from "next/link";
import type { Snapshot } from "./types";
import { money, code, date } from "./types";
import { Badge, PageHeader, Empty } from "./ui";
import { isProviderTest } from "./journey";
import { netCollections } from "./workbench-state";
import {agreedOperationRoute} from "./delivery-presentation";
import { reviewedClaimOperations } from "./collection-review";

export function Collections({ data, demo }: { data: Snapshot; demo: boolean }) {
  const base = demo ? "/demo/operador" : "/operador";
  const ars = data.operations.filter(
    (o) =>
      o.contract_currency === "ARS" ||
      data.offers.find((f) => f.id === o.accepted_offer_id)
        ?.payment_currency === "ARS",
  );
  const amounts = netCollections(data);
  const claimsInReview = reviewedClaimOperations(data);
  const approved = (data.payments ?? []).filter(
    (p) => p.currency === "ARS" && p.status === "approved",
  );
  return (
    <>
      <PageHeader
        title="Cobros"
        description="Qué se confirmó, qué sigue pendiente y qué importe te corresponde por operación."
      />
      <div className="op-summary-grid op-net-balances">
        <section className="op-panel balance-available">
          <span>Disponible por operaciones completadas</span>
          <strong className="mono">{money(amounts.available, "ARS")}</strong>
          <small className="op-balance-source">Saldo de prueba</small>
          <p>
            Liberaciones netas registradas en el libro, descontando los débitos
            registrados. No es saldo bancario.
          </p>
        </section>
        <section className="op-panel balance-pending">
          <span>Pendiente de liberación</span>
          <strong className="mono">{money(amounts.pending, "ARS")}</strong>
          <small className="op-balance-source">Saldo de prueba</small>
          <p>
            {amounts.pendingCount} operaciones: completar el servicio y
            confirmar la entrega. Los reclamos abiertos mantienen la liberación
            en revisión.
          </p>
        </section>
        <section className={`op-panel ${claimsInReview.size>0?"balance-review":"balance-neutral"}`}>
          <span>{claimsInReview.size>0?(claimsInReview.size===amounts.reviewCount?"En revisión por reclamo":"En revisión · incluye reclamos"):amounts.reviewCount>0?"En revisión administrativa":"Sin cobros en revisión"}</span>
          <strong className="mono">{money(amounts.inReview, "ARS")}</strong>
          <small className="op-balance-source">Saldo de prueba</small>
          <p>
            {claimsInReview.size} operaciones con reclamo abierto; {amounts.reviewCount} en revisión en total. Administración debe revisar la condición registrada.
          </p>
        </section>
      </div>
      <details className="op-panel op-section-gap">
        <summary>
          Pagos de prueba aprobados · detalle del cobro al comprador
        </summary>
        <strong className="mono">
          {data.paymentsUnavailable
            ? "No disponible"
            : money(
                approved.reduce((n, p) => n + Number(p.amount), 0),
                "ARS",
              )}
        </strong>
        <p>
          Verificados por backend. Es el total cobrado al comprador, no el neto
          disponible para el agente de carga.
        </p>
      </details>
      <p className="op-small">
        No hay saldo bancario disponible certificado por 4PACK.{" "}
        <Link href={`${base}/historial`}>
          Consultar históricos en USD en Historial →
        </Link>
      </p>
      <div className="op-table-wrap">
        <table className="op-table op-collections-table">
          <thead>
            <tr>
              <th>Operación / ruta</th>
              <th>Monto acordado</th>
              <th>Comisión</th>
              <th>Neto</th>
              <th>Estado y condición de liberación</th>
            </tr>
          </thead>
          <tbody>
            {ars.map((o) => {
              const offer = data.offers.find((f) => f.id === o.accepted_offer_id),
                g = data.guarantees.find((g) => g.operation_id === o.id),
                payments = (data.payments ?? []).filter(
                  (p) => p.operation_id === o.id,
                ),
                test = isProviderTest(o),
                amount = g
                  ? Number(g.amount_usd)
                  : Number(offer?.total_usd ?? 0),
                commission = g ? Number(g.commission_usd) : null;
              return (
                <tr key={o.id} data-operation-id={o.id} className={claimsInReview.has(o.id)?"op-claim-review-row":undefined}>
                  <td>
                    <Link href={`${base}/operaciones/${o.id}`}>#{code(o)}</Link>
                    <small>
                      {agreedOperationRoute(data,o.id)}
                    </small>
                  </td>
                  <td className="op-number">
                    {money(amount, "ARS")}
                    {test && <small>Operación: {o.id}</small>}
                  </td>
                  <td className="op-number">
                    {commission === null
                      ? "Por verificar"
                      : money(commission, "ARS")}
                  </td>
                  <td className="op-number">
                    {commission === null
                      ? "Por verificar"
                      : money(amount - commission, "ARS")}
                  </td>
                  <td>
                    {test ? (
                      <>
                        <strong>Pago de prueba</strong>
                        <p>
                          {data.paymentsUnavailable
                            ? "No pudimos consultar la verificación"
                            : payments.some((p) => p.status === "approved")
                              ? "Pago de prueba aprobado"
                              : payments.length
                                ? payments.map((p) => p.status).join(" · ")
                                : "Sin pago verificado"}
                        </p>
                        <p>
                          {(
                            {
                              pending_payment: "Esperando pago del importador",
                              pending_delivery:
                                "Pendiente de liberación: falta entrega confirmada",
                              in_review:
                                claimsInReview.has(o.id)?"En revisión por reclamo":"En revisión administrativa",
                              released_test: "Liberado en prueba",
                              refunded_test: "Reintegro registrado en prueba",
                            } as Record<string, string>
                          )[
                            data.protection?.find(
                              (p) => p.operation_id === o.id,
                            )?.state ?? ""
                          ] ?? "Consultar condición de entrega"}
                        </p>
                        {payments.map((p) => (
                          <small key={p.provider_payment_id}>
                            Pago {p.provider_payment_id}
                          </small>
                        ))}
                        <small>
                          La liberación del MVP se registra en prueba tras
                          confirmar la entrega y resolver los reclamos. No
                          acredita un desembolso bancario.
                        </small>
                      </>
                    ) : (
                      <>
                        <Badge status={g?.status ?? "pending"} />
                        <small>
                          Saldo simulado. Se libera en el libro al confirmar la
                          entrega y cerrar la operación; una controversia lo
                          mantiene pendiente.
                        </small>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!ars.length && <Empty title="Sin cobros en ARS registrados" />}
      </div>
      <details className="op-panel op-section-gap">
        <summary>Movimientos simulados en ARS</summary>
        {data.movements
          .filter((m) => m.currency === "ARS")
          .map((m) => (
            <div className="op-fact" key={m.id}>
              <span>
                {date(m.created_at)} · {m.description}
              </span>
              <strong className="mono">{money(m.amount, "ARS")}</strong>
            </div>
          ))}
      </details>
    </>
  );
}
