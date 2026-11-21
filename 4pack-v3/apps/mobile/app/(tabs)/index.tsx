import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  loadOperations,
  loadOpenCargos,
  loadLastMilestone,
  type MobileOperation,
  type MobileCargo,
} from "../../lib/dashboard";
import { HomeView } from "../../features/importer/views";
export default function HomeScreen() {
  const [operation, setOperation] = useState<MobileOperation | null>(null),
    [cargo, setCargo] = useState<MobileCargo | null>(null),
    [last, setLast] = useState<{
      title: string;
      location: string | null;
    } | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    setError("");
    try {
      const [ops, cargos] = await Promise.all([
        loadOperations(),
        loadOpenCargos(),
      ]);
      const active =
          ops.find(
            (o) => !["completed", "cancelled", "failed"].includes(o.phase),
          ) ?? null,
        open = cargos.find((c) => (c.offerCount ?? 0) > 0) ?? cargos[0] ?? null;
      const event = active ? await loadLastMilestone(active.id) : null;
      if (current !== request.current) return;
      setOperation(active);
      setCargo(open);
      setLast(event);
    } catch {
      if (current === request.current)
        setError(
          "No pudimos actualizar tu recorrido. Reintentá sin perder tu carga.",
        );
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        ++request.current;
      };
    }, [refresh]),
  );
  return (
    <HomeView
      operation={operation}
      cargo={cargo}
      lastMilestone={last}
      loading={loading}
      error={error}
      onRetry={refresh}
      onNew={() => router.push("/cargo/new")}
      onOffers={() => {
        if (cargo) router.push("/cargo/" + cargo.id);
      }}
      onTrack={() => {
        if (operation) router.push("/operation/" + operation.id);
      }}
    />
  );
}
