import { PGlite } from "@electric-sql/pglite";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import assets from "./demo-sql.json" with { type: "json" };
import capitalAssets from "./capital-sql.json" with { type: "json" };
import { companyFixturePdf } from "./company-fixture.mjs";
import { isDemoEnabled } from "./demo-environment.mjs";
export const demoUsers = {
  multirole: "a0000000-0000-0000-0000-000000000007",
  operator: "a0000000-0000-0000-0000-000000000001",
  importer: "a0000000-0000-0000-0000-000000000002",
  admin: "a0000000-0000-0000-0000-000000000003",
  competitor: "a0000000-0000-0000-0000-000000000004",
  pending: "a0000000-0000-0000-0000-000000000005",
  suspended: "a0000000-0000-0000-0000-000000000006",
};
export const demoSchemaVersion = createHash("sha256")
  .update(JSON.stringify(assets.migrations))
  .update(JSON.stringify(capitalAssets))
  .update(assets.admin_compat??"")
  .digest("hex");
export async function ensureAdminWorkbench(db){
 if(!(await db.query("select to_regprocedure('public.admin_workbench()') f")).rows[0].f)await db.exec(assets.admin_compat);
}
async function applyCapitalSchema(db, directory) {
  if (process.env.FOURPACK_CAPITAL_ADMIN !== "1") return;
  for (const [name, sql] of Object.entries(capitalAssets)) {
    if (
      !(
        await db.query(
          "select name from public.local_demo_versions where name=$1",
          [name],
        )
      ).rows.length
    ) {
      await db.exec(sql);
      await db.query(
        "insert into public.local_demo_versions(name,checksum)values($1,$2)",
        [name, createHash("sha256").update(sql).digest("hex")],
      );
    }
  }
  if (directory) {
    const folder = path.join(
      path.dirname(directory),
      "files",
      demoUsers.multirole,
    );
    await mkdir(folder, { recursive: true });
    await writeFile(
      path.join(folder, "credencial-ensayo.pdf"),
      companyFixturePdf(),
    );
    await db.exec(
      `insert into storage.objects(id,bucket_id,name,owner_id,metadata)values('f3000000-0000-0000-0000-000000000007','documents','${demoUsers.multirole}/credencial-ensayo.pdf','${demoUsers.multirole}','{"mimetype":"application/pdf"}') on conflict(id) do nothing;insert into public.document_objects(object_id,document_id,uploaded_by,storage_path)values('f3000000-0000-0000-0000-000000000007','f2000000-0000-0000-0000-000000000007','${demoUsers.multirole}','${demoUsers.multirole}/credencial-ensayo.pdf') on conflict(object_id) do nothing;`,
    );
  }
}
async function prepareHazmatFixtures(db, directory) {
  // Fictional legacy listings need trusted MSDS bytes under the new invariant.
  // This is only the local/demo adapter, never a production data migration.
  const bytes = Buffer.from(
    "%PDF-1.4\nMSDS ficticia 4PACK. Sin validez tecnica.\n%%EOF\n",
  );
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  for (const suffix of ["009477", "003104"]) {
    const cargoId = "b0000000-0000-0000-0000-000000" + suffix;
    const filename = "f1000000-0000-0000-0000-000000" + suffix + ".pdf";
    const storagePath = demoUsers.importer + "/" + filename;
    if (directory) {
      const folder = path.join(
        path.dirname(directory),
        "files",
        demoUsers.importer,
      );
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, filename), bytes);
    }
    await db.transaction(async (tx) => {
      if (
        !(
          await tx.query(
            "select id from storage.objects where bucket_id='documents' and name=$1",
            [storagePath],
          )
        ).rows.length
      )
        await tx.query(
          "insert into storage.objects(bucket_id,name,owner_id,metadata,user_metadata) values('documents',$1,$2,$3,$4)",
          [
            storagePath,
            demoUsers.importer,
            JSON.stringify({ size: bytes.length, mimetype: "application/pdf" }),
            JSON.stringify({ uploaded_by: demoUsers.importer, sha256 }),
          ],
        );
      await tx.query("select public.register_document_upload($1,$2::jsonb)", [
        demoUsers.importer,
        JSON.stringify({
          id: cargoId,
          target_type: "cargo",
          document_type: "MSDS",
          kind: "msds",
          storage_path: storagePath,
          sha256,
          original_name: "MSDS ficticia de ensayo.pdf",
          mime_type: "application/pdf",
          size_bytes: bytes.length,
        }),
      ]);
      await tx.query(
        "update public.cargo_requests set status='open' where id=$1 and status='draft'",
        [cargoId],
      );
    });
  }
}
export async function refreshLocalSchema(db) {
  if (!isDemoEnabled()) throw new Error("La demostración no está disponible.");
  if (
    process.env.FOURPACK_CAPITAL_ADMIN === "1" &&
    (await db.query("select to_regclass('public.capital_market_mutex') t"))
      .rows[0].t
  ) {
    await applyCapitalSchema(db);
    return;
  }
  // Older local databases predate the anon role; hosted Supabase already has it.
  await db.exec(
    "do $$ begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; end $$;",
  );
  for (const [name, sql] of Object.entries(assets.migrations)) {
    const checksum = createHash("sha256").update(sql).digest("hex");
    const applied = await db.query(
      "select checksum from public.local_demo_versions where name=$1",
      [name],
    );
    if (applied.rows.length === 0) {
      await db.exec(sql);
      await db.query(
        "insert into public.local_demo_versions(name,checksum) values($1,$2) on conflict(name) do update set checksum=excluded.checksum",
        [name, checksum],
      );
    }
  }
  await db.exec(assets.capacity_seed);
  await db.exec(assets.multirole_seed);
  // refreshLocalSchema receives the already-open database; fixture metadata is
  // idempotent. File bytes are created on the next adapter start.
  await prepareHazmatFixtures(db);
  await db.exec(assets.scenarios);
  await applyCapitalSchema(db);
  await ensureAdminWorkbench(db);
}

export async function createLocalDatabase(directory) {
  if (!isDemoEnabled())
    throw new Error(
      "La demostración sólo está disponible en desarrollo local o Vercel Preview.",
    );
  const db = new PGlite(directory);
  await db.waitReady;
  await db.exec(
    "do $$ begin if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if; end $$;",
  );
  if (
    (await db.query("select to_regclass('storage.objects') as name")).rows[0]
      .name
  )
    await db.exec(
      "alter table storage.objects add column if not exists metadata jsonb; alter table storage.objects add column if not exists user_metadata jsonb",
    );
  const initialized = await db.query(
    "select to_regclass('public.operator_profiles') as name",
  );
  if (
    process.env.FOURPACK_CAPITAL_ADMIN === "1" &&
    initialized.rows[0].name &&
    (await db.query("select to_regclass('public.capital_market_mutex') t"))
      .rows[0].t
  ) {
    await applyCapitalSchema(db, directory);
    return db;
  }
  if (!initialized.rows[0].name) {
    await db.exec(assets.bootstrap);
    for (const [file, source] of Object.entries(assets.migrations)) {
      if (file >= "0020") continue;
      try {
        await db.exec(
          source.replace(/create extension if not exists "pgcrypto";/i, ""),
        );
      } catch (error) {
        await db.close();
        throw new Error(file + ": " + error.message, { cause: error });
      }
    }
    await db.exec(assets.seed);
    for (const [file, source] of Object.entries(assets.migrations)) {
      if (file >= "0020") await db.exec(source);
    }
  }
  await db.exec(
    "create table if not exists public.local_demo_versions(name text primary key)",
  );
  await db.exec(
    "alter table public.local_demo_versions add column if not exists checksum text",
  );
  const versions = await db.query(
    "select name from public.local_demo_versions",
  );
  if (versions.rows.length === 0) {
    for (const name of Object.keys(assets.migrations).filter(
      (n) => !initialized.rows[0].name || n < "0013",
    ))
      await db.query(
        "insert into public.local_demo_versions(name,checksum) values($1,$2) on conflict do nothing",
        [
          name,
          createHash("sha256").update(assets.migrations[name]).digest("hex"),
        ],
      );
  }
  for (const [name, sql] of Object.entries(assets.migrations)) {
    const checksum = createHash("sha256").update(sql).digest("hex");
    const applied = await db.query(
      "select checksum from public.local_demo_versions where name=$1",
      [name],
    );
    if (applied.rows.length === 0) {
      await db.exec(sql);
      await db.query(
        "insert into public.local_demo_versions(name,checksum) values($1,$2) on conflict(name) do update set checksum=excluded.checksum",
        [name, checksum],
      );
    }
  }
  await db.exec(assets.capacity_seed);
  await db.exec(assets.multirole_seed);
  await prepareHazmatFixtures(db, directory);
  if (directory) {
    await db.exec(assets.scenarios);
    const samplePath = demoUsers.importer + "/msds-demostracion.pdf";
    if (
      (
        await db.query(
          "select id from public.documents where storage_path=$1",
          [samplePath],
        )
      ).rows.length === 0
    ) {
      const objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      ];
      const text =
        "BT /F1 20 Tf 50 760 Td (4PACK - Documento de demostracion) Tj 0 -35 Td /F1 12 Tf (MSDS de prueba. Sin validez tecnica ni regulatoria.) Tj ET";
      objects.push(
        "<< /Length " + text.length + " >>\nstream\n" + text + "\nendstream",
      );
      let pdf = "%PDF-1.4\n";
      const offsets = [0];
      for (let i = 0; i < objects.length; i++) {
        offsets.push(Buffer.byteLength(pdf));
        pdf += i + 1 + " 0 obj\n" + objects[i] + "\nendobj\n";
      }
      const xref = Buffer.byteLength(pdf);
      pdf +=
        "xref\n0 6\n0000000000 65535 f \n" +
        offsets
          .slice(1)
          .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
          .join("") +
        "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
        xref +
        "\n%%EOF";
      const folder = path.join(
        path.dirname(directory),
        "files",
        demoUsers.importer,
      );
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, "msds-demostracion.pdf"), pdf);
      await db.query(
        "insert into public.documents(id,cargo_id,uploaded_by,kind,document_type,storage_path,original_name,mime_type,size_bytes,validation_status) values('f0000000-0000-0000-0000-000000000001',$1,$2,'msds','MSDS',$3,'MSDS - demostración.pdf','application/pdf',$4,'approved')",
        [
          "b0000000-0000-0000-0000-000000009477",
          demoUsers.importer,
          samplePath,
          Buffer.byteLength(pdf),
        ],
      );
    }
  }

  await applyCapitalSchema(db, directory);
  if(directory)await ensureAdminWorkbench(db);
  return db;
}
export async function asUser(db, userId, query, params = []) {
  return db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [
      userId,
    ]);
    return tx.query(query, params);
  });
}
