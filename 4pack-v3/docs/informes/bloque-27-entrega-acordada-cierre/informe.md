# Bloque 27 · Entrega acordada y cierre de OP-1002

Fecha: 2026-11-21, America/Buenos_Aires. Rama: `codex/mvp-defense-close`.

- Partida: `e05087149d69f6460ffd657eef61d1dad0ecaa70` (informe del bloque 26).
- Código de esta corrección: `7bcb9cf5c7cc3758f294d577624645d3dbe13c61`.
- Entorno único de escritura: candidata Supabase `khtfjogqvtjuxhmzkmue` y web candidata. La defensa quedó intacta.
- Resultado: **PASS** para presentación, navegación, entrega confirmada y liberación en el libro de prueba. No hubo nuevo checkout ni nuevo pago.

## 1. Causa y corrección

Seguimiento formaba la ruta con `cargo.origin` y `cargo.destination`. LC-10022 nació con retiro, pero la oferta aceptada acordó domicilio en Córdoba. El encabezado web, el listado, el contrato y Cobros también usaban el destino original.

Se agregó un formateador compartido de presentación que prioriza `destinationAgreement.agreed_mode`: domicilio usa `delivery_address`; retiro usa el depósito del acuerdo. Si no existe acuerdo, conserva exactamente la ruta histórica. Un acuerdo incompleto no inventa destino. Android carga también el acuerdo al listar operaciones. No se modificaron las reglas de adjudicación, cobro o transición.

Archivos relevantes:

| Archivo / símbolo | Cambio |
|---|---|
| `packages/domain/src/delivery-presentation.mjs:5`, `.d.mts`, `index.ts` | `operationDeliveryPresentation`, contrato de tipos y exportación |
| `apps/mobile/lib/dashboard.ts:208`, `:477` | Ruta de listado y detalle desde el acuerdo |
| `apps/mobile/features/importer/views.tsx:704` | Modalidad acordada en el encabezado de Seguimiento |
| `apps/web/src/features/operator/delivery-presentation.ts` | Adaptación del Snapshot web |
| `operation-row.tsx:32`, `panel.tsx:500`, `:753`, `:1222`, `collections.tsx:108` | Listado, detalle, contrato, historial y Cobros coherentes |
| `tests/delivery-presentation.test.mjs`, `package.json` | Tres regresiones y comando de prueba |
| Configuración mobile, Gradle y lockfile | Versión candidata 3.0.10 / código 11 |

La comparación de hashes antes/después de cambiar únicamente la presentación confirmó que operación, carga, oferta, contrato, acuerdo, checkout y pago estaban intactos. Luego se ejecutaron las transiciones legítimas del ensayo. Al cierre, acuerdo, contrato, oferta, checkout y pago permanecen idénticos. La carga cambió legítimamente a entregada por la confirmación, no para corregir el texto. Ver [invariantes](evidencia/invariants.json).

## 2. Versión comprobada

- Web: <https://4pack-candidata-mvp.vercel.app/operador/operaciones/03df5eb0-78d5-41f9-9617-67d3bab0f7df> (requiere cuenta operadora participante).
- Despliegue candidato: `dpl_HTbfxeUMNGDcYbjnsLenqfrDi9KN`, READY, metadata `sourceCommit=7bcb9cf5c7cc3758f294d577624645d3dbe13c61`.
- Android: **3.0.10, versionCode 11**, paquete `com.yoshuachavez.fourpack.candidate`, Pixel 7 `emulator-5554`, usuario 0, actualización con `install -r`, sin borrar datos ni sesión. ABIs arm64-v8a y x86_64.
- [APK local](<C:/Users/Asus Tuf/Documents/4PACK/4pack-v3/.4pack-demo/block27/4PACK-Candidata-3.0.10.apk>), 60.866.280 bytes.
- SHA-256: `2834cb0251cb6eb20eed94c52833890f5cf4a148d2959e32121e4ede24f658e9`.
- Metro apagado: sin listeners 8081/8085. Arranque, sesión recuperada, regreso a Inicio y reapertura comprobados antes y después del cierre; sin crash del proceso final.
- Defensa: `seminario-final-five.vercel.app` continúa en `dpl_HyRbgPCKD2R4bCVUKAhUeYovnGUH`, commit `e3ed41606e20df02c96230a202a06ebfd9898918`. [Consulta de despliegues](evidencia/deployments.json).

## 3. Registros reutilizados

| Registro | Identificador |
|---|---|
| OP-1002 | `03df5eb0-78d5-41f9-9617-67d3bab0f7df` |
| LC-10022 | `eba7b61e-1b57-4c99-a78e-dd31f44fdda9` |
| Oferta aceptada, revisión 2 | `9550ea6d-1a23-4f79-a8e4-1dbc55a2e190` |
| Pago existente | `189754176563`, approved, ARS 125.000 |
| Importador ficticio | `18d2b021-5f3d-4a3a-b9f3-84a9bbb4add9` |
| Operador de entregas ficticio | `c6df0c84-bfab-40e5-aaca-f458e3ec8d9a` |

Importación ARS 100.000 + envío ARS 25.000 = ARS 125.000. Domicilio ficticio: Córdoba, CP 5000. El título original «B25 Retiro sin domicilio» se conserva: es el nombre de la carga y no la modalidad acordada.

## 4. Recorrido observado

| Paso | Canal y rol | Resultado y evidencia |
|---|---|---|
| Acuerdo domiciliario y pago | APK importador y web operador | **PASS**: mismo UUID, domicilio en Córdoba, desglose y total ARS 125.000; approved persistido en backend |
| Volver a Inicio / reabrir | APK importador | **PASS**, sesión conservada y mismo proceso al volver; también después de completar |
| Retiro previo | APK importador, LC-10026 `337f7fa0-265b-4f1c-9139-33137c522094` | **PASS**: oferta ARS 110.000, retiro, depósito Buenos Aires/CABA, sin conversión a domicilio |
| Despacho al depósito chino | APK importador | **PASS**, acción Registrar envío al depósito; evento `china_dispatch` |
| Recepción en China | Web operador publicada | **PASS**, Confirmar recepción en China; `china_receipt`, 2 bultos, 20,5 kg, 0,45 m³ conservados |
| Packing list y factura | Selector nativo Android + gateway documental | **PASS**, dos PDFs ficticios, vinculados a OP-1002 y subidos por importador |
| Iniciar servicio | Web operador | **PASS**, confirmed → in_progress |
| Constancia de entrega | Web operador + gateway | **PASS**, PDF ficticio `B27-delivery.pdf`, tipo Constancia de entrega |
| Preparar entrega | Web operador | **PASS**, in_progress → awaiting_delivery_confirmation |
| Hito Entregada con evidencia | Web operador | **PASS** después de preparar entrega; fecha, responsable, ubicación y adjunto registrados |
| Confirmar recepción | APK importador | **PASS**, diálogo Confirmar entrega → Confirmar recepción; operación completed |
| Evaluación posterior | APK importador + consulta backend | **PASS**, una evaluación de 5 estrellas, ID `0062fde6-1e9b-4a5f-963a-43e3bd692e8a` |
| Liberación | Supabase + Cobros web + APK | **PASS**, `released_test`, garantía `released_simulated`, un movimiento `release` ARS 121.875 |
| Reintento de confirmación | API, misma sesión importadora y RPC normal | **PASS**, sin error, una confirmación, un movimiento, un checkout y un pago |
| Persistencia final | APK cerrado/reabierto, web y Supabase | **PASS**, Completada, Envío a domicilio, Pago de prueba aprobado y Liberado en prueba |

Todos los despachos, recepciones, documentos y entrega de esta sesión son **datos ficticios de demostración**, sin traslado real. Los tres documentos quedaron con validación `pending`; el flujo vigente permite usar documentos no rechazados. No se simuló una aprobación administrativa de su contenido.

## 5. Libro de prueba y límites de lo acreditado

Supabase confirmó ARS 125.000, comisión ARS 3.125 y neto ARS 121.875, con `released_at=2026-11-21T04:00:00.73837Z`. Cobros muestra «Disponible por operaciones completadas» ARS 121.875, «Saldo de prueba», pendiente ARS 0 y pago 189754176563. No acredita desembolso bancario, custodia ni liberación real de Mercado Pago por hitos.

La RPC `transition_operation(completed)` se repitió solo después de la confirmación UI: preservó una confirmación y el evento único `release:03df5eb0-78d5-41f9-9617-67d3bab0f7df`. Ver [control SQL final](evidencia/ledger-verified.json) y [reintento](evidencia/completion-retry.json).

No existe una fila de `operation_capacity_reservations` para OP-1002, confirmado con lectura administrativa además de la sesión importadora. No se inventó ni insertó una reserva para completar la evidencia. **Este caso no acredita reserva/liberación de Capacity**; requiere revisar el origen de esta operación y ensayar ese aspecto por separado. No bloqueó el cierre ni la liberación del libro de prueba solicitados.

La lectura histórica sin acuerdo quedó cubierta por prueba automatizada del respaldo exacto. No había otra operación de retiro disponible para ensayar un Seguimiento real de retiro: se verificó la oferta anterior en el APK y la composición de ruta de retiro mediante pruebas. No se creó otra operación ni pago para suplir esa ausencia.

## 6. Pruebas y compilaciones ejecutadas

Desde la raíz candidata, salvo Gradle desde `apps/mobile/android`:

| Comando | Resultado |
|---|---|
| `npm.cmd run test:delivery:presentation` | **3/3**, ~0,1 s |
| `npm.cmd run test:mobile:journey` | **6/6**, ~0,5 s |
| `npm.cmd run test:origin-delivery` | **9/9**, ~2 s, PGlite |
| `npm.cmd run test:delivery-negotiation` | **7/7**, ~1,9 s, PGlite |
| `npm.cmd run test:mvp` | **45/45**, ~2 s |
| `npm.cmd run typecheck` | **PASS**, mobile/web/domain, exit 0 |
| `npm.cmd run lint` | **PASS**, sin autofix, exit 0 |
| `npm.cmd run check:mobile:release` | **PASS**, fixtures visuales ausentes del bundle |
| `.\gradlew.bat :app:createBundleReleaseJsAndAssets --rerun-tasks --init-script ../../../scripts/android-release.init.gradle --no-daemon --max-workers=2` | **PASS**, 1 min 8 s |
| `.\gradlew.bat :app:assembleRelease --init-script ../../../scripts/android-release.init.gradle "-PfourpackNativeDir=$nativeDir" --no-daemon --max-workers=2` | **PASS**, ~1 min; `$nativeDir=Join-Path $env:TEMP '4pack-b24-native'` |
| Build web en Vercel candidato | **PASS**, READY; código y proyecto verificados por API de despliegues |

Total automatizado de las cinco suites: **70 pruebas, 0 fallidas**. Se generaron bundle, APK, logs, capturas y evidencia JSON local. Advertencia Gradle: APIs deprecadas incompatibles con Gradle 9; no impidió el build. No se ejecutó toda la batería del repositorio ni una prueba en dispositivo físico.

## 7. Errores observados y recuperación

- Intentar el hito Entregada mientras estaba En curso produjo el error visible **«Confirmá la entrega antes de registrar su comprobante»**. No se guardó ese hito. Se avanzó mediante la transición normal a Esperando confirmación de entrega y entonces se guardó la evidencia. No se desactivó la validación.
- El runner intentó inicialmente un tipo documental inexistente, «Comprobante de entrega»; se corrigió el selector del runner a **Constancia de entrega**, que ya existe en el producto. No requirió cambiar el backend.
- El runner de navegación buscó Inicio desde una oferta y después un botón Actualizar seguimiento que ya no correspondía al estado actualizado. Se recuperó reabriendo la candidata con su sesión intacta. No son fallos del guard ni nuevos cierres. Los recorridos finales de regreso y reapertura dieron PASS.
- No hay bloqueo pendiente para la entrega confirmada y la liberación del libro de prueba de OP-1002. Persisten los límites de evidencia de Capacity y Seguimiento histórico de retiro indicados arriba.

## 8. Seguridad, publicación y estado de trabajo

- `mp_test_settings.enabled=false` verificado por SQL; `MP_TEST_ENABLED=false` verificado por huella del secreto con CLI, sin imprimir su valor. Permanecieron apagados durante el ensayo.
- No se consultó de nuevo al proveedor ni se creó una preferencia: se reutilizó el pago ya aprobado y conciliado por el backend. Su registro completo permaneció idéntico.
- Sin migraciones ni despliegues Edge en este bloque. Sin escrituras en Supabase de defensa.
- Se actualizó únicamente la web candidata mediante despliegue manual; se excluyeron `docs/`, archivos de entorno y artefactos de la subida.
- Checkpoint de código local separado. **Sin push ni merge**. Informe, capturas y APK continúan locales; no se publicaron sin autorización.
- Preservados sin incorporar: `apps/web/tsconfig.json` generado/preexistente, `docs/informes/bloque-18-candidata-mp/informe.md` y `supabase/.temp/`.

## 9. Capturas y evidencia para la planilla

| Entregable | Evidencia disponible | URL pública verificada |
|---|---|---|
| Web candidata, detalle final | [Completada, domicilio y pago](evidencia/web-inspect.png) | [Operación](https://4pack-candidata-mvp.vercel.app/operador/operaciones/03df5eb0-78d5-41f9-9617-67d3bab0f7df), login de operador participante requerido |
| Cobros y liberación | [Saldo de prueba](evidencia/web-collections.png) | [Cobros](https://4pack-candidata-mvp.vercel.app/operador/billetera), login requerido |
| Android, encabezado corregido | [Seguimiento](evidencia/tracking-final-header.png) | pendiente de publicación |
| Android, cierre persistido | [Completada y Liberado en prueba](evidencia/tracking-final-approved.png) | pendiente de publicación |
| Regresión retiro | [LC-10026](evidencia/android-read-LC-10026.png) | pendiente de publicación |
| APK 3.0.10 / código 11 | Ruta y SHA-256 en sección 2 y manifiesto | pendiente de publicación |
| Código de este bloque | Commit local `7bcb9cf` y metadata del despliegue | pendiente de publicación en GitHub |
| Informe y evidencias | Este archivo y [manifest.json](manifest.json), SHA-256 por evidencia | pendiente de publicación |

Siguiente verificación independiente: revisar por qué OP-1002 no tiene reserva de Capacity y repetir ese circuito con una operación respaldada, sin modificar retroactivamente los datos de esta demostración. Mantener checkout apagado.
