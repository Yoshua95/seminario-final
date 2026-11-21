// LOCAL_B29_ONLY: development fixture. No gateway, Auth or payment calls here.
import { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import type { MobileOperationDetail, MobileCargo } from "../lib/dashboard";
import type { DestinationAgreement } from "@4pack/domain";
import { HomeView, TrackingView } from "../features/importer/views";
import {
  Action,
  Card,
  Copy,
  Field,
  Page,
  Tag,
  colors,
} from "../features/importer/ui";
import { FloatingTabs } from "../features/importer/floating-tabs";
const agreement: DestinationAgreement = {
  agreed_mode: "pickup",
  import_fee: 110000,
  delivery_fee: 0,
  total: 110000,
  currency: "ARS",
  acceptance_required: false,
  condition: "Fixture local de retiro. No es un contrato.",
  pickup_snapshot: {
    id: "local-point",
    alias: "Punto de retiro ficticio",
    recipient: "Recepción local",
    phone: "000000000",
    province: "CABA",
    city: "Buenos Aires",
    district: "",
    postal_code: "1000",
    address: "Av. Ficticia José 100",
    instructions: "No enviar mercadería real.",
    active: true,
    is_default: true,
    delivery_provinces: [],
  },
  delivery_address: null,
};
const stops = [
  { location: "Shenzhen, China", title: "Recepción registrada en origen" },
  {
    location: "Shanghai, China",
    title: "Salida registrada del punto de origen",
  },
  {
    location: "Buenos Aires, Argentina",
    title: "Arribo registrado en Argentina",
  },
];
const cargo: MobileCargo = {
  id: "local-cargo",
  title: "Textiles · fixture local",
  route: "Shenzhen, China → Retiro en el deposito del operador en Argentina",
  weightKg: 20,
  volumeM3: 1,
  offerCount: 2,
  hazmatReviewRequired: false,
};
export default function ImporterPolishPreview() {
  const [tab, setTab] = useState(0),
    [screen, setScreen] = useState("tabs"),
    [scenario, setScenario] = useState("offers"),
    [picker, setPicker] = useState(false),
    [stage, setStage] = useState(0),
    [message, setMessage] = useState(""),
    [comment, setComment] = useState(""),
    [score, setScore] = useState(5),
    [rating, setRating] = useState<{ id: string } | null>(null),
    [calls, setCalls] = useState(0),
    [fail, setFail] = useState(true),
    [entry, setEntry] = useState("Consulta conservada"),
    [done, setDone] = useState(false);
  const o: MobileOperationDetail = {
    id: "LOCAL_B29_ONLY",
    title: "Retiro · datos ficticios",
    route: "Shenzhen, China → Buenos Aires, Argentina",
    phase: "in_progress",
    currency: "ARS",
    status: "in_transit",
    role: "importer",
    mode: "air",
    totalUsd: 110000,
    guaranteeAmountUsd: 110000,
    commissionUsd: 2750,
    guaranteeStatus: "held_simulated",
    paymentMode: "legacy_simulated",
    workflowVersion: "mvp_delivery_v1",
    requiredDocuments: [],
    documents: [],
    openClaims: 0,
    destinationAgreement: scenario === "missing" ? undefined : agreement,
    events: [
      {
        id: "null-location",
        title: "Actualización sin ubicación",
        description: "Regresión de ubicación nula.",
        location: null as unknown as string,
        status: "in_transit",
        createdAt: "2026-11-21T13:00:00Z",
        attachmentId: null,
      },
      ...stops
        .slice(0, stage + 1)
        .reverse()
        .map((e, i) => ({
          ...e,
          id: "local-event-" + i,
          description: "Hito ficticio confirmado solo en esta vista local.",
          status: "in_transit" as const,
          createdAt: "2026-11-21T12:00:00Z",
          attachmentId: null,
        })),
    ],
    messages: [],
  };
  if (scenario === "missing") {
    o.route = "Origen no informado → Destino no informado";
    o.events = o.events.slice(0, 1);
  }
  const navigate = (i: number) => {
    setTab(i);
    setScreen("tabs");
  };
  const choose = (value: string) => {
    if(value === "lab") {setCalls(0);setFail(true);setDone(false);setEntry("Consulta conservada");}
    setScenario(value);
    setPicker(false);
    setScreen(value === "follow" ? "follow" : value === "lab" ? "lab" : "tabs");
    setTab(0);
    setStage(0);
  };
  const localAsync = async () => {
    setCalls((n) => n + 1);
    setDone(false);
    await new Promise((r) => setTimeout(r, 5000));
    if (fail)
      throw Error("Error local de demostración. Tu consulta se conservó.");
    setDone(true);
  };
  return (
    <View
      testID="FOURPACK_VISUAL_FIXTURE_BLOCK29_ONLY"
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Escenarios visuales"
        onPress={() => setPicker(true)}
        style={{
          paddingTop: 30,
          paddingHorizontal: 12,
          paddingBottom: 8,
          backgroundColor: "#F0A65A14",
        }}
      >
        <Copy
          style={{ fontSize: 10, color: colors.yellow, textAlign: "center" }}
        >
          VISTA LOCAL FICTICIA · SIN BACKEND · Escenarios
        </Copy>
      </Pressable>
      {scenario === "pickup" && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Siguiente hito ficticio"
          onPress={() => setStage((v) => (v + 1) % 3)}
          style={{ padding: 9 }}
        >
          <Copy style={{ textAlign: "center" }}>
            Siguiente hito ficticio · {stage + 1}/3
          </Copy>
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        {screen === "follow" ? (
          <TrackingView
            operation={o}
            rating={rating}
            score={score}
            comment={comment}
            onScore={setScore}
            onComment={setComment}
            busy={false}
            error=""
            onGuarantee={() => {}}
            onComplete={() => {}}
            onRate={() => setRating({ id: "local-rating" })}
            onEvidence={() => {}}
            message={message}
            onMessage={setMessage}
            onSend={() => Promise.resolve()}
            onRefresh={() => new Promise((r) => setTimeout(r, 3500))}
            onBack={() => setScreen("tabs")}
            onHome={() => navigate(0)}
          />
        ) : screen === "lab" ? (
          <Page
            title="Interacciones"
            subtitle="Pruebas locales, sin solicitudes al backend."
            back={() => navigate(0)}
          >
            <Card>
              <Field
                label="Consulta de prueba"
                value={entry}
                onChange={setEntry}
              />
              <Action
                label="Cargar ofertas de prueba"
                loadingLabel="Cargando ofertas…"
                onPress={localAsync}
                retrySafe
              />
              <Copy>Solicitudes procesadas: {calls}</Copy>
              {done && <Tag tone="green">Consulta local completada</Tag>}
              <Action
                label={
                  fail
                    ? "Habilitar reintento exitoso"
                    : "Volver a simular error"
                }
                secondary
                onPress={() => setFail((v) => !v)}
              />
            </Card>
          </Page>
        ) : tab === 0 ? (
          <HomeView
            operation={["pickup", "missing"].includes(scenario) ? o : null}
            cargo={scenario === "offers" ? cargo : null}
            lastMilestone={
              scenario === "missing"
                ? { title: "Oferta adjudicada", location: null }
                : stops[stage]
            }
            onNew={() => setScreen("lab")}
            onOffers={() => setScreen("lab")}
            onTrack={() => setScreen("follow")}
          />
        ) : tab === 1 ? (
          <Page title="Cargas abiertas" subtitle="Datos ficticios">
            <Card>
              <Copy>Textiles · fixture local</Copy>
              <Copy muted>China → Argentina</Copy>
              <Action label="Ver ofertas" onPress={() => setScreen("lab")} />
            </Card>
          </Page>
        ) : tab === 2 ? (
          <Page title="Operaciones" subtitle="Datos ficticios">
            <Card>
              <Copy>Retiro en el punto del agente de carga</Copy>
              <Action
                label="Ver seguimiento"
                onPress={() => setScreen("follow")}
              />
            </Card>
          </Page>
        ) : (
          <Page title="Importador ficticio" kicker="PERFIL">
            <Card>
              <Copy>Sin cuenta Auth ni datos de usuario reales.</Copy>
              <Copy>
                Agente de carga (forwarder): rol disponible en la web.
              </Copy>
            </Card>
          </Page>
        )}
      </View>
      {screen === "tabs" && <FloatingTabs index={tab} onSelect={navigate} />}
      <Modal
        visible={picker}
        transparent
        animationType="none"
        onRequestClose={() => setPicker(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#000A",
            justifyContent: "center",
            padding: 22,
          }}
        >
          <Card>
            <Copy style={{ fontSize: 20, fontWeight: "700" }}>
              Escenarios locales
            </Copy>
            {[
              ["offers", "Inicio con ofertas"],
              ["pickup", "Inicio con retiro"],
              ["empty", "Inicio sin cargas"],
              ["missing", "Datos faltantes"],
              ["follow", "Seguimiento de retiro"],
              ["lab", "Carga y error recuperable"],
            ].map(([value, label]) => (
              <Action
                key={value}
                label={label}
                onPress={() => choose(value)}
                secondary
              />
            ))}
            <Action
              label="Cerrar escenarios"
              onPress={() => setPicker(false)}
              secondary
            />
          </Card>
        </View>
      </Modal>
    </View>
  );
}
