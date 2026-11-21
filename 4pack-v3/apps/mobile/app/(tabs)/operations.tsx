import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { phaseLabels } from "@4pack/domain";
import { loadOperations, type MobileOperation } from "../../lib/dashboard";
import { Page, Card, Copy, Action, Tag, s } from "../../features/importer/ui";
import {
  deliveryPresentation,
  phasePresentation,
} from "../../lib/importer-presentation.mjs";
export default function OperationsScreen() {
  const [operations, setOperations] = useState<MobileOperation[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    generation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setError("");
    try {
      const rows = await loadOperations();
      if (current === generation.current) setOperations(rows);
    } catch {
      if (current === generation.current)
        setError("No pudimos cargar las operaciones. Reintentá.");
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        ++generation.current;
      };
    }, [refresh]),
  );
  return (
    <Page
      title="Operaciones"
      kicker="SEGUIMIENTO"
      subtitle="El estado de tu carga y lo que sigue."
      loading={loading}
      error={error}
      onRefresh={refresh}
    >
      {!!error && (
        <Action
          label="Reintentar"
          secondary
          onPress={refresh}
          loadingLabel="Cargando operaciones…"
        />
      )}
      {operations.map((item) => (
        <Card key={item.id}>
          <Tag
            tone={
              phasePresentation(
                item.phase,
                item.phase === "awaiting_delivery_confirmation",
              ).tone
            }
          >
            {phaseLabels[item.phase]}
          </Tag>
          <Copy style={s.section}>{item.title}</Copy>
          <Copy muted>
            {deliveryPresentation(item.route, item.destinationAgreement).route}
          </Copy>
          <Copy muted style={{ fontSize: 11 }}>
            #{item.id.slice(0, 8).toUpperCase()}
          </Copy>
          <Action
            label="Ver seguimiento"
            secondary
            onPress={() => router.push("/operation/" + item.id)}
          />
        </Card>
      ))}
      {!loading && !error && operations.length === 0 && (
        <Card>
          <Copy muted>Todavía no hay operaciones adjudicadas.</Copy>
        </Card>
      )}
    </Page>
  );
}
