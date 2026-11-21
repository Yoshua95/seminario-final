# Bloque 25 · Entrega Argentina y revisión antes del pago

**Entrega verificada en la candidata; pago de proveedor BLOQUEADO por configuración. No se acredita el MVP completo.** Fecha local 20/11/2026, America/Buenos_Aires. Rama codex/mvp-defense-close; partida c8d401fc2cba2ddb9a796001c4e6eb99c3a226b3, worktree aislado. Proyecto exclusivo khtfjogqvtjuxhmzkmue.

## Versiones y publicación

- Checkpoint funcional/APK: **57d4ce2b51834440093c364bea466048c9e1a498**.
- Web: correcciones 41e6de2159de1d49ac553af871d2a9901ec99b6a y **e2d8c28bc55c9d1d76badfcd67ea0ff0b0106b9e**. El código nativo no cambió desde 57d4ce2.
- Web candidata verificada desde sesiones limpias: https://4pack-candidata-mvp.vercel.app. Deployment READY **dpl_En1RX9RfeV3LieVvEgZWn4wA3ThH**, sourceCommit e2d8c28.
- APK **3.0.8 / versionCode 9**, com.yoshuachavez.fourpack.candidate, instalado como actualización -r en Pixel 7, usuario12. Metro apagado, sin listeners8081/8085. Se recuperó la sesión existente; no es ensayo de instalación limpia ni de dispositivo físico.
- APK local: apps/mobile/android/app/build/outputs/apk/release/app-release.apk. Tamaño60.864.876bytes; SHA-256 **2bae79a32149bee09ce4321362a7a7d857f990399cbe5796a2cec94a77af06d3**. ARM64+x86_64 completos. Escaneo del bundle APK real: 2.093.984bytes, sin los3 marcadores de fixtures visuales.
- **No push ni merge.** La rama contiene los informes del bloque24 que el usuario decidió conservar solo localmente. Informe, capturas, código nuevo y APK nuevo quedan locales en Git/archivos; la web se desplegó manualmente solo en candidata, excluyendo docs/ y evidencias mediante .vercelignore. No se publicó una release del APK3.0.8; la release anterior3.0.7 no representa este bloque.
- Defensa intacta: https://seminario-final-five.vercel.app, deployment **dpl_HyRbgPCKD2R4bCVUKAhUeYovnGUH**, sourceCommit **e3ed41606e20df02c96230a202a06ebfd9898918**. No se escribió en umiracgmhjglqoftoljn.

## Resultado de los recorridos solicitados

| Recorrido | Resultado | Evidencia real / límite |
|---|---|---|
| Publicar retiro sin domicilio | **PASS** | APK publica LC-10022 sin provincia, localidad, dirección ni CP; confirmación «Retiro en el depósito del operador en Argentina». Supabase guarda destination={delivery_mode:pickup}. Oferta de retiro100.000ARS muestra depósito Buenos Aires,CABA; no usa una ubicación del importador |
| Envío sin CP y luego correcto | **PASS** | Android rechaza CP ausente y publica LC-10024 al completarlo. API autenticada rechaza otro intento sin CP con P0001: «Completa un codigo postal valido para la entrega», sin crear carga. Los otros3 campos obligatorios tienen casos negativos PGlite y mensajes específicos |
| Córdoba frente a depósito CABA; pedir envío y revisar | **PASS hasta selección; pago BLOQUEADO** | Desde detalle Android de LC-10022 se envía domicilio una sola vez. Operador web recibe solo esa solicitud y cotiza adicional25.000ARS. Revisión2 total125.000ARS/plazo8días, leída en Android antes de aceptar |
| Operador sin Entrega nacional | **PASS** | Web cotiza retiro110.000ARS en LC-10026 y no ofrece opción home. API rechaza una cotización home de ese actor sin insertar oferta; error exacto abajo |
| Cambiar envío a retiro | **PASS** | En Android LC-10026 se completan los4 campos de domicilio, se vuelve a retiro y se ocultan. Helper de serialización probado excluye esos4 campos. Supabase confirma plan de retiro sin domicilio ni fila privada. No se capturó tráfico HTTP del dispositivo: se acredita UI, serialización del mismo helper y resultado persistido |
| Cargas/ofertas anteriores | **PASS** | APK3.0.8 abre LC-10004 y LC-10014 con sus importes/plazos. Web final abre LC-10004. Fingerprints de las10 cargas/9ofertas previas idénticos |
| Oferta, contrato y checkout mismo total | **PASS PGlite; NO PROBADO con proveedor** | Fixture local adjudica revisión y comprueba contrato, acuerdo y claim checkout por125.000ARS. La candidata real frena antes de crear operación por configuración MP ausente |
| Pago confirmado, persistencia y registro único | **NO PROBADO** | No hay configuración privada Mercado Pago ni operación creada. No se atribuye un pago real a la prueba local |
| Alternativa propuesta por operador sin domicilio | **PASS PGlite; UI parcialmente comprobada** | El botón se ve en la web; fixture crea awaiting_address sin cobrar/adjudicar y luego recibe datos. No se ejecutó una invitación adicional en la candidata real |
| Cancelar o rechazar solicitud y conservar retiro | **PASS PGlite; NO PROBADO en interfaces reales** | La tarifa anterior sigue vigente al cancelar/rechazar; sin cargo adicional |

## IDs de prueba

| Carga | UUID carga | UUID oferta | Importe / plazo |
|---|---|---|---|
| LC-10022 · B25 Retiro sin domicilio | eba7b61e-1b57-4c99-a78e-dd31f44fdda9 | 0866d16f-6543-40b2-a441-cc31530a4539 | Retiro100.000ARS /7días; ahora withdrawn, reemplazada |
| LC-10022 · revisión2 domicilio | misma carga | **9550ea6d-1a23-4f79-a8e4-1dbc55a2e190** | Importación100.000 + envío25.000 = **125.000ARS**,8días, submitted |
| LC-10024 · B25 Domicilio CP obligatorio | 7cb3ae4c-5ec0-473f-b844-6bd4a0697934 | 1f93a6ec-c9c7-4c6a-9717-cce2c39cefca | Importación120.000 + envío25.000 =145.000ARS,9días |
| LC-10026 · B25 Cambio domicilio a retiro | 337f7fa0-265b-4f1c-9139-33137c522094 | 40640011-b348-4d36-90e4-2a5860116445 | Retiro110.000ARS,8días |

Solicitud privada **0e4758e2-2d06-4573-967e-3f21df695299**: pending_quote al enviar desde Android, quoted tras la revisión web. Domicilio ficticio en Córdoba; depósito seleccionado Buenos Aires,CABA. No hay UUID de operación: **0 operaciones reales** antes y después. Todas las cargas del ensayo FOB USD1.100; contratos/ofertas nuevas ARS.

Cuentas existentes reutilizadas: importador18d2b021-5f3d-4a3a-b9f3-84a9bbb4add9; operador sin entrega34d24945-1509-4c62-a705-3bcdc18df463; operador con entrega c6df0c84-bfab-40e5-aaca-f458e3ec8d9a. Se declaró cobertura ficticia Córdoba en el depósito de este último mediante Perfil empresarial. Sin nuevas cuentas, resets de contraseñas ni cambios monetarios de Capacity.

## Lógica y archivos afectados

- **Publicación Android:** apps/mobile/features/importer/china-cargo-form.tsx y argentina-address-fields.tsx. Modalidad primero; un único bloque de domicilio; cuatro campos obligatorios para home. packages/domain/src/china-origin.mjs y .d.mts comparten validateArgentinaAddress y destinationPayload. Retiro serializa únicamente delivery_mode. Se conservan origen China, cantidades, MSDS y FOB USD.
- **Solicitud Android:** offer-delivery-request.tsx, views.tsx, lib/importer-flow.ts y lib/dashboard.ts. Acción antes de aceptar; provincia/localidad del depósito tomadas de la oferta. Pendiente deshabilita aceptar; una revisión retirada no se puede seleccionar como oferta vigente. El importador carga su domicilio privado; no queda en el catálogo general.
- **Web:** delivery-actions.ts y delivery-request-panel.tsx; data.ts/types.ts cargan solo solicitudes RLS del actor; offers-list.tsx conecta con revisión existente. quote-composer.tsx: una tarifa en retiro, dos conceptos y total calculado en home, cobertura/confirmación obligatorias y conservación de dirección/modalidad al reabrir la revisión. offer-detail.tsx muestra localidad del depósito. actions.ts transporta delivery_request_id.
- **Servidor:** supabase/migrations/20261121002355_argentina_delivery_requests.sql. Nuevas cargo_delivery_addresses y offer_delivery_requests con RLS, RPC offer_delivery_command y operator_cargo_delivery_address. quote_command reutiliza revisión sellada con replaces_offer_id; calcula total, valida domicilio/habilitación/cobertura/consentimiento y vincula solicitud+revisión en una transacción. assert_delivery_offer_current protege award_offer y award_offer_for_test_checkout contra solicitudes pendientes, reemplazos e importes incoherentes. publish_cargo vuelve a validar domicilio antes de publicar.
- **Build:** app.json/package.json3.0.8, Android versionCode9 y package-lock sincronizados. Sin instalar/actualizar dependencias. Tests nuevos delivery-negotiation.test.mjs, script test:delivery-negotiation.

## Estados, permisos e idempotencia

Solicitar envío conserva precio/status de la oferta original; no crea operación ni pago. Estado awaiting_address para invitación de operador; pending_quote tras datos válidos del importador; quoted al guardar la revisión. Cancelar/rechazar habilita seguir con el retiro original. Solo el importador propietario y el operador de esa oferta ven la solicitud completa; otro operador obtiene cero filas. Un operador sin habilitación tampoco puede consultar el domicilio inicial de home.

El domicilio inicial nuevo se guarda en tabla privada, no en origin_plan público; provincia/localidad aproximadas sí permanecen para coordinar. RPC de consulta del domicilio inicial requiere operador aprobado, elegibilidad y Entrega nacional, y se invoca al abrir la cotización de envío. Los origin_plan históricos se conservaron byte a byte: no se hizo backfill ni se acredita aislamiento retroactivo de todos los domicilios anteriores.

Retiro=import_fee. Home=import_fee+delivery_fee; precio enviado incoherente se rechaza y el valor canónico se calcula en SQL. Operaciones aceptadas conservan snapshots, sin reescritura. En el ensayo, repetir los3 envíos de oferta y la revisión devolvió los mismos IDs; siguen siendo3ofertas iniciales +1revisión. No se verificó deduplicación de un pago real porque no hubo pago.

Errores reales observados:

- Solicitud pendiente al intentar aceptar retiro: **P0001 «Solicitud de envio pendiente: espera la respuesta o cancela para aceptar retiro»**.
- Oferta anterior tras la revisión: **P0001 «Esta cotizacion fue reemplazada; actualiza y revisa la nueva modalidad e importe»**.
- Operador sin habilitación ofreciendo home: **P0001 «No puedes ofrecer domicilio para esta direccion: verifica habilitacion, cobertura y confirmacion; puedes cotizar retiro»**, sin fila nueva.
- Nueva revisión válida al aceptar desde Android/API: **P0001 «Pago de prueba no disponible; la oferta no fue adjudicada»**.

## Migración, datos y seguridad

Aplicada una vez únicamente en khtfjogqvtjuxhmzkmue: **20261121002355_argentina_delivery_requests**. SHA-256 SQL **045bc2383744f56aa3ae1ee967b6f67aa58ba53f161904ea0130f4c1e41ca98c**. CLI generó inicialmente20261121001221; el conector asignó20261121002355 al aplicar y se alineó el nombre local. Los nombres usan UTC; la fecha de trabajo Argentina sigue20/11. No se reparó historial previo ni se repitió DDL del bloque24.

Pre/post DDL:10cargas,9ofertas,0operaciones,4Auth, fingerprints idénticos. Tras ensayo:13cargas,13ofertas,0operaciones,4Auth;1domicilio privado inicial y1solicitud quoted. Los registros previos excluyendo las3cargas nuevas mantienen:

- Cargo fingerprint **bb0e9ad6295bec5360e4be6c078d9264**.
- Oferta fingerprint **2a4a766c06c93b5b686e37d4099d51a6**.

Fórmula: md5(string_agg(to_jsonb(fila)::text,'' order by id)). Ambas tablas nuevas RLS=true, anon sin SELECT y authenticated sin INSERT/UPDATE/DELETE directo. Cero SECURITY DEFINER ejecutables por anon. RPC nuevos tienen rol, actor, propietario y search_path fijo. Evidencia: final-sql.json y api-checks.json.

Advisors de seguridad ejecutado: avisos de funciones SECURITY DEFINER para authenticated (RPC intencionales, revisadas mediante pruebas de roles), tablas internas con RLS sin políticas (denegación intencional),3funciones anteriores con search_path mutable y protección de contraseñas filtradas deshabilitada. Estos avisos anteriores no se corrigieron como parte del bloque; no se declara el proyecto libre de advertencias de seguridad.

## Pruebas y compilación

| Comando ejecutado | Resultado | Pruebas |
|---|---|---:|
| npm.cmd run test:domain | PASS |12|
| npm.cmd run test:mvp | PASS |45|
| npm.cmd run test:payments | PASS |43|
| npm.cmd run test:hazmat | PASS |13|
| npm.cmd run test:mobile:importer | PASS |4|
| npm.cmd run test:mobile:visual | PASS |2|
| npm.cmd run test:origin-delivery | PASS histórico B24 |9|
| node --test tests/china-origin.test.mjs | PASS histórico B23 |8|
| npm.cmd run test:delivery-negotiation | PASS nuevo PGlite |7|
| npm.cmd run typecheck | PASS tres workspaces |—|
| npm.cmd run lint | PASS sin autofix |—|
| npm.cmd run build:web | PASS; Vercel final e2d8c28 también READY |—|

**143 pruebas automatizadas distintas PASS.** No se ejecutó npm test global ni se certifica CI/Preview completo. Los9 tests B24 se fijaron a su esquema histórico; la suite nueva crea datos B24 antes de la migración y prueba su compatibilidad después.

Desde apps/mobile/android, ANDROID_HOME del SDK local y NODE_ENV=production:

```powershell
.\gradlew.bat :app:createBundleReleaseJsAndAssets --rerun-tasks --init-script ../../../scripts/android-release.init.gradle --no-daemon --max-workers=2
$nativeDir=Join-Path $env:TEMP '4pack-b24-native'
.\gradlew.bat :app:assembleRelease --init-script ../../../scripts/android-release.init.gradle "-PfourpackNativeDir=$nativeDir" --no-daemon --max-workers=2
```

Bundle PASS1m10s; assemble PASS1m1s. Se reutiliza staging CMake corto del bloque24. Advertencias Gradle de APIs deprecadas; no impiden el build. Instalación adb install -r --user12 sobre candidato; defensa no reinstalada. Las automatizaciones de navegador y ADB quedan en la carpeta local ignorada .4pack-demo/block25; sus resultados sanitizados se adjuntan en evidencia. No incluyen credenciales.

Incidencias corregidas durante el ensayo: fallo transitorio de Auth en etapa user recuperado con Reintentar; runner nativo tocaba la etiqueta en vez del EditText y no creó solicitud, se corrigió y se repitió; tras guardar la revisión el drawer anterior seguía abierto y bloqueó el clic del runner sobre otra fila, se cerró y se verificó la revisión existente sin reenviarla. Se comprobó Escape y retorno de foco. Dos errores iniciales de consultas de test (nombre de tabla/columna) se corrigieron antes del resultado final. Se ajustó el tipo de dirección histórica parcial y pasó typecheck. No se presentan esos intentos fallidos como pruebas aprobadas.

## Bloqueo de pago y próximo paso

Al principio y al cierre, presencia de secretos MP_TEST_* vacía; mp_test_settings.enabled=false. No se solicitó ni leyó un token privado, no se habilitaron flags, no se desplegaron funciones de pagos y no se usaron fondos reales. Primer corte reproducible: abrir LC-10022 en APK3.0.8, elegir revisión vigente125.000ARS → Aceptar oferta y pagar → confirmar: error de pago no disponible, sin crear operación.

Para completar: Work debe configurar por canal privado el vendedor/comprador de prueba, retorno HTTPS y función del entorno candidato siguiendo el procedimiento existente, y coordinar habilitación temporal. Reutilizar revisión9550ea6d-1a23-4f79-a8e4-1dbc55a2e190, sin recrear carga/oferta. Verificar proveedor desde backend, operación/importe ARS idénticos web/Android, reabrir APK y reintentar conciliación sin duplicado; apagar flags al terminar. Entrega final, cierre y liberación Capacity todavía no se acreditan en una operación real de este bloque.

## Evidencia para la planilla

| Entregable | Evidencia disponible | URL pública verificada |
|---|---|---|
| Web candidata e2d8c28 | Mis ofertas, solicitud y revisión de entrega | https://4pack-candidata-mvp.vercel.app |
| APK3.0.8 | instalado, Metro apagado, hash verificado | Pendiente de publicación; archivo local indicado arriba |
| Código correspondiente | commits locales57d4ce2/41e6de2/e2d8c28 | Pendiente de publicación; no push para conservar documentación local |
| Informe y capturas | evidencia y manifest SHA256 local | Solo local por preferencia del usuario |

Capturas: [retiro sin domicilio](evidencia/pickup-revision.png), [CP obligatorio](evidencia/home-cp-obligatorio.png), [cambio a retiro](evidencia/switch-revision.png), [depósito CABA en Android](evidencia/pickup-depot-android.png), [solicitud pendiente](evidencia/delivery-request-pending-android.png), [solicitud recibida web](evidencia/request-received-web.png), [revisión web](evidencia/delivery-revised-my-offers-web.png), [revisión Android](evidencia/delivery-revision-android.png), [bloqueo de pago](evidencia/delivery-revision-payment-blocked-android.png), [histórico Android](evidencia/android-read-LC-10004.png). Evidencia y logs normalizados en evidencia/; hashes en manifest.json.

Cambios ajenos preservados: apps/web/tsconfig.json, docs/informes/bloque-18-candidata-mp/informe.md y supabase/.temp/. No se leyó ni modificó el archivo privado de accesos del profesor. Informe y capturas del bloque24 permanecen solo locales.
