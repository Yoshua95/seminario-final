export function statusTone(status?: string) {
  if (
    [
      "approved",
      "awarded",
      "accepted",
      "completed",
      "delivered",
      "released_simulated",
      "resolved",
      "payment_secured",
      "received_at_origin",
      "in_transit",
      "customs",
      "ready_for_delivery",
      "in_progress",
    ].includes(status ?? "")
  )
    return "green";
  if (["rejected", "suspended", "disputed"].includes(status ?? ""))
    return "red";
  if (
    [
      "pending",
      "under_review",
      "held_simulated",
      "payment_pending",
      "waiting_user",
      "awaiting_delivery_confirmation",
    ].includes(status ?? "")
  )
    return "amber";
  if (status === "submitted") return "blue";
  if (["expired", "closed", "withdrawn", "cancelled"].includes(status ?? ""))
    return "grey";
  return "";
}
