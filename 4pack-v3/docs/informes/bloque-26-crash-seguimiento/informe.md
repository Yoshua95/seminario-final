# Bloque 26 · Cierre al volver de Seguimiento

Fecha: 21/11/2026, Argentina. Rama codex/mvp-defense-close, worktree candidato. Partida154abece2f55c587ab247bde72b097f5dd763253. Código corregido **31cc9bc4d66f68f1dcdd374e6af4e88713017790**. Informe y evidencias solo locales; sin push, merge, despliegues ni migraciones.

## Causa acreditada

Se capturó logcat antes de relanzar la candidata. El proceso com.yoshuachavez.fourpack.candidate registra repetidamente:

```text
FATAL EXCEPTION: mqt_native_modules
JavascriptException: TypeError: Cannot read property 'normalize' of null
resolvePlace → JourneyMap → Inicio
```

El hito **Oferta adjudicada** de la operación03df5eb0-78d5-41f9-9617-67d3bab0f7df tiene location=NULL, un dato permitido. Al volver a Inicio, el mapa ejecutaba normalize() sobre esa ubicación nula. Por eso el cierre aparecía al volver desde Seguimiento y se repetía al abrir la app con una operación activa. No se corrigió el dato para ocultar el error ni se inventó una ubicación.

## Corrección

- apps/mobile/lib/journey.ts: resolvePlace devuelve null para ubicación ausente, vacía o de tipo incorrecto; resolveRoute también protege datos no textuales. Las ciudades reconocidas y las tildes siguen resolviéndose normalmente.
- journey-map.tsx, views.tsx, app/(tabs)/index.tsx y lib/dashboard.ts declaran explícitamente location:string|null. El mapa omite el punto desconocido y conserva la acción de seguimiento.
- tests/mobile-journey.test.mjs incorpora el caso exacto Oferta adjudicada/location=null y entradas malformadas. Antes del parche:2fallos que reproducen normalize. Después:6/6PASS. Script test:mobile:journey agregado.
- Metadatos Android actualizados a3.0.9/code10 en app.json, package.json, build.gradle y lockfile. Sin cambios en Auth, AsyncStorage, pagos, esquema o condiciones de la operación.

## APK e instalación

**4PACK Candidata3.0.9, versionCode10**, paquete com.yoshuachavez.fourpack.candidate. Pixel_7 activo emulator-5554, usuario0. Instalación adb install -r --user0, sin desinstalar ni limpiar datos. Se conservó la sesión sin volver a ingresar credenciales. Otras instalaciones y defensa intactas.

APK fijo local: [4PACK-Candidata-3.0.9.apk](<C:/Users/Asus Tuf/Documents/4PACK/4pack-v3/.4pack-demo/block26/4PACK-Candidata-3.0.9.apk>).

SHA-256 **ff06fa52d42a7aa36c064e735642f28056895bf12cc416865054423d0c9553a9**,60.864.900bytes. ABI ARM64 y x86_64 completas. Bundle real2.094.008bytes, sin los3marcadores de fixtures de desarrollo. La APK3.0.8 anterior se respaldó antes de recompilar en .4pack-demo/block26/candidate-3.0.8-before-fix.apk del worktree candidato (hash anterior2bae79a32149bee09ce4321362a7a7d857f990399cbe5796a2cec94a77af06d3).

## Verificación real

| Comprobación | Resultado |
|---|---|
| Abrir desde la instalación actualizada | **PASS**, sesión conservada e Inicio operativo |
| Abrir Seguimiento de03df5eb0-78d5-41f9-9617-67d3bab0f7df | **PASS**, UUID leído en la pantalla |
| Volver con botón físico Android | **PASS**, Inicio vuelve sin cambiar el PID por un cierre |
| Volver con flecha «Volver» de la pantalla | **PASS**, Inicio vuelve sin cierre |
| Cerrar proceso candidato y reabrir | **PASS**, sin login y sin «keeps stopping» |
| Repetir regreso y reapertura tras aprobar el pago | **PASS**, mismo problema de ubicación nula no reaparece |
| Estado aprobado persiste al reabrir | **PASS**, leído de nuevo en Seguimiento |
| Nuevos fallos de proceso candidato en logcat | **0** en los PID de ambas pruebas |
| Metro | **Apagado**, no requerido por el release |

## Consulta del pago existente

Se pulsó exclusivamente **«Verificar pago con Mercado Pago»**, que invoca action=sync en mercado-pago-mvp-test. No se pulsó Aceptar oferta y pagar ni Continuar pago, no se abrió un checkout nuevo y no se generó otro intento.

- CargaLC-10022; operación**03df5eb0-78d5-41f9-9617-67d3bab0f7df** (OP-1002); oferta adjudicada9550ea6d-1a23-4f79-a8e4-1dbc55a2e190.
- Resultado final backend y Android: **approved / Pago de prueba aprobado**, **ARS125.000**.
- ID de pago de prueba registrado: **189754176563**.
- Antes:1checkout existente,0pagos conciliados. Después: **1checkout y1pago registrado**; no aumentó la cantidad de intentos de checkout.
- La UI mostró pending mientras terminaba la consulta. Al refrescar pasó a aprobado. La reapertura posterior volvió a mostrar aprobado sin otra consulta al proveedor.
- mp_test_settings.enabled=false antes y después. MP_TEST_ENABLED=false comprobado por comparación privada de su valor/huella; no se imprimieron secretos y no fue necesario cambiar flags.
- Solo se consultó la candidata khtfjogqvtjuxhmzkmue. No se consultaron ni guardaron datos de tarjeta. La conciliación normal del intento existente es la única actualización remota del ensayo; sin SQL correctivo ni alteración del hito location=NULL.

La operación queda en Seguimiento con pago aprobado y próxima tarea **Registrar envío al depósito de China**. No se registraron despachos, entregas, evaluaciones ni liberaciones adicionales.

## Comandos y pruebas

Desde raíz del monorepo candidato:

- npm.cmd run test:mobile:journey: **6PASS**.
- npm.cmd run test:mobile:importer: **4PASS**.
- npm.cmd run test:mobile:visual: **2PASS**.
- npm.cmd run typecheck: **PASS** en los3workspaces.
- npm.cmd run lint: **PASS**, sin autofix.

Desde apps/mobile/android, NODE_ENV=production y SDK local:

```powershell
.\gradlew.bat :app:createBundleReleaseJsAndAssets --rerun-tasks --init-script ../../../scripts/android-release.init.gradle --no-daemon --max-workers=2
$nativeDir=Join-Path $env:TEMP '4pack-b24-native'
.\gradlew.bat :app:assembleRelease --init-script ../../../scripts/android-release.init.gradle "-PfourpackNativeDir=$nativeDir" --no-daemon --max-workers=2
```

Bundle y assemble **PASS**; assemble1m47s. Advertencias de Gradle de APIs deprecadas/manifest, sin error de compilación. Sin instalación ni actualización de dependencias. No se ejecutó suite global, build web, CI ni ensayo físico; el parche afecta solo Android.

Evidencia: [error original sanitizado](evidencia/crash-sanitizado.txt), [Inicio después de volver](evidencia/home-after-back.png), [Seguimiento aprobado tras reabrir](evidencia/tracking-final-approved.png), [verificación ADB](evidencia/android-verification.json), [persistencia posterior](evidencia/approved-reopen.json), [verificación backend sanitizada](evidencia/payment-verification.json). Logs y hashes en evidencia/ y manifest.json.

## Estado y límites

Corrección verificada en emulador release con Metro apagado. No hay evidencia de dispositivo físico. Este bloque no certifica entrega, cierre ni liberación de fondos: solo recuperación del cierre, navegación y consulta/conciliación del pago ya existente.

Se preservan los cambios ajenos en apps/web/tsconfig.json, informe del bloque18 y supabase/.temp/. No se accedió al archivo privado del profesor. No se publicó este informe, sus capturas ni el código por GitHub; no se desplegó en Vercel ni se tocó la defensa.
