import type { DestinationAgreement } from "@4pack/domain";
export const agentLabel: string;
export function importerRouteLabel(route:unknown):string;
export function systemAgentCopy(text: unknown): string;
export function deliveryPresentation(
  route: string | undefined,
  agreement?: DestinationAgreement | null,
): { route: string; mode: string | null; address: string | null };
export function phasePresentation(
  phase: string,
  importerAction?: boolean,
): {
  tone: "red" | "green" | "yellow" | "blue";
  icon:
    | "alert-circle"
    | "checkmark-circle"
    | "arrow-forward-circle"
    | "time-outline";
};
export function lastLocatedMilestone<T extends { location?: string | null }>(
  events: T[] | undefined,
): T | null;
export function receiptDate(operation: {
  phase: string;
  deliveryConfirmedAt?: string | null;
  events?: { title: string; createdAt: string }[];
}): string | null;
