// UI-only vocabulary. Never apply this to names, messages, document contents or
// milestone text entered by participants.
export const agentLabel = "Agente de carga";
export function importerRouteLabel(route) {
  return String(route??'').replace(/Retiro en el dep[oó]sito del operador(?= en Argentina(?:$|[ ·,])|$)/gi,'Retiro en el punto del agente de carga');
}
export function systemAgentCopy(text) {
  return String(text ?? "")
    .replace(/\boperador\b/g, "agente de carga")
    .replace(/\bOperador\b/g, "Agente de carga");
}
export function deliveryPresentation(route, agreement) {
  if (!agreement || !["pickup", "home"].includes(agreement.agreed_mode))
    return {
      route: typeof route === "string" ? route : "",
      mode: null,
      address: null,
    };
  const mode =
    agreement.agreed_mode === "pickup"
      ? "Retiro en el punto del agente de carga"
      : "Envío a domicilio";
  const place =
    agreement.agreed_mode === "home"
      ? agreement.delivery_address
      : agreement.pickup_snapshot;
  const address = [
    place?.address,
    place?.city,
    place?.province,
    place?.postal_code,
    "Argentina",
  ]
    .filter(Boolean)
    .join(" · ");
  const origin = typeof route === "string" ? route.split("→")[0].trim() : "";
  const destination = [place?.city, place?.province, "Argentina"]
    .filter(Boolean)
    .join(", ");
  return {
    mode,
    address,
    route: origin
      ? `${origin} → ${mode} · ${destination}`
      : `${mode} · ${destination}`,
  };
}
export function phasePresentation(phase, importerAction = false) {
  if (["failed", "cancelled", "disputed", "incident"].includes(phase))
    return { tone: "red", icon: "alert-circle" };
  if (phase === "completed") return { tone: "green", icon: "checkmark-circle" };
  if (importerAction) return { tone: "yellow", icon: "arrow-forward-circle" };
  return { tone: "blue", icon: "time-outline" };
}
export function lastLocatedMilestone(events) {
  return (
    (Array.isArray(events) ? events : []).find(
      (e) =>
        typeof e?.location === "string" &&
        e.location.trim() &&
        e.location !== "Sin ubicación informada",
    ) ?? null
  );
}
export function receiptDate(operation) {
  if (operation?.phase !== "completed") return null;
  const date =
    operation.deliveryConfirmedAt ??
    operation.events?.find(
      (e) => e.title === "Entrega confirmada por el importador",
    )?.createdAt;
  return date && !Number.isNaN(Date.parse(date)) ? date : null;
}
