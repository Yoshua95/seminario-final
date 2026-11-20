# Bloque 24 · Origen, entrega y bandeja

**Resultado: PARCIAL. No listo para acreditar el recorrido completo ante el profesor.** Fecha: 20/11/2026, Argentina. Candidata exclusivamente: khtfjogqvtjuxhmzkmue. Los tres casos reales llegaron desde publicación Android hasta oferta web y selección en Android. La adjudicación devuelve P0001: **«Pago de prueba no disponible; la oferta no fue adjudicada»**. No se creó una operación incompleta ni se habilitó Mercado Pago para eludir ese control.

## Versión y alcance

- Rama: codex/mvp-defense-close. Partida: 4e305ffce5abcc9d0863c2d141de3e8c6c538f8d.
- Funcionalidad/APK: [1874a64](https://github.com/Yoshua95/seminario-final/commit/1874a64d7139430c5a3e995dee7fb516fe367d6c).
- Corrección web posterior, sin cambios nativos: [bce40e8](https://github.com/Yoshua95/seminario-final/commit/bce40e8a9cc83daf8866d6cb910e1af05a0e8500). Conserva campos al rechazar una acción de formulario y agrega test:origin-delivery.
- Web publicada: https://4pack-candidata-mvp.vercel.app · Vercel dpl_13NqYLxAYHHdhReFfc4aGuGyqNZv, READY, sourceCommit bce40e8a9cc83daf8866d6cb910e1af05a0e8500.
- Defensa intacta: https://seminario-final-five.vercel.app · dpl_HyRbgPCKD2R4bCVUKAhUeYovnGUH · e3ed41606e20df02c96230a202a06ebfd9898918. No se escribió en su Supabase umiracgmhjglqoftoljn.
- No merge a main. No funciones Edge nuevas en este bloque. Checkpoint de documentación posterior: consultar el commit de esta carpeta; no cambia el código de web/APK identificado arriba.

## Cambios y decisiones

1. **China solo recepción.** Cuatro remitentes: agente/depósito, proveedor particular, tienda/plataforma y otro. Dirección de origen obligatoria, Unicode sin transliteración. Países CN → AR fijados en servidor; localidad se conserva para coordinación. Se elimina retiro de los formularios nuevos y el backend rechaza origin_pickup/pickup_included. Los planes históricos siguen legibles.
2. **Declarados obligatorios.** Peso kg y volumen m³ visibles, positivos y editables; coma/punto. Calculadora por dimensiones opcional con confirmación explícita; desaparecen estimación y verificación al recibir en el flujo nuevo. La recepción v2 registra un hito con los declarados; no vuelve a medir ni libera Capacity por sí sola.
3. **Argentina acordada.** Depósitos propios activos de Argentina, dirección y cobertura por provincia. Para domicilio hacen falta habilitación entrega nacional, cobertura y confirmación de la dirección. La oferta guarda tarifa de importación + envío = total ARS. Sin ese servicio se permite ofrecer retiro, explicando la diferencia; Android y RPC exigen aceptación explícita del importador. El acuerdo y las direcciones se congelan al adjudicar, sin filtrar direcciones completas antes.
4. **Bandeja por actor.** operator_available_cargos excluye cargas con cualquier oferta previa del operador actual. Una oferta de otro operador no las oculta. La UI navega a Mis ofertas solo tras confirmación del servidor. Rechazo conserva carga, contador y valores editados.
5. **Copia real.** AddressCopy escribe y vuelve a leer Clipboard; solo muestra «Dirección copiada y verificada» si coincide exactamente. Helper de UiAutomation aislado del APK comercial usado para escribir Unicode; no sustituye Auth ni backend.

## Archivos y símbolos

| Área | Archivos / símbolos relevantes |
|---|---|
| Base | supabase/migrations/20261120223102_origin_receiving_argentina_delivery.sql: origin_positive_decimal, prepare_cargo_publication, quote_command, operator_available_cargos, award_offer_for_test_checkout, award_offer, confirm_china_receipt |
| Modelo | packages/domain/src/china-origin.mjs y china-origin.d.mts: plan v2, cantidades y remitentes |
| Android publicación | apps/mobile/features/importer/china-cargo-form.tsx: pasos origen/carga/destino, revisión y validación |
| Android oferta y acuerdo | apps/mobile/features/importer/views.tsx, argentina-delivery.tsx, address-copy.tsx, china-operation.tsx; app/cargo/[cargoId].tsx; lib/dashboard.ts, importer-flow.ts |
| Web | apps/web/src/features/operator/argentina-depots.tsx, company-profile.tsx, china-panels.tsx, china-actions.ts, quote-composer.tsx, actions.ts, data.ts, panel.tsx, offers-list.tsx, offer-detail.tsx, forms.tsx, types.ts |
| Build | apps/mobile/app.json, package.json, android/app/build.gradle, android/gradle.properties; scripts/android-release.init.gradle; package-lock.json |
| Regresión | tests/origin-destination.test.mjs (9); tests/china-origin.test.mjs (8 históricos); package.json |

Inventario exacto: git show --stat 1874a64 y git show --stat bce40e8. Esos commits contienen el parche reproducible.

## Datos reales del ensayo

Importador existente 18d2b021-5f3d-4a3a-b9f3-84a9bbb4add9. Operador sin entrega nacional 34d24945-1509-4c62-a705-3bcdc18df463. Cuenta adicional autorizada operador.entregas.candidata@4pack.demo: c6df0c84-bfab-40e5-aaca-f458e3ec8d9a, creada una sola vez, aprobada desde la web administrativa con transporte internacional/entrega nacional y datos ficticios. No se restablecieron contraseñas de otras cuentas. Credenciales fuera de Git y del informe.

| Caso | UUID carga | UUID oferta | Importe / plazo | Resultado real |
|---|---|---|---|---|
| LC-10014 · Agente → retiro | 9c66a250-8e91-47ac-bcf3-2fc63667a8ac | 5275843e-4af2-43ae-98a3-bba1548e4db8 | 110.000 ARS · 7 días | PASS publicación, oferta y lectura; BLOQUEADO al adjudicar |
| LC-10016 · Proveedor → domicilio | 0c52c582-9c14-4642-8e33-ded6e3339059 | f24bac2a-4b8a-4e17-93bd-6cbd065904b3 | 135.000 ARS · 9 días | PASS publicación, oferta y lectura; BLOQUEADO al adjudicar |
| LC-10018 · Tienda → solo retiro ante domicilio | 2902ed77-a288-4f33-b0fa-b2fc7dd82f8a | 864afb35-04bd-4ef0-a812-915bd8b7e801 | 115.000 ARS · 8 días | PASS publicación, oferta y lectura; BLOQUEADO al adjudicar |

Todos FOB USD 1.100 y dos bultos. Cantidades: LC-10014 20,50 kg/0,450 m³; LC-10016 25,50 kg/0,650 m³; LC-10018 30 kg/0,750 m³. LC-10016: importación ARS120.000 + domicilio ARS15.000 = ARS135.000. LC-10018: pedido de domicilio; acuerdo ofertado solo retiro, importación ARS115.000/envío0.

## Criterios: interfaces reales frente a API/PGlite

| Criterio | Resultado y entorno |
|---|---|
| Agente, proveedor y tienda | PASS: publicación instalada Android, lectura Supabase, cotización web publicada |
| Otro remitente | PASS automatizado PGlite/dominio; NO PROBADO en pantalla Android en este bloque |
| Chino/latino/mixto, tildes | PASS Android entrada, persistencia Supabase, lectura y copia exacta nativa. Agente: 深圳市 Futian · Depósito Ñandú, José 12; proveedor: Calle del Proveedor José 12, Cantón; tienda: 深圳市南山区科技路12号 |
| Peso/volumen obligatorios | PASS Android bloquea vacíos; ingreso coma/punto y lectura numérica real; PGlite rechaza negativos/ausentes |
| Retiro en origen | PASS backend real rechaza publicación y oferta; web muestra error y conserva formulario/carga. Opciones retiradas de UI nueva |
| Retiro Argentina | PASS solicitud, oferta, importe/plazo idénticos web/APK/Supabase. Dirección acordada postadjudicación: NO PROBADO real |
| Domicilio y tarifas | PASS 120.000 + 15.000 =135.000 visibles en web y APK; total backend. Uso del mismo total en checkout: PASS PGlite; NO PROBADO proveedor real |
| Solo retiro frente a domicilio | PASS oferta permitida sin habilitación domestic_delivery; condición visible y RPC rechaza si falta consentimiento. Ver evidencia Android para botón deshabilitado y aceptación explícita |
| Bandeja y contador | PASS con dos operadores reales: agente 2→1 y otro7→7; proveedor7→6 y otro1→1; tienda2→1 y otro7→7. Solo desaparece del actor que cotizó |
| Mis ofertas y reintento | PASS 1 oferta por caso, misma moneda/importe/plazo en Android; reejecutar quote_command con la misma clave devuelve mismo ID sin duplicar |
| Acceso horizontal | PASS API de sesiones reales: otro operador no lee oferta competidora; importador no lee tablas privadas de direcciones preadjudicación; RLS y ausencia de escrituras directas verificadas |
| Adjudicar, Capacity y pago | BLOQUEADO en los tres casos: P0001, «Pago de prueba no disponible; la oferta no fue adjudicada». Cero operaciones, acuerdos y consentimientos parciales |
| Dirección copiable del depósito chino, despacho y recepción | Implementado y PASS PGlite; NO PROBADO de punta a punta en backend real porque no existe operación adjudicada |
| Entrega final Argentina, cierre y liberación | NO PROBADO en interfaces reales en este bloque. No confundir recepción China con entrega final |
| LC-10004 | PASS lectura de oferta histórica ARS135.000 en Mis ofertas web publicada; no se reenvió ni modificó |
| Dispositivo físico | NO PROBADO. Emulador Pixel7 usuario12, release instalado, Metro apagado |

## Migración y conservación

Aplicada **una vez** en la candidata: 20261120223102_origin_receiving_argentina_delivery.sql. SHA-256: 6171d1dd1b70e65ce1703b5490160cb59fc5500508f1c996e2011ea2e13e5e0a. CLI generó inicialmente 20261120220613; el conector asignó 20261120223102 al aplicar y se alineó el archivo local. No se reparó ni reescribió historial remoto. **No volver a aplicar**.

Antes/después inmediato del DDL: 6 cargas, 5 ofertas, 0 operaciones y4 Auth, fingerprints idénticos (manifest). Tras el ensayo: 9 cargas, 8 ofertas,0 operaciones y4 Auth; las6 cargas/5 ofertas anteriores permanecen, incluido Prueba9. Nuevas: exactamente3 cargas/3 ofertas. Cero filas en offer_destination_acceptances y operation_destination_terms tras los rechazos.

Las cuatro tablas nuevas tienen RLS. anon sin SELECT; authenticated sin INSERT/UPDATE/DELETE directo. Consultas privadas pasan por RPC con rol/propietario y participación. Nuevos grants internos revocados; cero funciones SECURITY DEFINER ejecutables por anon en public. No ampliar permisos para sortear errores. Evidencia de consultas finales: evidencia/final-sql.json.

## Pruebas ejecutadas

Comandos desde raíz del monorepo candidato; logs en evidencia/*.txt, normalizados en saltos de línea/espacios finales y con rutas locales de build abreviadas. El manifest verifica los archivos de evidencia publicados. No se ejecutó npm test global ni se certifica CI/Preview completo.

| Comando | Resultado | Cantidad |
|---|---|---:|
| npm.cmd run test:domain | PASS |12|
| npm.cmd run test:mvp | PASS |45|
| npm.cmd run test:payments | PASS |43|
| npm.cmd run test:hazmat | PASS |13|
| npm.cmd run test:mobile:importer | PASS |4|
| npm.cmd run test:mobile:visual | PASS |2|
| node --test tests/china-origin.test.mjs | PASS histórico B23 |8|
| npm.cmd run test:origin-delivery | PASS PGlite |9|
| npm.cmd run typecheck | PASS tres workspaces |—|
| npm.cmd run lint | PASS sin autofix |—|
| npm.cmd run build:web | PASS |—|

**136 pruebas automatizadas distintas,0 fallidas en esas suites.** El test histórico de B23 está fijado a su esquema; el test nuevo crea datos B23 antes de aplicar la migración actual y acredita lectura posterior. No se presenta un fixture como evidencia de pagos de Mercado Pago.

Build Android desde apps/mobile/android, ANDROID_HOME SDK local, NODE_ENV=production:

```powershell
.\gradlew.bat :app:createBundleReleaseJsAndAssets --rerun-tasks --init-script ../../../scripts/android-release.init.gradle --no-daemon --max-workers=2
$nativeDir=Join-Path $env:TEMP '4pack-b24-native'
.\gradlew.bat :app:assembleRelease --init-script ../../../scripts/android-release.init.gradle "-PfourpackNativeDir=$nativeDir" --no-daemon --max-workers=2
```

Bundle PASS. Primer assemble ARM64 FAIL: **ninja: error: manifest 'build.ninja' still dirty after 100 tries**, por rutas de dependencias prefab en Windows. Corregido en origen con staging CMake corto opcional para expo-modules-core/react-native-screens. Reintento con ARM64+x86_64: BUILD SUCCESSFUL,2m1s. Sin borrar caches ni fuentes. Advertencias Gradle de APIs deprecadas para Gradle9; no impidieron compilación.

Instalación **actualización -r**, usuario12, paquete com.yoshuachavez.fourpack.candidate,3.0.7/code8. No es prueba de instalación limpia. Sesión recuperada y publicación completa con Metro apagado; no hay listeners8081/8085. APK trae ambas ABI completas. Escaneo del bundle real (2.087.132bytes): ausentes los3 marcadores de fixture de desarrollo. No se acredita exportación JS separada nueva ni hardware ARM físico.

## Incidencias del ensayo

- Primer intento web desde sandbox: ERR_NETWORK_ACCESS_DENIED; repetido con acceso de red autorizado, PASS.
- Runner leía «Cargando…» antes de render del streaming: corregida espera a heading. No era un fallo de elegibilidad; RPC y sesión real concordaron.
- Rechazo del server action vaciaba campos no controlados: corregido en bce40e8 preservando valores; repetido rechazo y envío válido, PASS.
- Runner Android inicial esperaba la carga en un arranque frío que lleva a Inicio y luego leyó un texto hijo enabled=true del botón deshabilitado. Se corrigió el ensayo para navegar con sesión recuperada, restaurar scroll y leer el Button accesible. No se atribuye ese falso positivo al permiso de adjudicación. Apertura directa de un enlace en arranque frío queda como deuda de navegación; recuperar sesión y entrar por la app funciona.
- Bloqueo actual real: mp_test_settings.enabled=false y presencia de secretos MP_TEST_* vacía. No se crearon preferencias/pagos ni se modificó la defensa.

## Evidencia y enlaces para la planilla

| Entregable | Evidencia disponible | URL pública verificada |
|---|---|---|
| Web candidata | Vercel source bce40e8, bandejas y Mis ofertas | https://4pack-candidata-mvp.vercel.app |
| Admin candidato | aprobación de operador adicional; acceso interno | https://4pack-candidata-mvp.vercel.app/admin/acceso |
| APK3.0.7 | descarga pública y hash coincidente, instalado en emulador | https://github.com/Yoshua95/seminario-final/releases/download/v3.0.7-candidata-origen-entrega-b24/4PACK-3.0.7-Candidata-Origen-Entrega.apk |
| Código web | checkpoint funcional publicado | https://github.com/Yoshua95/seminario-final/commit/bce40e8a9cc83daf8866d6cb910e1af05a0e8500 |
| Código APK | checkpoint nativo publicado | https://github.com/Yoshua95/seminario-final/commit/1874a64d7139430c5a3e995dee7fb516fe367d6c |
| Informe/capturas | 36 capturas y resultados locales, 66 archivos de evidencia con SHA256 comprobado contra los blobs Git | PENDIENTE DE PUBLICACIÓN: no se verificó todavía una URL pública de este informe |

APK local: apps/mobile/android/app/build/outputs/apk/release/app-release.apk. Tamaño60.858.024bytes. SHA-256 **2f658465cb9aec16e5bd82ba0be5b2625147760e2dbe65fc72c590f32c9a4e70**.

Capturas: [origen mixto](evidencia/agent-origen.png), [cantidades obligatorias](evidencia/agent-cantidades-obligatorias.png), [copia Unicode](evidencia/store-direccion-copiada.png), [oferta domicilio web](evidencia/supplier-oferta-revision.png), [domicilio Android](evidencia/android-supplier-oferta.png), [solo retiro web](evidencia/store-oferta-revision.png), [consentimiento obligatorio Android](evidencia/android-store-consent-required.png), [bloqueo tras consentir](evidencia/android-store-adjudicacion.png), [otro operador aún ve carga](evidencia/store-bandeja-otro.png), [rechazo visible](evidencia/agent-rechazo-visible.png), [bloqueo real Android](evidencia/android-agent-adjudicacion.png). Resultados sin credenciales en evidencia/*.json.

## Siguiente paso y condición de cierre

Work debe preparar en la candidata las credenciales del vendedor de prueba, comprador distinto y retorno HTTPS según el procedimiento de pagos ya existente; verificar la función desplegada y autorizar una ventana controlada con ambos flags. Reutilizar una de estas ofertas, sin volver a publicar ni cotizar. Completar pago de prueba con verificación backend, comprobar precio total y no duplicación, dirección copiable acordada, despacho, recepción China y entrega final Argentina/Capacity. Apagar flags al terminar. Solo ese ensayo habilita declarar listo el MVP; este informe no lo declara.

Cambios ajenos preservados: apps/web/tsconfig.json, informe del bloque18 y supabase/.temp/. No se incorporan secretos, cuentas.json, sesiones, APK binario ni artefactos locales a Git. El APK se publica como asset candidato separado; la defensa se conserva.

## Publicación documental pendiente

El checkpoint documental fd26003 quedó local. La revisión automática rechazó el push porque la autorización visible no cubría explícitamente publicar este paquete de capturas y JSON en el repositorio público. Se solicitó autorización específica; no se reintentó por otra vía. La cuenta exacta de capturas es 36 (la pregunta de autorización indicó 34 por error); son datos ficticios y no hay credenciales ni sesiones. Web bce40e8 y APK1874a64 ya estaban publicados y verificados. Informe y evidencias quedan disponibles localmente hasta la aprobación.
