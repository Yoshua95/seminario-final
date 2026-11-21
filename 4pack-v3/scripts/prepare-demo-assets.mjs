import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const migrations = {};
// Preserve the historical demo profile instead of silently upgrading saved
// demo evidence to the current candidate's payment and corridor migrations.
const profile=JSON.parse(await readFile(new URL('supabase/demo/schema-profile.json',root),'utf8'));
for (const name of [...profile.migrations].sort())
  migrations[name] = await readFile(
    new URL("supabase/migrations/" + name, root),
    "utf8",
  );
const assets = {
  admin_compat: await readFile(new URL("supabase/demo/admin-workbench-compat.sql",root),"utf8"),
  note: "Generated exclusively from the simulated seed and versioned schema. No environment files or local database contents.",
  bootstrap: await readFile(
    new URL("supabase/demo/bootstrap.sql", root),
    "utf8",
  ),
  migrations,
  multirole_seed: await readFile(new URL("supabase/demo/multirole-seed.sql",root),"utf8"),
  capacity_seed: await readFile(new URL("supabase/demo/stage2b-capacity-seed.sql",root),"utf8"),
  seed: await readFile(
    new URL("supabase/demo/operator-seed.sql", root),
    "utf8",
  ),
  scenarios: (await readFile(
    new URL("supabase/demo/operator-scenarios.sql", root),
    "utf8",
  )) + "\n" + await readFile(new URL("supabase/demo/stage2a-scenarios.sql",root),"utf8"),
};
const target = new URL("apps/web/src/features/operator/demo-sql.json", root);
const text = JSON.stringify(assets, null, 2) + "\n";
if ((await readFile(target, "utf8").catch(() => null)) !== text)
  await writeFile(target, text);
if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(
    "Esquema y semilla simulada empaquetados; no se incluyeron datos locales ni variables de entorno.",
  );
