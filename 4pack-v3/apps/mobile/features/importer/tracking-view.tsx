import { useState } from "react";
import { View, Pressable } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { deriveOperationTask, phaseLabels } from "@4pack/domain";
import type { MobileOperationDetail } from "../../lib/dashboard";
import {
  deliveryPresentation,
  lastLocatedMilestone,
  phasePresentation,
  receiptDate,
  systemAgentCopy,
} from "../../lib/importer-presentation.mjs";
import {
  Page,
  Card,
  Copy,
  Action,
  Field,
  Tag,
  LinkAction,
  colors,
  s,
} from "./ui";
import { JourneyMap } from "./journey-map";
import { ArgentinaDeliveryCard } from "./argentina-delivery";
import { ChinaOperationCard } from "./china-operation";
type TaskAction = () => void | Promise<unknown>;
export type TrackingProps = {
  operation: MobileOperationDetail | null;
  rating: { id: string } | null;
  score: number;
  comment: string;
  onScore: (n: number) => void;
  onComment: (s: string) => void;
  busy: boolean;
  refreshing?: boolean;
  error: string;
  onGuarantee: TaskAction;
  onPaymentSync?: TaskAction;
  onComplete: TaskAction;
  onRate: TaskAction;
  onEvidence: (id: string) => void | Promise<unknown>;
  message: string;
  onMessage: (s: string) => void;
  onSend: TaskAction;
  onRefresh: TaskAction;
  onBack: () => void;
  onHome?: () => void;
  onDocument?: (type: string) => void | Promise<unknown>;
  onClaim?: (subject: string, body: string) => void | Promise<unknown>;
};
const date = (value: string) =>
  new Date(value).toLocaleString("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export function TrackingView(p: TrackingProps) {
  const [feedback, setFeedback] = useState<string | null>(null),
    [showAll, setShowAll] = useState(false),
    [showMap, setShowMap] = useState(false),
    [showChina, setShowChina] = useState(false),
    [showMessages, setShowMessages] = useState(false),
    [evaluating, setEvaluating] = useState(false),
    [claimBody, setClaimBody] = useState("");
  const o = p.operation;
  const action = (key: string, fn?: TaskAction) => () => {
    setFeedback(key);
    return fn?.();
  };
  const err = (key: string) => (feedback === key ? p.error : undefined);
  if (!o)
    return (
      <Page
        title="Seguimiento"
        kicker="MI OPERACIÓN"
        error={p.error}
        back={p.onBack}
      >
        <Card>
          <Copy muted>Cargando seguimiento…</Copy>
          {p.error && (
            <Action
              label="Reintentar"
              onPress={p.onRefresh}
              loadingLabel="Cargando seguimiento…"
              retrySafe
            />
          )}
        </Card>
      </Page>
    );
  const task =
    o.workflowVersion === "mvp_delivery_v1"
      ? deriveOperationTask({
          chinaOrigin: o.chinaCoordination
            ? {
                state: o.chinaCoordination.state,
                handoff: o.chinaCoordination.origin_plan.handoff,
                revisionPending: o.chinaRevisions?.some(
                  (r) => r.status === "proposed",
                ),
                economicAdjustment:
                  Number(
                    o.chinaRevisions?.find((r) => r.status === "accepted")
                      ?.amount_ars ?? o.totalUsd,
                  ) !== o.totalUsd,
              }
            : undefined,
          role: "importer",
          phase: o.phase,
          paymentMode: o.paymentMode,
          paymentApproved: o.paymentStatus === "approved",
          openClaims: o.openClaims,
          deliveryProof: o.deliveryProof,
          deliveryConfirmed: o.deliveryConfirmed,
          requiredDocuments: o.requiredDocuments,
          documents: o.documents,
          protectionState: o.protection?.state,
        })
      : null;
  const closed = ["completed", "cancelled", "failed"].includes(o.phase),
    needsAction = task?.responsible === "importer" && !closed;
  const status = phasePresentation(o.phase, needsAction),
    delivery = deliveryPresentation(o.route, o.destinationAgreement),
    received = receiptDate(o);
  const next =
    o.phase === "completed"
      ? p.rating
        ? "Tu operación está cerrada y evaluada."
        : "La entrega está confirmada. Podés evaluar al agente de carga."
      : systemAgentCopy(
          task?.label ??
            (o.guaranteeStatus === "pending"
              ? "Confirmá la garantía para iniciar el servicio."
              : o.phase === "awaiting_delivery_confirmation"
                ? "Confirmá que recibiste la carga."
                : "El agente de carga registra el avance."),
        );
  const last = lastLocatedMilestone(o.events),
    events = showAll ? o.events : o.events.slice(0, 3);
  let primary;
  if (task?.action === "upload_document")
    primary = (
      <Action
        label={systemAgentCopy(task.label)}
        onPress={action("document", () =>
          p.onDocument?.(task.documentType ?? "Packing list"),
        )}
        disabled={p.busy}
        loading={p.busy && feedback === "document"}
        loadingLabel="Subiendo documento…"
        error={err("document")}
      />
    );
  else if (
    task?.action === "china_dispatch" ||
    task?.action === "china_revision"
  )
    primary = (
      <Action
        label={
          task.action === "china_dispatch"
            ? "Preparar envío a China"
            : "Revisar ajuste de recepción"
        }
        onPress={() => setShowChina((v) => !v)}
        icon="cube-outline"
      />
    );
  else if (o.guaranteeStatus === "pending" && o.role === "importer")
    primary = (
      <Action
        label={
          o.paymentMode === "mercado_pago_test"
            ? "Continuar pago de prueba"
            : "Confirmar garantía simulada"
        }
        onPress={action("guarantee", p.onGuarantee)}
        disabled={p.busy}
        loading={p.busy && feedback === "guarantee"}
        loadingLabel="Preparando pago…"
        error={err("guarantee")}
      />
    );
  else if (
    (task?.action === "confirm_delivery" ||
      (!task && o.phase === "awaiting_delivery_confirmation")) &&
    o.role === "importer"
  )
    primary = (
      <Action
        label="Confirmar entrega"
        onPress={action("complete", p.onComplete)}
        disabled={p.busy || o.guaranteeStatus !== "held_simulated"}
        loading={p.busy && feedback === "complete"}
        loadingLabel="Confirmando entrega…"
        error={err("complete")}
      />
    );
  else if (o.phase === "completed" && !p.rating)
    primary = (
      <Action
        label="Evaluar al agente de carga"
        onPress={() => setEvaluating((v) => !v)}
        icon="star-outline"
      />
    );
  else if (o.phase === "completed")
    primary = (
      <Action
        label="Volver a Inicio"
        onPress={p.onHome ?? p.onBack}
        secondary
        icon="arrow-back"
      />
    );
  else if (!closed)
    primary = (
      <Action
        label="Actualizar seguimiento"
        onPress={action("refresh", p.onRefresh)}
        disabled={p.busy || p.refreshing}
        loading={p.refreshing}
        loadingLabel="Actualizando seguimiento…"
        error={err("refresh")}
        retrySafe
      />
    );
  const china = o.chinaCoordination ? (
    <ChinaOperationCard
      coord={o.chinaCoordination}
      revisions={o.chinaRevisions ?? []}
      refresh={p.onRefresh}
    />
  ) : null;
  return (
    <Page
      title="Seguimiento"
      kicker="MI OPERACIÓN"
      subtitle={o.title}
      back={p.onBack}
      error={feedback ? undefined : p.error}
      refreshing={p.refreshing}
      onRefresh={() => {
        if (!p.refreshing && !p.busy) return p.onRefresh();
      }}
    >
      <Card>
        <View
          style={[
            s.row,
            { justifyContent: "space-between", flexWrap: "wrap", gap: 10 },
          ]}
        >
          <Tag tone={status.tone}>{phaseLabels[o.phase]}</Tag>
          <Copy muted style={{ fontSize: 11 }}>
            #{o.id.slice(0, 8).toUpperCase()}
          </Copy>
        </View>
        <Copy style={[s.section, { fontSize: 25 }]}>
          {o.phase === "completed"
            ? "Entrega recibida"
            : needsAction
              ? "Tu próximo paso"
              : "Tu carga está en marcha"}
        </Copy>
        <Copy>{next}</Copy>
        {received && (
          <Copy style={{ color: colors.green }}>
            Recepción confirmada · {date(received)}
          </Copy>
        )}
        <Copy muted>{delivery.route}</Copy>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <Copy muted>Total acordado</Copy>
          <Copy style={{ fontSize: 22, fontWeight: "700" }}>
            {o.currency} {o.totalUsd.toLocaleString("es-AR")}
          </Copy>
        </View>
        {primary}
      </Card>
      {evaluating && !p.rating && o.phase === "completed" && (
        <Card>
          <Copy style={s.section}>Evaluar al agente de carga</Copy>
          <View style={s.row}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={`${n} estrellas`}
                accessibilityState={{ selected: p.score === n }}
                onPress={() => p.onScore(n)}
                style={{ padding: 10 }}
              >
                <Ionicons
                  name={n <= p.score ? "star" : "star-outline"}
                  size={26}
                  color={colors.text}
                />
              </Pressable>
            ))}
          </View>
          <Field
            label="Comentario (opcional, hasta 500 caracteres)"
            value={p.comment}
            onChange={(v) => p.onComment(v.slice(0, 500))}
            multiline
          />
          <Action
            label="Enviar evaluación"
            onPress={action("rate", p.onRate)}
            disabled={p.busy}
            loadingLabel="Enviando evaluación…"
            error={err("rate")}
          />
        </Card>
      )}
      {showChina && china}
      <Card>
        <Copy style={s.section}>Línea de tiempo</Copy>
        {events.length === 0 && (
          <Copy muted>El agente de carga todavía no registró hitos.</Copy>
        )}
        {events.map((e, i) => (
          <View
            key={e.id}
            style={{
              paddingLeft: 19,
              paddingBottom: 17,
              borderLeftWidth: 2,
              borderColor: i === 0 ? colors.green : colors.line,
              gap: 6,
            }}
          >
            <View
              style={{
                position: "absolute",
                left: -5,
                top: 3,
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: i === 0 ? colors.green : colors.muted,
              }}
            />
            <Copy style={{ fontWeight: "700" }}>{e.title}</Copy>
            <Copy muted>{e.description}</Copy>
            <Copy muted style={{ fontSize: 11 }}>
              {e.location || "Sin ubicación informada"} · {date(e.createdAt)}
            </Copy>
            {e.attachmentId && (
              <LinkAction
                label="Abrir evidencia"
                onPress={() => p.onEvidence(e.attachmentId!)}
              />
            )}
          </View>
        ))}
        {o.events.length > 3 && (
          <LinkAction
            label={
              showAll
                ? "Mostrar menos hitos"
                : `Ver los ${o.events.length} hitos`
            }
            onPress={() => setShowAll((v) => !v)}
          />
        )}
        <LinkAction
          label={showMap ? "Ocultar mapa" : "Ver ubicación estimada"}
          onPress={() => setShowMap((v) => !v)}
        />
        {showMap && <JourneyMap route={delivery.route} lastMilestone={last} />}
      </Card>
      {o.destinationAgreement && (
        <ArgentinaDeliveryCard
          agreement={o.destinationAgreement}
          operationId={o.id}
        />
      )}
      {china && !showChina && (
        <Card>
          <Copy style={s.section}>Origen · China</Copy>
          <Copy muted>
            {o.chinaCoordination?.state === "received_in_china"
              ? "Recepción en China registrada. No sustituye la entrega en Argentina."
              : "Coordinación con tu agente de carga."}
          </Copy>
          <LinkAction
            label="Ver coordinación en China"
            onPress={() => setShowChina(true)}
          />
        </Card>
      )}
      <Card>
        <Copy style={s.section}>Documentos y evidencia</Copy>
        {(o.documents ?? []).map((d) => (
          <View
            key={d.id}
            style={{
              gap: 8,
              paddingVertical: 9,
              borderBottomWidth: 1,
              borderColor: colors.line,
            }}
          >
            <Copy>{d.type}</Copy>
            <Tag
              tone={
                d.status === "rejected"
                  ? "red"
                  : d.status === "approved"
                    ? "green"
                    : "blue"
              }
            >
              {d.status === "rejected"
                ? "Rechazado"
                : d.status === "approved"
                  ? "Verificado"
                  : "Pendiente de revisión"}
            </Tag>
            <LinkAction
              label="Abrir documento"
              onPress={() => p.onEvidence(d.id)}
            />
          </View>
        ))}
        {(o.documents ?? []).length === 0 && (
          <Copy muted>No hay documentos vinculados.</Copy>
        )}
        {o.events
          .filter((e) => e.attachmentId)
          .map((e) => (
            <LinkAction
              key={e.id}
              label={e.title + " · Ver adjunto"}
              onPress={() => p.onEvidence(e.attachmentId!)}
            />
          ))}
      </Card>
      <Card>
        <Copy style={s.section}>
          {o.paymentMode === "mercado_pago_test"
            ? "Pago de prueba"
            : "Garantía simulada"}
        </Copy>
        {o.paymentMode === "mercado_pago_test" ? (
          <>
            <Tag
              tone={
                o.paymentStatus === "approved"
                  ? "green"
                  : o.paymentStatus === "rejected"
                    ? "red"
                    : "yellow"
              }
            >
              {o.paymentStatus === "approved"
                ? "Pago de prueba aprobado"
                : o.paymentStatus === "rejected"
                  ? "Pago de prueba rechazado"
                  : "Pago de prueba · " + (o.paymentStatus ?? "Pendiente")}
            </Tag>
            <Copy muted>Operación {o.id}</Copy>
            <Action
              secondary
              label="Verificar pago con Mercado Pago"
              onPress={action("payment", p.onPaymentSync ?? p.onRefresh)}
              disabled={p.busy}
              loadingLabel="Verificando pago…"
              error={err("payment")}
              retrySafe
            />
            <Copy muted>
              El retorno del checkout no confirma el pago. La liberación se
              registra en el libro de prueba; no acredita un retiro bancario.
            </Copy>
          </>
        ) : (
          <Copy muted>
            {o.currency} {o.guaranteeAmountUsd.toLocaleString("es-AR")} ·{" "}
            {o.guaranteeStatus === "released_simulated"
              ? "Liberada en simulación"
              : o.guaranteeStatus === "held_simulated"
                ? "Confirmada en simulación"
                : "Pendiente de confirmación"}
            . Sin fondos reales.
          </Copy>
        )}
        {o.protection && (
          <>
            <Tag
              tone={
                o.protection.state === "released_test"
                  ? "green"
                  : o.protection.state === "in_review"
                    ? "red"
                    : "blue"
              }
            >
              {(
                {
                  pending_payment: "Esperando pago",
                  pending_delivery: "Pendiente de entrega confirmada",
                  in_review: "En revisión",
                  released_test: "Liberado en prueba",
                  refunded_test: "Reintegro de prueba registrado",
                } as Record<string, string>
              )[o.protection.state] ?? "Por verificar"}
            </Tag>
            <Copy muted>
              Pago {o.protection.provider_payment_id ?? "pendiente"} ·{" "}
              {o.protection.currency}{" "}
              {Number(o.protection.amount).toLocaleString("es-AR")}
            </Copy>
          </>
        )}
        <Copy muted>
          Comisión: {o.currency} {o.commissionUsd.toLocaleString("es-AR")}
        </Copy>
      </Card>
      <Card>
        <LinkAction
          label={
            showMessages ? "Cerrar mensajes" : "Mensajes de esta operación"
          }
          onPress={() => setShowMessages((v) => !v)}
        />
        {showMessages && (
          <>
            {o.messages.map((m) => (
              <View key={m.id} style={{ gap: 5, paddingVertical: 10 }}>
                <Copy style={{ fontWeight: "700" }}>{m.senderName}</Copy>
                <Copy>{m.body}</Copy>
              </View>
            ))}
            <Field
              label="Mensaje de la operación"
              value={p.message}
              onChange={(v) => p.onMessage(v.slice(0, 2000))}
              multiline
            />
            <Action
              label="Enviar mensaje"
              secondary
              disabled={p.busy || !p.message.trim()}
              onPress={action("message", p.onSend)}
              loadingLabel="Enviando mensaje…"
              error={err("message")}
            />
          </>
        )}
      </Card>
      {o.workflowVersion === "mvp_delivery_v1" && !closed && (
        <Card>
          <Copy style={s.section}>Reclamo de esta operación</Copy>
          <Copy muted>
            {o.openClaims
              ? "Administración está revisando el reclamo. La liberación de prueba continúa en revisión."
              : "Si hay diferencias con el servicio, podés registrar un reclamo."}
          </Copy>
          {!o.openClaims && (
            <>
              <Field
                label="Motivo y detalle"
                value={claimBody}
                onChange={setClaimBody}
                multiline
              />
              <Action
                secondary
                label="Presentar reclamo"
                disabled={p.busy}
                onPress={action("claim", () =>
                  p.onClaim?.("Reclamo de entrega", claimBody),
                )}
                loadingLabel="Enviando reclamo…"
                error={err("claim")}
              />
            </>
          )}
        </Card>
      )}
    </Page>
  );
}
