import type { Snapshot } from "./types";

// A provider reversal can also cause in_review. Only an actual open claim
// justifies the claim-specific label; no monetary or release rule changes.
export function reviewedClaimOperations(data: Snapshot) {
  return new Set(
    (data.protection ?? [])
      .filter(
        (p) =>
          p.state === "in_review" &&
          data.tickets.some(
            (t) =>
              t.operation_id === p.operation_id &&
              !["resolved", "closed"].includes(t.status),
          ),
      )
      .map((p) => p.operation_id),
  );
}
