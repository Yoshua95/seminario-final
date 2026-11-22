import{loadOfferVisit}from"../../lib/offer-seen.mjs";
import{offerNoticeAccount,acknowledgeOfferNotice}from"../../lib/offer-notices";
import { OffersView } from "../../features/importer/views";
import {
  acceptOfferAndPay,
  CheckoutAfterAwardError,
} from "../../lib/accept-and-pay";
import { testPayment } from "../../lib/test-payments";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
} from "react-native";
import {
  loadCargoDetail,
  loadImporterOffers,
  loadCargoOperation,
  awardImporterOffer,
  confirmCargoVolume,
  type MobileCargoDetail,
} from "../../lib/dashboard";
import {
  type ImporterOffer,
} from "../../lib/importer-flow";
export default function CargoDetailScreen() {
  const { cargoId } = useLocalSearchParams<{ cargoId: string }>();
  const [cargo, setCargo] = useState<MobileCargoDetail | null>(null),
    [offers, setOffers] = useState<ImporterOffer[]>([]);
  const [operation, setOperation] = useState<string | undefined>(),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const visit=useRef(0);
  const refresh = useCallback(async () => {
    const current=++visit.current;
    setLoading(true);
    setError("");
    try {
      const account=await offerNoticeAccount();
      const [c, o, op] = await loadOfferVisit(()=>Promise.all([
        loadCargoDetail(cargoId),
        loadImporterOffers(cargoId),
        loadCargoOperation(cargoId),
      ]),async ([,offers])=>{if(current===visit.current)await acknowledgeOfferNotice(account,cargoId,offers.map(offer=>offer.id));});
      if(current!==visit.current)return;
      setCargo(c);
      setOffers(o);
      setOperation(op);
    } catch (e) {
      if(current!==visit.current)return;
      setError(
        e instanceof Error ? e.message : "No se pudo cargar la licitacion.",
      );
    } finally {
      if(current===visit.current)setLoading(false);
    }
  }, [cargoId]);
  useEffect(() => {
    void refresh();
    return()=>{++visit.current;};
  }, [refresh]);
  async function award(id: string,acceptPickupOnly:boolean) {
    setBusy(true);
    setError("");
    try {
      const payment = await acceptOfferAndPay(id, {
        award: (id) => awardImporterOffer(id, "checkout-test",acceptPickupOnly),
        checkout: (id) => testPayment(id, "checkout"),
      });
      const op = payment.operationId;
      setOperation(op);
      if (payment.checkoutUrl) {
        const { openBrowserAsync } = await import("expo-web-browser");
        await openBrowserAsync(payment.checkoutUrl);
      }
      router.push({
        pathname: "/operation/[operationId]",
        params: { operationId: op },
      });
    } catch (e) {
      if (e instanceof CheckoutAfterAwardError) {
        setOperation(e.operationId);
        setError(
          "La oferta fue aceptada. " +
            e.message +
            " Abrí el seguimiento para reintentar el pago en la misma operación.",
        );
        return;
      }
      const message=e instanceof Error ? e.message : "No se pudo adjudicar.";
      setError(message);
      // The action is below the fold. Keep the inline error, but also notify
      // without requiring a scroll/pull-to-refresh that would clear it.
      Alert.alert("No se pudo aceptar la oferta",message,[{text:"Entendido"}]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <OffersView
        cargo={cargo}
        onRefresh={() => refresh()}
        title={cargo?.title ?? "Mi carga"}
        route={cargo?.route ?? ""}
        offers={offers}
        operationId={operation}
        loading={loading}
        busy={busy}
        error={error}
        onBack={() => router.back()}
        onConfirmVolume={(id, volume) => {
          setBusy(true);
          setError("");
          void confirmCargoVolume(id, volume)
            .then(() => refresh())
            .catch((e) =>
              setError(e.message ?? "No pudimos confirmar el volumen."),
            )
            .finally(() => setBusy(false));
        }}
        onTrack={() =>
          operation &&
          router.push({
            pathname: "/operation/[operationId]",
            params: { operationId: operation },
          })
        }
        onAward={(id,acceptPickupOnly) =>
          Alert.alert(
            "Aceptar oferta y pagar",
            "Se creará una operación en ARS y se abrirá Mercado Pago en modo de prueba. El backend debe verificar el pago; volver del checkout no lo aprueba.",
            [
              { text: "Volver", style: "cancel" },
              { text: "Aceptar oferta y pagar", onPress: () => void award(id,acceptPickupOnly) },
            ],
          )
        }
      />
    </>
  );
}
