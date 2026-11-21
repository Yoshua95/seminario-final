import { useState } from "react";
import { View, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { phaseLabels, type TransportMode } from "@4pack/domain";
import type {
  MobileOperation,
  MobileCargoDetail,
  MobileCargo,
} from "../../lib/dashboard";
import {
  compareImporterOffers,
  type ImporterOffer,
} from "../../lib/importer-flow";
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
import {AddressCopy} from "./address-copy";
import {OfferDeliveryRequestCard} from "./offer-delivery-request";
import { homeAction, categories,preAwardRoute } from "../../lib/journey";
import {deliveryPresentation,phasePresentation,importerRouteLabel}from'../../lib/importer-presentation.mjs';
import {PublishCargoButton}from'./publish-cargo-button';
export function HomeView({
  operation,
  loading,
  error,
  onNew,
  onTrack,
  cargo = null,
  onOffers,
  lastMilestone,
  onRetry,
}: {
  operation: MobileOperation | null;
  loading?: boolean;
  error?: string;
  onNew: () => void;
  onTrack: () => void;
  cargo?: MobileCargo | null;
  onOffers?: () => void;
  lastMilestone?: { title: string; location: string | null } | null;
  onRetry?:()=>void|Promise<unknown>;
}) {
  const action = homeAction(operation, cargo);
  const current = action.kind === "offers" ? cargo : operation;
  const route=action.kind==='offers'?preAwardRoute(current?.route):deliveryPresentation(operation?.route,operation?.destinationAgreement).route;
  return (
    <Page
      title="Tu carga, en movimiento."
      subtitle="Una vista clara de lo que sigue."
      error={error}
    >
      <PublishCargoButton onPress={onNew}/>
      <JourneyMap route={route||"China → Argentina"} lastMilestone={action.kind==='tracking'?lastMilestone:null}/>
      <Card>
        <Copy muted style={{ fontSize: 10, letterSpacing: 1.4 }}>
          TU PRÓXIMO PASO
        </Copy>
        {current ? (
          <>
            <Copy style={s.section}>{current.title}</Copy>
            <Copy muted>{route}</Copy>
          </>
        ) : (
          <>
            <Copy style={s.section}>Todo listo para empezar</Copy>
            <Copy muted>
              Publicá qué querés importar. Vas a poder comparar propuestas antes
              de elegir.
            </Copy>
          </>
        )}
        {action.kind === "tracking" && operation && (
            <Tag tone={phasePresentation(operation.phase,operation.phase === "awaiting_delivery_confirmation").tone}>{phaseLabels[operation.phase]}</Tag>
        )}
        {action.kind === "offers" && cargo && (
            <Tag tone="yellow">
            {cargo.offerCount ?? 0} {(cargo.offerCount ?? 0) === 1 ? "propuesta" : "propuestas"} ·{" "}
            {cargo.volumeM3 === null
              ? "Volumen por confirmar"
              : "Listo para comparar"}
          </Tag>
        )}
        {action.kind!=="publish"&&<Action
          label={action.label}
          icon="arrow-forward"
          onPress={
            action.kind === "offers"
                ? (onOffers ?? onNew)
                : onTrack
          }
        />}
      </Card>
      {loading&&<Copy muted>Actualizando recorrido…</Copy>}
      {!!error&&onRetry&&<Action label="Reintentar" secondary onPress={onRetry} loading={loading} loadingLabel="Actualizando Inicio…"/>}
    </Page>
  );
}
export type CargoFields = {
  title: string;
  description: string;
  origin: string;
  destination: string;
  category: string;
  weight: string;
  volume: string;
  fob: string;
};
export function CargoFormView({
  fields,
  onChange,
  mode,
  onMode,
  requiresMsds,
  fileName,
  onPick,
  onPublish,
  loading,
  error,
  onBack,
  volumeUnknown = false,
  onVolumeUnknown,
}: {
  fields: CargoFields;
  onChange: (key: keyof CargoFields, value: string) => void;
  mode: TransportMode;
  onMode: (mode: TransportMode) => void;
  requiresMsds: boolean;
  fileName?: string;
  onPick: () => void;
  onPublish: () => void;
  loading: boolean;
  error: string;
  onBack: () => void;
  volumeUnknown?: boolean;
  onVolumeUnknown?: (value: boolean) => void;
}) {
  const [step, setStep] = useState(0),
    [localError, setLocalError] = useState("");
  const input = (key: keyof CargoFields, label: string, number = false) => (
    <Field
      key={key}
      label={label}
      value={fields[key]}
      onChange={(value) => onChange(key, value)}
      number={number}
      multiline={key === "description"}
    />
  );
  function next() {
    const valid =
      step === 0
        ? [fields.title, fields.origin, fields.destination].every(
            (v) => v.trim().length >= 2,
          )
        : [fields.description, fields.category].every(
            (v) => v.trim().length >= 2,
          ) &&
          Number(fields.weight.replace(",", ".")) > 0 &&
          (volumeUnknown || Number(fields.volume.replace(",", ".")) > 0) &&
          (fields.category !== "Otro" ||
            fields.description.trim().length >= 10) &&
          fields.fob.trim() !== "" &&
          Number(fields.fob.replace(",", ".")) >= 0;
    if (!valid) {
      setLocalError("Completá los datos de este paso con valores válidos.");
      return;
    }
    setLocalError("");
    setStep(step + 1);
  }
  return (
    <Page
      centered
      key={step}
      title="Nueva carga"
      kicker={`PUBLICAR · PASO ${step + 1} DE 3`}
      subtitle={
        [
          "Primero, contanos qué querés traer.",
          "Dimensiones y condiciones de tu mercadería.",
          "Revisá tu carga antes de publicarla.",
        ][step]
      }
      error={localError || error}
      back={() => (step > 0 ? setStep(step - 1) : onBack())}
    >
      <View style={[s.row, { gap: 6 }]}>
        {[0, 1, 2].map((n) => (
          <View
            key={n}
            style={{
              flex: 1,
              height: 3,
              borderRadius: 2,
              backgroundColor: n <= step ? colors.brand : colors.line,
            }}
          />
        ))}
      </View>
      <Card>
        {step === 0 ? (
          <>
            {input("title", "¿Qué vas a importar?")}
            {input("origin", "Origen")}
            {input("destination", "Destino")}
          </>
        ) : step === 1 ? (
          <>
            <Copy muted>Tipo de mercadería</Copy>
            <CategorySelector
              value={fields.category}
              onChange={(value) => onChange("category", value)}
            />
            {input(
              "description",
              fields.category === "Otro"
                ? "Descripción de la mercadería"
                : "Descripción",
            )}
            {fields.category === "Otro" && (
              <Copy muted style={{ fontSize: 12 }}>
                Contanos qué es, de qué material está hecho y cuántas unidades
                querés traer.
              </Copy>
            )}
            {input("weight", "Peso (kg)", true)}
            <TouchableOpacity
              accessibilityRole="checkbox"
              accessibilityLabel="No sé el volumen"
              accessibilityState={{ checked: volumeUnknown }}
              onPress={() => onVolumeUnknown?.(!volumeUnknown)}
              style={[s.row, { justifyContent: "flex-start", minHeight: 48 }]}
            >
              <Ionicons
                name={volumeUnknown ? "checkbox" : "square-outline"}
                color={colors.text}
                size={24}
              />
              <Copy>No sé el volumen</Copy>
            </TouchableOpacity>
            {!volumeUnknown ? (
              input("volume", "Volumen (m³)", true)
            ) : (
              <Copy muted>
                Se guarda como desconocido. El agente de carga propone el volumen y vos
                lo confirmás antes de contratar.
              </Copy>
            )}
            <Field
              label="Valor FOB"
              suffix="USD"
              number
              value={fields.fob}
              onChange={(value) => onChange("fob", value)}
            />
            <Copy muted>Modalidad preferida</Copy>
            <View
              style={[
                s.row,
                { flexWrap: "wrap", justifyContent: "flex-start" },
              ]}
            >
              {(
                [
                  [
                    "air",
                    "Aéreo",
                    "Para priorizar rapidez. Ejemplo orientativo: 7 días, sujeto a ruta y agente de carga.",
                  ],
                  [
                    "sea",
                    "Marítimo",
                    "Para mayor volumen y menor urgencia. Ejemplo orientativo: 30 días, sujeto a ruta y agente de carga.",
                  ],
                  [
                    "consolidated",
                    "Consolidado",
                    "Para cargas pequeñas que comparten espacio. Salidas según disponibilidad.",
                  ],
                ] as const
              ).map(([value, label, detail]) => (
                <TouchableOpacity
                  key={value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: value === mode }}
                  onPress={() => onMode(value)}
                  style={{
                    minHeight: 44,
                    padding: 12,
                    borderRadius: 9,
                    borderWidth: 1,
                    borderColor: value === mode ? colors.brand : colors.line,
                    backgroundColor:
                      value === mode ? "#F2F2EF10" : colors.secondary,
                    width: "100%",
                  }}
                >
                  <Copy
                    style={{
                      color: value === mode ? colors.brand : colors.text,
                    }}
                  >
                    {label}
                  </Copy>
                  <Copy muted style={{ fontSize: 12, marginTop: 4 }}>
                    {detail}
                  </Copy>
                </TouchableOpacity>
              ))}
            </View>
          </>
        ) : (
          <>
            <Tag tone={requiresMsds ? "yellow" : "green"}>
              {requiresMsds ? "Requiere MSDS" : "Carga general"}
            </Tag>
            <Copy style={s.section}>{fields.title}</Copy>
            <Copy muted>
              {fields.origin} → {fields.destination}
            </Copy>
            <Copy>
              {fields.weight} kg ·{" "}
              {volumeUnknown ? "Volumen desconocido" : `${fields.volume} m³`} ·
              FOB USD {fields.fob}
            </Copy>
            <View style={s.divider} />
            {requiresMsds ? (
              <>
                <Copy style={s.section}>Ficha MSDS</Copy>
                <Copy muted>
                  Adjuntá el PDF de esta mercadería. Hasta 10 MB; obligatorio
                  antes de publicar.
                </Copy>
                <Action
                  label={fileName ?? "Seleccionar PDF MSDS"}
                  secondary
                  icon="document-attach-outline"
                  onPress={onPick}
                />
              </>
            ) : (
              <Copy muted>
                No detectamos requisitos HAZMAT. No necesitás adjuntar MSDS para
                esta carga.
              </Copy>
            )}
            <Copy muted>
              Los agentes de carga aprobados podrán cotizar durante siete días.
            </Copy>
          </>
        )}
      </Card>
      <Action
        label={
          step === 2 ? "Publicar carga" : "Continuar"
        }
        onPress={step === 2 ? onPublish : next}
        loading={loading}
        loadingLabel="Publicando…"
        disabled={loading || (step === 2 && requiresMsds && !fileName)}
      />
    </Page>
  );
}
function CategorySelector({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Action
        secondary
        label={value || "Elegí una categoría"}
        icon={open ? "chevron-up" : "chevron-down"}
        onPress={() => setOpen(!open)}
      />
      {open &&
        categories.map((category) => (
          <TouchableOpacity
            key={category}
            accessibilityRole="radio"
            accessibilityLabel={category}
            accessibilityState={{ selected: value === category }}
            onPress={() => {
              onChange(category);
              setOpen(false);
            }}
            style={{
              minHeight: 48,
              padding: 13,
              borderRadius: 10,
              backgroundColor:
                value === category ? colors.secondary : colors.bg,
            }}
          >
            <Copy>{category}</Copy>
          </TouchableOpacity>
        ))}
    </View>
  );
}
export function OffersView({
  cargo,
  onRefresh,
  title,
  route,
  offers,
  operationId,
  loading,
  busy,
  error,
  onAward,
  onTrack,
  onBack,
  onConfirmVolume,
}: {
  cargo?: MobileCargoDetail | null;
  onRefresh?: () => void;
  title: string;
  route: string;
  offers: ImporterOffer[];
  operationId?: string;
  loading?: boolean;
  busy: boolean;
  error: string;
  onAward: (id: string,acceptPickupOnly:boolean) => void;
  onTrack: () => void;
  onBack: () => void;
  onConfirmVolume?: (proposalId: string, volume: number) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null),
    [details, setDetails] = useState<string | null>(null);
  const [acceptPickupOnly,setAcceptPickupOnly]=useState(false);
  const selectedDestination=offers.find(o=>o.id===selected)?.chinaReceipt?.destination;
  const selectedOffer=offers.find(o=>o.id===selected);
  const [selectedVolume, setSelectedVolume] = useState<{
    id: string;
    volumeM3: number;
  } | null>(null);
  return (
    <Page
      title="Elegí tu propuesta"
      onRefresh={onRefresh}
      kicker="OFERTAS PRIVADAS"
        subtitle={`${title} · ${importerRouteLabel(route)}`}
      loading={loading}
      error={error}
      back={onBack}
    >
      {cargo?.volumeM3 === null && (
        <Card>
          <Tag tone="yellow">Volumen por confirmar</Tag>
          <Copy>
            El agente de carga propone el volumen. Confirmalo antes de elegir una
            oferta. La medición confirmada se conserva en la operación.
          </Copy>
          {cargo.volumeProposals
            ?.filter((p) => p.status === "proposed")
            .map((p, i) => (
              <LinkAction
                key={p.id}
                label={`${selectedVolume?.id === p.id ? "Seleccionado" : "Elegir propuesta de volumen"} · ${p.volumeM3.toLocaleString("es-AR")} m³ · propuesta ${i + 1}`}
                onPress={() => setSelectedVolume(p)}
              />
            ))}
          {!cargo.volumeProposals?.some((p) => p.status === "proposed") && (
            <Copy muted>Esperando una propuesta de volumen del agente de carga.</Copy>
          )}
        </Card>
      )}
      {compareImporterOffers(offers) && (
        <Card>
          <Tag tone="yellow">Compará el alcance</Tag>
          <Copy>
            Estas ofertas tienen monedas o condiciones diferentes. Los precios
            no son equivalentes.
          </Copy>
        </Card>
      )}
      {!offers.length && !loading && (
        <Card>
          <Copy>
            Todavía no recibiste ofertas. Volvé a actualizar en unos minutos.
          </Copy>
        </Card>
      )}
      {offers.map((o, i) => {
        const eligible =
          (o.eligible ?? o.capitalBacked) === true &&
          o.status === "submitted" &&
          o.currency === "ARS" &&
          Date.parse(o.validUntil) > Date.now();
        return (
          <View
            key={o.id}
            style={{
              borderWidth: 1,
              borderRadius: 15,
              borderColor: selected === o.id ? colors.brand : "transparent",
            }}
          >
            <Card>
              <View style={s.row}>
                <Copy muted>PROPUESTA {String(i + 1).padStart(2, "0")}</Copy>
                <Tag tone={eligible ? "green" : "yellow"}>
                  {eligible ? "Oferta vigente" : (o.backingReason ?? "No disponible")}
                </Tag>
              </View>
              {!eligible && (
                <Copy muted>{o.backingReason ?? "Respaldo no verificado"}</Copy>
              )}
              <Copy style={s.price}>
                {o.currency} {o.amount.toLocaleString("es-AR")}
              </Copy>
              <Copy>{o.days} días estimados</Copy>
              {o.chinaReceipt?.destination&&<><Copy>Tarifa de importación: ARS {Number(o.chinaReceipt.destination.import_fee).toLocaleString("es-AR")}</Copy>{o.chinaReceipt.destination.agreed_mode==="home"?<Copy>Envío a domicilio en Argentina: ARS {Number(o.chinaReceipt.destination.delivery_fee).toLocaleString("es-AR")}</Copy>:<><Copy>Retiro en el punto del agente de carga</Copy><Copy>Depósito argentino: {o.chinaReceipt.destination.pickup_summary?.city}, {o.chinaReceipt.destination.pickup_summary?.province}</Copy></>}{o.chinaReceipt.destination.acceptance_required&&<Copy style={{color:colors.yellow}}>No realiza envíos dentro de Argentina</Copy>}</>}
              {o.chinaReceipt&&<><Copy>Recepción en China · {o.chinaReceipt.warehouse.alias} · {o.chinaReceipt.warehouse.city}, {o.chinaReceipt.warehouse.province}</Copy><Copy>{o.chinaReceipt.receiving_conditions}</Copy>{o.chinaReceipt.pickup_included&&<Copy>Retiro incluido: {o.chinaReceipt.pickup_conditions}</Copy>}<Copy muted>Dirección completa disponible después de adjudicar.</Copy></>}
              <Copy muted>
                {o.quote?.scope ?? "Consultá los términos de esta propuesta."}
              </Copy>
              <LinkAction
                label={
                  details === o.id
                    ? "Ocultar condiciones"
                    : "Ver inclusiones y condiciones"
                }
                onPress={() => setDetails(details === o.id ? null : o.id)}
              />
              {details === o.id && (
                <>
                  <View style={s.divider} />
                  <Copy>Incluye: {o.quote?.included.join(", ")}</Copy>
                  <Copy>Excluye: {o.quote?.excluded.join(", ")}</Copy>
                  <Copy>Seguro: {o.quote?.insurance}</Copy>
                  <Copy>Pago: {o.quote?.payment_terms}</Copy>
                  <Copy>
                    Documentación: {o.quote?.required_documents.join(", ")}
                  </Copy>
                  <Copy>Responsabilidades: {o.quote?.responsibilities}</Copy>
                  <Copy>Observaciones: {o.quote?.observations}</Copy>
                  <Copy muted>
                    Vigencia: {new Date(o.validUntil).toLocaleString("es-AR")}
                  </Copy>
                </>
              )}
              {!operationId && (
                <Action
                  label={
                    selected === o.id
                      ? "Propuesta seleccionada"
                      : "Seleccionar propuesta"
                  }
                  secondary
                  disabled={!eligible || busy}
                  icon={
                    selected === o.id ? "checkmark-circle" : "ellipse-outline"
                  }
                  onPress={() => {setSelected(o.id);setAcceptPickupOnly(false);}}
                />
              )}
              {!operationId&&o.status==='submitted'&&o.chinaReceipt?.destination?.agreed_mode==='pickup'&&<OfferDeliveryRequestCard offerId={o.id} request={o.deliveryRequest} canDelivery={!!o.chinaReceipt.destination.can_offer_delivery} onChanged={onRefresh}/>}
              {o.deliveryRequest?.status==='quoted'&&<Copy muted>Esta oferta fue reemplazada por una revisión con envío. Revisá el nuevo desglose antes de aceptar.</Copy>}
            </Card>
          </View>
        );
      })}
      {cargo && (
        <>
          <LinkAction
            label="Ver datos de mi carga"
            onPress={() => setDetails(details === "cargo" ? null : "cargo")}
          />
          {details === "cargo" && (
            <Card>
              <Copy>{cargo.description}</Copy>
              <Copy>
                {cargo.category} · {cargo.weightKg} kg ·{" "}
                {cargo.volumeM3 === null
                  ? "Volumen desconocido"
                  : `${cargo.volumeM3} m³`}
              </Copy>
              <Copy>FOB USD {cargo.fobUsd.toLocaleString("es-AR")}</Copy>
              {cargo.originPlan&&<><Copy>Dirección de origen: {cargo.originPlan.origin.address}</Copy><AddressCopy address={cargo.originPlan.origin.address??""} label="Copiar dirección de origen"/>{cargo.originPlan.version===2&&<><Copy>Remitente: {cargo.originPlan.sender_name}</Copy><Copy>{cargo.originPlan.destination.delivery_mode==="home"?"Envío a domicilio solicitado: "+cargo.originPlan.destination.address:"Retiro en el punto del agente de carga en Argentina"}</Copy></>}</>}
              {cargo.msdsRequired && <Tag tone="yellow">MSDS requerido</Tag>}
            </Card>
          )}
        </>
      )}
      {!operationId&&selectedDestination?.acceptance_required&&<Card><Copy>Solicitaste domicilio. Esta propuesta es solo retiro en el punto del agente de carga.</Copy><Copy>No realiza envíos dentro de Argentina.</Copy><Action label={acceptPickupOnly?"Condición de solo retiro aceptada":"Acepto expresamente retirar en el punto del agente de carga"} secondary icon={acceptPickupOnly?"checkbox":"square-outline"} onPress={()=>setAcceptPickupOnly(!acceptPickupOnly)}/></Card>}
      {operationId ? (
        <Action label="Ir al seguimiento" onPress={onTrack} />
      ) : cargo?.volumeM3 === null ? (
        <Action
          label={
            busy ? "Confirmando volumen…" : "Confirmar volumen seleccionado"
          }
          disabled={busy || !selectedVolume}
          onPress={() =>
            selectedVolume &&
            onConfirmVolume?.(selectedVolume.id, selectedVolume.volumeM3)
          }
        />
      ) : (
        <Action
          label="Aceptar oferta y pagar"
          loading={busy}
          loadingLabel="Preparando pago…"
          disabled={
            !selected ||
            busy ||
            selectedOffer?.status!=='submitted'||selectedOffer?.eligible===false||
            ['awaiting_address','pending_quote'].includes(selectedOffer?.deliveryRequest?.status??'')||
            offers.find((o) => o.id === selected)?.currency !== "ARS"
            || (!!selectedDestination?.acceptance_required&&!acceptPickupOnly)
          }
          onPress={() => selected && onAward(selected,acceptPickupOnly)}
        />
      )}
      <Copy muted>
        La decisión es tuya. Al aceptar se crea una operación y se abre el
        checkout de prueba. La aprobación se confirma únicamente desde el
        backend.
      </Copy>
    </Page>
  );
}
export {TrackingView} from "./tracking-view";
