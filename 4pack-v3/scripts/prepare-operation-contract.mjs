import { readFile, writeFile } from "node:fs/promises";
const root = new URL("../", import.meta.url);
const contract = JSON.parse(await readFile(new URL("packages/domain/src/operation-contract.json", root), "utf8"));
const file = new URL("supabase/migrations/0016_operation_contract.sql", root);
const source = await readFile(file, "utf8");
const generated = `-- BEGIN GENERATED CONTRACT\ncreate or replace function public.operation_contract() returns jsonb language sql immutable as $contract$ select '${JSON.stringify(contract)}'::jsonb $contract$;\n-- END GENERATED CONTRACT`;
const result = source.replace(/-- BEGIN GENERATED CONTRACT[\s\S]*?-- END GENERATED CONTRACT/, generated);
// Git may check SQL out with CRLF on Windows. Line endings do not change the
// contract, and checking must not rewrite an already applied migration.
const same = result.replaceAll("\r\n", "\n") === source.replaceAll("\r\n", "\n");
if (process.argv.includes("--check")) {
  if (!same) throw new Error("Contrato SQL desactualizado respecto al dominio");
} else if (!same) await writeFile(file, result);
