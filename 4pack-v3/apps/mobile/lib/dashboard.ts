import {
  importerOperationAction,
  validateImporterRating,
  type ImporterOffer,
} from "./importer-flow";
import { publishMobileCargo, type NativeMsds } from "./cargo-publication";
import type { PublicationAttempt } from "@4pack/domain";
import {
  operationDeliveryPresentation,
  assertNewContractCurrency,
  type OperationPhase,
  type CargoStatus,
  type GuaranteeStatus,
  type TransportMode,
  type UserRole,
} from "@4pack/domain";
import { supabase } from "./supabase";

export type MobileProfile = {
  id: string;
  fullName: string;
  role: UserRole;
  verificationStatus: "pending" | "approved" | "rejected" | null;
};

export type MobileCargo = {
  id: string;
  title: string;
  route: string;
  weightKg: number;
  volumeM3: number | null;
  status?: string;
  createdAt?: string;
  offerCount?: number;
  offerIds?: string[];
  hazmatReviewRequired: boolean;
};

export type MobileOperation = {
  destinationAgreement?:import('@4pack/domain').DestinationAgreement|null;
  phase: OperationPhase;
  currency: "USD" | "ARS";
  id: string;
  title: string;
  route: string;
  status: CargoStatus;
  awardedAt?: string;
};

export type MobileCargoDetail = MobileCargo & {
  originPlan?:import("@4pack/domain").ChinaPlan;
  description: string;
  category: string;
  fobUsd: number;
  preferredMode: TransportMode | null;
  msdsRequired: boolean;
  biddingDeadline: string | null;
  volumeProposals?: Array<{ id: string; volumeM3: number; status: string }>;
  ownOffer: {
    id: string;
    totalUsd: number;
    estimatedDays: number;
    status: string;
  } | null;
};

export type MobileOperationDetail = MobileOperation & {
  deliveryConfirmedAt?:string|null;
  destinationAgreement?:import("@4pack/domain").DestinationAgreement|null;
  chinaCoordination?: import("@4pack/domain").ChinaCoordination|null;
  chinaRevisions?: import("@4pack/domain").ChinaRevision[];
  workflowVersion?: string;
  protection?: {state:string;provider_payment_id:string|null;amount:number;commission:number;currency:string;released_at:string|null}|null;
  requiredDocuments?: string[]|null;
  documents?: {id:string;type:string;status:string}[];
  openClaims?: number;
  deliveryProof?: boolean;
  deliveryConfirmed?: boolean;
  paymentMode?: "legacy_simulated" | "mercado_pago_test";
  paymentStatus?: string;
  role: UserRole;
  mode: TransportMode;
  totalUsd: number;
  guaranteeAmountUsd: number;
  commissionUsd: number;
  guaranteeStatus: GuaranteeStatus;
  events: Array<{
    attachmentId: string | null;
    id: string;
    status: CargoStatus;
    title: string;
    description: string;
    location: string;
    createdAt: string;
  }>;
  messages: Array<{
    id: string;
    senderId: string;
    senderName: string;
    body: string;
    createdAt: string;
  }>;
};

type CargoRow = {
  id: string;
  title: string;
  origin: string;
  destination: string;
  weight_kg: number;
  volume_m3: number | null;
  status: string;
  created_at: string;
  offers?: Array<{ count?: number; id?:string }>;
  hazmat_review_required: boolean;
};

type OperationRow = {
  phase: OperationPhase;
  contract_currency: "USD" | "ARS";
  id: string;
  status: CargoStatus;
  awarded_at: string;
  cargo_requests:
    | { title: string; origin: string; destination: string }
    | Array<{ title: string; origin: string; destination: string }>
    | null;
};

export async function loadCurrentProfile(): Promise<MobileProfile | null> {
  if (!supabase) return null;
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", authData.user.id)
    .single();
  if (error) throw error;

  const { data: operator } =
    profile.role === "operator"
      ? await supabase
          .from("operator_profiles")
          .select("verification_status")
          .eq("user_id", profile.id)
          .maybeSingle()
      : { data: null };

  return {
    id: profile.id,
    fullName: profile.full_name,
    role: profile.role as UserRole,
    verificationStatus: operator?.verification_status ?? null,
  };
}

export async function loadOpenCargos(): Promise<MobileCargo[]> {
  if (!supabase) return [];
  const profile = await importerSession();

  const { data, error } = await supabase
    .from("cargo_requests")
    .select(
      "id, title, origin, destination, weight_kg, volume_m3, hazmat_review_required, status, created_at, offers(id)",
    )
    .eq("importer_id", profile.id)
    .eq("status", "open")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return ((data ?? []) as CargoRow[]).map((cargo) => ({
    id: cargo.id,
    title: cargo.title,
    route: `${cargo.origin} → ${cargo.destination}`,
    weightKg: cargo.weight_kg,
    volumeM3: cargo.volume_m3,
    status: cargo.status,
    createdAt: cargo.created_at,
    offerCount: cargo.offers?.length ?? 0,
    offerIds: (cargo.offers??[]).flatMap(o=>o.id?[o.id]:[]),
    hazmatReviewRequired: cargo.hazmat_review_required,
  }));
}

export async function loadOperations(): Promise<MobileOperation[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("operations")
    .select(
      "id, phase, contract_currency, status, awarded_at, cargo_requests(title, origin, destination)",
    )
    .order("awarded_at", { ascending: false });

  if (error) throw error;

  if(!data?.length)return [];
  const agreements=await supabase.from('operation_destination_terms').select('operation_id,content').in('operation_id',(data??[]).map(o=>o.id));
  if(agreements.error)throw Error('No pudimos cargar la entrega acordada de tus operaciones.');
  return ((data ?? []) as unknown as OperationRow[]).map((operation) => {
    const cargo = Array.isArray(operation.cargo_requests)
      ? operation.cargo_requests[0]
      : operation.cargo_requests;
    return {
      destinationAgreement:agreements.data?.find(a=>a.operation_id===operation.id)?.content,
      id: operation.id,
      title: cargo?.title ?? "Carga sin título",
      route: operationDeliveryPresentation(cargo
        ? `${cargo.origin} → ${cargo.destination}`
        : "Ruta no disponible",agreements.data?.find(a=>a.operation_id===operation.id)?.content).route,
      phase: operation.phase,
      currency: operation.contract_currency,
      status: operation.status,
      awardedAt: operation.awarded_at,
    };
  });
}

export async function loadCargoDetail(
  cargoId: string,
): Promise<MobileCargoDetail | null> {
  if (!supabase) return null;
  const profile = await loadCurrentProfile();
  if (!profile) return null;

  const { data: cargo, error } = await supabase
    .from("cargo_requests")
    .select(
      "id, title, description, origin, destination, category, weight_kg, volume_m3, fob_usd, preferred_mode, hazmat_review_required, msds_required, bidding_deadline, origin_plan",
    )
    .eq("id", cargoId)
    .maybeSingle();
  if (error) throw error;
  if (!cargo) return null;
  const proposals = await supabase
    .from("cargo_volume_proposals")
    .select("id,volume_m3,status")
    .eq("cargo_id", cargoId)
    .order("created_at");
  if (proposals.error) throw proposals.error;
  if(cargo.origin_plan?.destination_schema===2&&cargo.origin_plan?.destination?.delivery_mode==='home'){
    const privateAddress=await supabase.from('cargo_delivery_addresses').select('address').eq('cargo_id',cargoId).maybeSingle();
    if(privateAddress.error)throw Error('No pudimos cargar tu domicilio. Reintentá.');
    if(privateAddress.data)cargo.origin_plan={...cargo.origin_plan,destination:{...cargo.origin_plan.destination,...privateAddress.data.address}};
  }

  const { data: offer } =
    profile.role === "operator"
      ? await supabase
          .from("offers")
          .select("id, total_usd, estimated_days, status")
          .eq("cargo_id", cargoId)
          .eq("operator_id", profile.id)
          .maybeSingle()
      : { data: null };

  return {
    id: cargo.id,
    volumeProposals: (proposals.data ?? []).map((p) => ({
      id: p.id,
      volumeM3: Number(p.volume_m3),
      status: p.status,
    })),
    originPlan:cargo.origin_plan,
    title: cargo.title,
    description: cargo.description,
    route: `${cargo.origin} → ${cargo.destination}`,
    category: cargo.category,
    weightKg: Number(cargo.weight_kg),
    volumeM3: cargo.volume_m3 === null ? null : Number(cargo.volume_m3),
    fobUsd: Number(cargo.fob_usd),
    preferredMode: cargo.preferred_mode as TransportMode | null,
    hazmatReviewRequired: cargo.hazmat_review_required,
    msdsRequired: cargo.msds_required,
    biddingDeadline: cargo.bidding_deadline,
    ownOffer: offer
      ? {
          id: offer.id,
          totalUsd: Number(offer.total_usd),
          estimatedDays: offer.estimated_days,
          status: offer.status,
        }
      : null,
  };
}

export async function createCargo(
  input: {
    title: string;
    description: string;
    origin: string;
    destination: string;
    category: string;
    weightKg: number;
    volumeM3: number | null;
    fobUsd: number;
    preferredMode: TransportMode;
    originPlan?: import("@4pack/domain").ChinaPlan;
  },
  attempt: PublicationAttempt,
  msds: NativeMsds | null,
) {
  if (!supabase) throw new Error("La conexión no está disponible.");
  const profile = await loadCurrentProfile();
  if (!profile || profile.role !== "importer")
    throw new Error("Sólo un importador puede publicar cargas.");
  if(input.originPlan){
    const capability=await supabase.from("cargo_requests").select("corridor_version").limit(0);
    if(capability.error)throw Error(capability.error.code==="42703"?"La coordinación en China todavía no está habilitada en este entorno. No se creó ninguna carga.":"No pudimos verificar la configuración. Reintentá antes de publicar.");
  }

  return publishMobileCargo(
    {
      title: input.title,
      description: input.description,
      origin: input.origin,
      destination: input.destination,
      category: input.category,
      weight_kg: input.weightKg,
      volume_m3: input.volumeM3,
      volume_unknown: input.volumeM3 === null,
      fob_usd: input.fobUsd,
      preferred_mode: input.preferredMode,
      ...(input.originPlan ? {origin_plan:input.originPlan} : {}),
    },
    attempt,
    msds,
    {
      rpc: (name, args) => supabase!.rpc(name, args),
      upload: (form) =>
        supabase!.functions.invoke("document-upload", { body: form }),
    },
  );
}

export async function confirmCargoVolume(
  proposalId: string,
  expectedVolume: number,
) {
  if (!supabase) throw Error("Conexión no disponible");
  const result = await supabase.rpc("confirm_cargo_volume", {
    target_proposal: proposalId,
    expected_volume: expectedVolume,
  });
  if (result.error) throw result.error;
  return result.data;
}
export async function loadLastMilestone(operationId: string): Promise<{title:string;location:string|null}|null> {
  if (!supabase) return null;
  const r = await supabase
    .from("tracking_events")
    .select("title,location")
    .eq("operation_id", operationId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (r.error) throw r.error;
  return r.data?.find(e=>typeof e.location==='string'&&e.location.trim())??null;
}

export async function submitOffer(
  cargoId: string,
  input: {
    mode: TransportMode;
    freightUsd: number;
    customsUsd: number;
    otherCostsUsd: number;
    estimatedDays: number;
    includesCustoms: boolean;
    terms: string;
  },
) {
  void cargoId;
  void input;
  throw new Error("Operator offers are managed on web.");
}

export async function loadOperationDetail(
  operationId: string,
): Promise<MobileOperationDetail | null> {
  if (!supabase) return null;
  const profile = await loadCurrentProfile();
  if (!profile) return null;

  const { data: operation, error } = await supabase
    .from("operations")
    .select("*")
    .eq("id", operationId)
    .maybeSingle();
  if (error) throw error;
  if (!operation) return null;

  const [
    cargoResult,
    offerResult,
    guaranteeResult,
    eventsResult,
    messagesResult,
  ] = await Promise.all([
    supabase
      .from("cargo_requests")
      .select("*")
      .eq("id", operation.cargo_id)
      .single(),
    supabase
      .from("offers")
      .select("mode, total_usd")
      .eq("id", operation.accepted_offer_id)
      .single(),
    supabase
      .from("payment_guarantees")
      .select("amount_usd, commission_usd, status")
      .eq("operation_id", operation.id)
      .single(),
    supabase
      .from("tracking_events")
      .select(
        "id, status, title, description, location, created_at, attachment_id",
      )
      .eq("operation_id", operation.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("id, sender_id, body, created_at, profiles(full_name)")
      .eq("operation_id", operation.id)
      .order("created_at", { ascending: true }),
  ]);

  if (cargoResult.error) throw cargoResult.error;
  if (offerResult.error) throw offerResult.error;
  if (guaranteeResult.error) throw guaranteeResult.error;
  if (eventsResult.error) throw eventsResult.error;
  if (messagesResult.error) throw messagesResult.error;

  const cargo = cargoResult.data;
  const offer = offerResult.data;
  const guarantee = guaranteeResult.data;
  let paymentStatus: string | undefined;
  let extra:Partial<MobileOperationDetail>={};
  if(["china_origin_v1","china_origin_v2"].includes(cargo.corridor_version)){
    const [coord,revisions]=await Promise.all([supabase.from("china_operation_coordination").select("*").eq("operation_id",operation.id).maybeSingle(),supabase.from("china_receipt_revisions").select("*").eq("operation_id",operation.id).order("created_at",{ascending:false})]);
    if(coord.error||revisions.error)throw Error("No pudimos cargar la coordinación en China.");
    extra.chinaCoordination=coord.data;extra.chinaRevisions=revisions.data??[];
    if(cargo.corridor_version==="china_origin_v2"){
      const destination=await supabase.from("operation_destination_terms").select("content").eq("operation_id",operation.id).maybeSingle();
      if(destination.error)throw Error("No pudimos cargar la entrega acordada.");
      extra.destinationAgreement=destination.data?.content;
    }
  }
  if(operation.workflow_version==="mvp_delivery_v1"){
    const [protection,docs,contract,claims,delivery]=await Promise.all([
      supabase.from("test_operation_protection").select("*").eq("operation_id",operation.id).maybeSingle(),
      supabase.from("documents").select("id,document_type,validation_status").eq("operation_id",operation.id),
      supabase.from("operation_contract_snapshots").select("content").eq("operation_id",operation.id).maybeSingle(),
      supabase.from("support_tickets").select("id,status").eq("operation_id",operation.id),
      supabase.from("operation_delivery_confirmations").select("operation_id,confirmed_at").eq("operation_id",operation.id).maybeSingle()]);
    if(protection.error||docs.error||contract.error||claims.error||delivery.error)throw Error("No pudimos consultar los pendientes de la operación. Reintentá.");
    extra={...extra,workflowVersion:operation.workflow_version,protection:protection.data,requiredDocuments:contract.data?.content?.quote?.required_documents??null,
      documents:(docs.data??[]).map(d=>({id:d.id,type:d.document_type,status:d.validation_status})),openClaims:(claims.data??[]).filter(c=>!["closed","resolved"].includes(c.status)).length,
      deliveryConfirmed:!!delivery.data,deliveryConfirmedAt:delivery.data?.confirmed_at??null,deliveryProof:(eventsResult.data??[]).some(e=>e.title==="Entregada"&&!!e.attachment_id)};
  }
  if (operation.payment_mode === "mercado_pago_test") {
    const payment = await supabase
      .from("mp_test_checkouts")
      .select("status")
      .eq("operation_id", operation.id)
      .maybeSingle();
    if (payment.error) throw payment.error;
    paymentStatus = payment.data?.status ?? "pending";
  }
  return {
    ...extra,
    paymentMode: operation.payment_mode ?? "legacy_simulated",
    paymentStatus,
    id: operation.id,
    title: cargo.title,
    route: operationDeliveryPresentation(`${cargo.origin} → ${cargo.destination}`,extra.destinationAgreement).route,
    phase: operation.phase as OperationPhase,
    currency: operation.contract_currency,
    status: operation.status as CargoStatus,
    role: profile.role,
    mode: offer.mode as TransportMode,
    totalUsd: Number(offer.total_usd),
    guaranteeAmountUsd: Number(guarantee.amount_usd),
    commissionUsd: Number(guarantee.commission_usd),
    guaranteeStatus: guarantee.status as GuaranteeStatus,
    events: (eventsResult.data ?? []).map((event) => ({
      attachmentId: event.attachment_id,
      id: event.id,
      status: event.status as CargoStatus,
      title: event.title,
      description: event.description ?? "Sin observaciones adicionales",
      location: event.location ?? "Sin ubicación informada",
      createdAt: event.created_at,
    })),
    messages: (messagesResult.data ?? []).map((message) => {
      const sender = Array.isArray(message.profiles)
        ? message.profiles[0]
        : message.profiles;
      return {
        id: message.id,
        senderId: message.sender_id,
        senderName: sender?.full_name ?? "Participante",
        body: message.body,
        createdAt: message.created_at,
      };
    }),
  };
}

export async function simulateGuarantee(operationId: string) {
  await importerSession();
  await importerOperationAction("guarantee", operationId, (name, args) =>
    supabase!.rpc(name, args),
  );
}

export async function advanceOperation(
  operationId: string,
  nextStatus: CargoStatus,
  title: string,
  location: string,
) {
  void operationId;
  void nextStatus;
  void title;
  void location;
  throw new Error("El operador gestiona la operación desde web.");
}

export async function confirmDelivery(operationId: string) {
  await importerSession();
  await importerOperationAction("complete", operationId, (name, args) =>
    supabase!.rpc(name, args),
  );
}
export async function uploadOperationDocument(operationId:string,documentType:string,file:NativeMsds,uploadId:string){
 await importerSession();if(!supabase)throw Error("Conexión no disponible.");
 if(file.mimeType!=="application/pdf"||!file.name.toLowerCase().endsWith(".pdf")||file.size<=0||file.size>10*1024*1024)throw Error("Seleccioná un PDF válido de hasta 10 MB.");
 const form=new FormData();form.append("target_type","operation");form.append("id",operationId);form.append("document_type",documentType);form.append("kind",documentType==="Packing list"?"packing_list":"other");form.append("upload_request_id",uploadId);
 form.append("file",{uri:file.uri,name:file.name,type:file.mimeType} as unknown as Blob);
 const r=await supabase.functions.invoke("document-upload",{body:form});if(r.error||!r.data?.id)throw Error("No se pudo subir el documento. Reintentá para conservar el mismo envío y archivo.");return r.data.id as string;
}
export async function openOperationClaim(operationId:string,requestId:string,subject:string,body:string){
 await importerSession();if(!supabase)throw Error("Conexión no disponible.");
 const r=await supabase.rpc("open_operation_claim",{target_operation:operationId,request_id:requestId,subject,body});if(r.error)throw Error(r.error.message);return r.data as string;
}

export async function sendOperationMessage(operationId: string, body: string) {
  if (!supabase) throw new Error("La conexión no está disponible.");
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user)
    throw authError ?? new Error("La sesión no está disponible.");
  const { error } = await supabase.from("messages").insert({
    operation_id: operationId,
    sender_id: authData.user.id,
    body,
  });
  if (error) throw error;
}

async function importerSession() {
  if (!supabase) throw new Error("Falta configurar el entorno compartido.");
  const profile = await loadCurrentProfile();
  if (profile?.role !== "importer")
    throw new Error("Acceso exclusivo del importador.");
  return profile;
}
export async function loadImporterOffers(
  cargoId: string,
): Promise<ImporterOffer[]> {
  await importerSession();
  const { data, error } = await supabase!
    .from("offers")
    .select(
      "id,operator_id,total_usd,payment_currency,estimated_days,status,valid_until,normalized_quote",
    )
    .eq("cargo_id", cargoId)
    .order("created_at");
  if (error) throw error;
  const backing = await supabase!.rpc("offer_backing", {
    target_cargo: cargoId,
  });
  if (backing.error)
    throw new Error(
      "No pudimos comprobar el respaldo de las ofertas. Volvé a actualizar.",
    );
  const backed = new Map<string, { backed: boolean; reason: string }>(
    (backing.data ?? []).map(
      (r: { offer_id: string; backed: boolean; reason: string }) => [
        r.offer_id,
        r,
      ],
    ),
  );
  const cargo=await supabase!.from("cargo_requests").select("*").eq("id",cargoId).single();
  if(cargo.error)throw Error("No pudimos verificar el corredor de la carga.");
  let chinaTerms:({offer_id:string}&NonNullable<ImporterOffer["chinaReceipt"]>)[]=[];
  if(["china_origin_v1","china_origin_v2"].includes(cargo.data.corridor_version)){
    const summaries=await supabase!.rpc("china_offer_summaries",{target_cargo:cargoId});
    if(summaries.error)throw Error("No pudimos consultar las condiciones de recepción.");
    chinaTerms=summaries.data??[];
  }
  const requests=await supabase!.from('offer_delivery_requests').select('*').eq('cargo_id',cargoId).order('created_at',{ascending:false});
  if(requests.error)throw Error('No pudimos consultar las solicitudes de envío. Reintentá.');
  return (data ?? []).map((o) => ({
    deliveryRequest:requests.data?.find(r=>r.offer_id===o.id),
    chinaReceipt:chinaTerms.find(t=>t.offer_id===o.id),
    eligible: backed.get(o.id)?.backed === true,
    backingReason: backed.get(o.id)?.reason ?? "Respaldo no verificado",
    id: o.id,
    operatorId: o.operator_id,
    amount: Number(o.total_usd),
    currency: o.payment_currency,
    days: o.estimated_days,
    status: o.status,
    validUntil: o.valid_until,
    quote: o.normalized_quote,
  }));
}
export async function loadCargoOperation(cargoId: string) {
  const profile = await importerSession();
  const { data, error } = await supabase!
    .from("operations")
    .select("id")
    .eq("cargo_id", cargoId)
    .eq("importer_id", profile.id)
    .maybeSingle();
  if (error) throw error;
  return data?.id as string | undefined;
}
export async function awardImporterOffer(
  id: string,
  paymentIntent: "legacy" | "checkout-test" = "legacy",
  acceptPickupOnly = false,
) {
  await importerSession();
  const offer = await supabase!
    .from("offers")
    .select("payment_currency")
    .eq("id", id)
    .single();
  if (offer.error) throw offer.error;
  assertNewContractCurrency(offer.data.payment_currency);
  if (paymentIntent === "checkout-test") {
    const result = await supabase!.rpc("award_offer_for_test_checkout", {
      target_offer_id: id,
      accept_pickup_only:acceptPickupOnly,
    });
    if (result.error) throw Error(result.error.message);
    return result.data as string;
  }
  return (await importerOperationAction("award", id, (name, args) =>
    supabase!.rpc(name, args),
  )) as string;
}
export async function operationEvidenceUrl(documentId: string) {
  await importerSession();
  const { data, error } = await supabase!
    .from("documents")
    .select("storage_path")
    .eq("id", documentId)
    .single();
  if (error) throw error;
  const signed = await supabase!.storage
    .from("documents")
    .createSignedUrl(data.storage_path, 60);
  if (signed.error) throw signed.error;
  return signed.data.signedUrl;
}
export async function loadOwnRating(operationId: string) {
  const profile = await importerSession();
  const { data, error } = await supabase!
    .from("ratings")
    .select("id,score,comment")
    .eq("operation_id", operationId)
    .eq("author_id", profile.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
export async function rateCompletedOperator(
  operationId: string,
  score: number,
  comment: string,
) {
  validateImporterRating(score, comment);
  const profile = await importerSession();
  const { data: operation, error } = await supabase!
    .from("operations")
    .select("operator_id,phase")
    .eq("id", operationId)
    .eq("importer_id", profile.id)
    .single();
  if (error || operation?.phase !== "completed")
    throw new Error("Solo podes evaluar una operacion propia completada.");
  const existing = await loadOwnRating(operationId);
  if (existing) return existing.id;
  const result = await supabase!
    .from("ratings")
    .insert({
      operation_id: operationId,
      author_id: profile.id,
      recipient_id: operation.operator_id,
      score,
      comment: comment.trim() || null,
    })
    .select("id")
    .single();
  if (result.error) {
    if (result.error.code === "23505")
      return (await loadOwnRating(operationId))!.id;
    throw result.error;
  }
  return result.data.id;
}
