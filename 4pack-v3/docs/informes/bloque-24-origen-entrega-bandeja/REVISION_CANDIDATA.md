# Estado de migración · bloque24

Aplicada una vez en khtfjogqvtjuxhmzkmue: 20261120223102_origin_receiving_argentina_delivery.sql. SHA256 6171d1dd1b70e65ce1703b5490160cb59fc5500508f1c996e2011ea2e13e5e0a. No reaplicar ni reparar historial. El conector asignó esa versión y se alineó el nombre local; no se cambió la versión histórica de bloque23.

Sin aplicación a umiracgmhjglqoftoljn. Cuatro tablas nuevas con RLS, sin escritura directa authenticated ni SELECT anon. Antes/después inmediato:6cargas/5ofertas/0operaciones/4Auth sin alteración de fingerprints. Ensayo posterior añade3cargas/3ofertas autorizadas; cerooperaciones por bloqueo previo a adjudicar. MP permanece apagado, sin nuevas funciones Edge. Detalles y pruebas en informe.md.
