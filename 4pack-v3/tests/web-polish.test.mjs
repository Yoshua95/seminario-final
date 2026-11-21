import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { deriveOperationTask } from "../packages/domain/src/operation-work.mjs";
import { operationDeliveryPresentation } from "../packages/domain/src/delivery-presentation.mjs";
import {
  createLocalDatabase,
  asUser,
  demoUsers,
} from "../scripts/local-database.mjs";
const domain = { deriveOperationTask, operationDeliveryPresentation },
  cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} };
  cache.set(file, module);
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  }).outputText;
  new Function("require", "module", "exports", js)(
    (name) =>
      name === "@4pack/domain"
        ? domain
        : load(path.resolve(path.dirname(file), name + ".ts")),
    module,
    module.exports,
  );
  return module.exports;
}
const { statusTone } = load("apps/web/src/features/operator/status-tone.ts"),
  { operationListRows } = load(
    "apps/web/src/features/operator/operation-list-model.ts",
  ),
  { netCollections } = load(
    "apps/web/src/features/operator/workbench-state.ts",
  ),
  { placeLabel } = load("apps/web/src/features/operator/role-terms.ts");
const base = () => ({
  operations: [
    {
      id: "op",
      public_code: "OP-QA",
      cargo_id: "cargo",
      accepted_offer_id: "offer",
      phase: "completed",
      workflow_version: "mvp_delivery_v1",
      contract_currency: "ARS",
    },
  ],
  cargos: [
    {
      id: "cargo",
      title: "Operador Ñandú, título del usuario",
      origin: "Shenzhen, China",
      destination: "Retiro en el deposito del operador en Argentina",
    },
  ],
  offers: [
    {
      id: "offer",
      total_usd: 125000,
      payment_currency: "ARS",
      estimated_days: 15,
    },
  ],
  destinationAgreements: [
    {
      operation_id: "op",
      content: {
        agreed_mode: "home",
        delivery_address: { city: "Córdoba", province: "Córdoba" },
      },
    },
  ],
  events: [],
  contracts: [{ operation_id: "op", content: null }],
  documents: [],
  tickets: [],
  payments: [{ operation_id: "op", status: "approved" }],
  guarantees: [
    {
      operation_id: "op",
      currency: "ARS",
      amount_usd: 125000,
      commission_usd: 3125,
      status: "released_simulated",
    },
  ],
  protection: [
    {
      operation_id: "op",
      state: "released_test",
      provider_payment_id: "synthetic",
      amount: 125000,
      commission: 3125,
    },
  ],
  movements: [
    { operation_id: "op", kind: "release", currency: "ARS", amount: 121875 },
  ],
});
test("colores de ofertas, vencidos y estados desconocidos son estables", () => {
  for (const [s, c] of [
    ["submitted", "blue"],
    ["under_review", "amber"],
    ["awarded", "green"],
    ["rejected", "red"],
    ["expired", "grey"],
    ["closed", "grey"],
    ["cancelled", "grey"],
    ["unknown", ""],
  ])
    assert.equal(statusTone(s), c);
});
test("ficha usa destino acordado, conserva título y monto y tolera contrato/hito nulo", () => {
  const d = base(),
    before = JSON.stringify(d),
    r = operationListRows(d)[0];
  assert.match(r.destination, /Envío a domicilio.*Córdoba/);
  assert.equal(r.title, d.cargos[0].title);
  assert.equal(r.amount, 125000);
  assert.equal(r.last, null);
  assert.equal(r.paymentApproved, true);
  assert.equal(JSON.stringify(d), before);
});
test("no se atribuye aduana sin un hito que lo acredite", () => {
  const d = base();
  d.operations[0].phase = "in_progress";
  assert.equal(operationListRows(d)[0].stage, "Servicio en curso");
  d.events = [
    {
      operation_id: "op",
      event_type: "Aduana",
      title: "Ingreso a aduana",
      occurred_at: "2026-11-21T10:00:00Z",
      location: null,
    },
  ];
  const r = operationListRows(d)[0];
  assert.equal(r.stage, "En aduana");
  assert.equal(r.last.at, "2026-11-21T10:00:00Z");
  assert.equal(r.last.location, null);
});
test("cobro normal y revisión usan netos registrados, nunca el bruto como disponible", () => {
  const d = base();
  assert.equal(netCollections(d).available, 121875);
  d.protection[0].state = "in_review";
  d.tickets = [{ operation_id: "op", status: "open" }];
  const n = netCollections(d);
  assert.equal(n.available, 0);
  assert.equal(n.inReview, 121875);
  assert.equal(n.reviewCount, 1);
});
test("terminología de retiro cambia solo el fragmento del sistema, no los nombres", () => {
  assert.equal(
    placeLabel("China → Retiro en el deposito del operador en Argentina"),
    "China → Retiro en el punto del agente de carga en Argentina",
  );
  assert.equal(
    placeLabel("Depósito Operador Ñandú"),
    "Depósito Operador Ñandú",
  );
});
test("admin_workbench en fixture histórica conserva restricción administrativa y no crea reservas", async () => {
  const db = await createLocalDatabase();
  await (
    await import("../apps/web/src/features/operator/demo-runtime.mjs")
  ).ensureAdminWorkbench(db);
  try {
    const before = (
      await db.query(
        "select count(*) n from public.operation_capacity_reservations",
      )
    ).rows[0].n;
    for (const who of ["operator", "importer"])
      await assert.rejects(
        asUser(db, demoUsers[who], "select public.admin_workbench()"),
        /Acceso administrativo/,
      );
    const r = await asUser(
      db,
      demoUsers.admin,
      "select public.admin_workbench() data",
    );
    assert.equal(r.rows[0].data.actor, demoUsers.admin);
    assert.ok(r.rows[0].data.operations.length > 0);
    assert.equal(
      (
        await db.query(
          "select count(*) n from public.operation_capacity_reservations",
        )
      ).rows[0].n,
      before,
    );
    await assert.rejects(
      db.exec("set role anon;select public.admin_workbench()"),
      /permission denied/,
    );
  } finally {
    await db.close();
  }
});

test("revisión sin reclamo o con reclamo resuelto no se etiqueta como reclamo abierto", () => {
  const { reviewedClaimOperations } = load(
    "apps/web/src/features/operator/collection-review.ts",
  );
  const d = base();
  d.protection[0].state = "in_review";
  assert.equal(reviewedClaimOperations(d).size, 0);
  d.tickets = [{ operation_id: "op", status: "open" }];
  assert.equal(reviewedClaimOperations(d).has("op"), true);
  d.tickets[0].status = "resolved";
  assert.equal(reviewedClaimOperations(d).size, 0);
});
