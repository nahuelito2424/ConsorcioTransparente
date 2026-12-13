---
titulo: Casos de prueba
subtitulo: Estrategia de pruebas, entorno, resultados de las corridas y catálogo de casos de Consorcio Transparente: pruebas automatizadas, pruebas de punta a punta de la web, pruebas de la APK contra Firebase y pruebas de las Cloud Functions en ejecución.
---

## 1. Introducción y alcance

Este documento describe cómo se prueba Consorcio Transparente y presenta los casos de prueba tal como existen y se ejecutaron. No contiene casos inventados para el documento: los automatizados se toman de los tests del repositorio; los de punta a punta, de un script de Playwright que recorre la web real contra el emulador de Firebase; los de la APK, de recorridos en un emulador Android; y los de Cloud Functions, de una prueba de integración que ejecuta cada función en el emulador de Functions.

**Versión 1.1 (11/12/2026).** Incorpora las correcciones del docente: el dominio sin alquiler, con roles Propietario e Inquilino y consejo; las pruebas de la APK **contra Firebase** (flavor `emulator`) en todos sus recorridos (antes se habían hecho sobre la variante `mock`, con datos en memoria); la ejecución real de las Cloud Functions y de la llamada a Mercado Pago; y la corrección de DEF-03. El **13/12/2026** se agregó la verificación del pago con Mercado Pago en producción (sección 5.6 y DEF-08). Los casos automatizados, de punta a punta y de la APK contra Firebase corresponden a la corrida final del **12/12/2026** y los de Cloud Functions a la del mismo día, sobre la rama `feature/correcciones-profe`. Los recorridos CP-A-01 a CP-A-14, que el 01/12/2026 se habían hecho con la variante `mock`, se volvieron a ejecutar contra Firebase con los roles corregidos.

| Dato | Valor |
|---|---|
| Casos de prueba ejecutados | 172 |
| Pasaron | 172 (100 %) |
| Fallaron | 0 (los 8 defectos encontrados se corrigieron, sección 6) |
| Verificación manual en producción (Mercado Pago) | 3, aparte de los 172 (sección 5.6) |
| Automatizados (Vitest) | 103: 55 de reglas de seguridad y 48 unitarios |
| De punta a punta (web, Playwright) | 19 |
| APK Android contra Firebase (flavor emulator) | 20 |
| Cloud Functions en ejecución (emulador) | 30 |

Fuente: web/tests/firestore-rules.test.ts · web/src/**/*.test.ts · functions/test/emulator-integration.cjs · docs/entregables/fuentes/pruebas/*

## 2. Estrategia de pruebas

La arquitectura del sistema define dónde tiene que estar cada prueba: como no hay backend propio, **la seguridad vive en las reglas de Firestore** y se prueba contra el emulador real; los **cálculos de negocio** son funciones puras en `web/src/lib/` y se prueban aislados; y el **comportamiento visible** se prueba recorriendo la interfaz.

| Nivel | Qué prueba | Herramienta | Dependencias | Casos |
|---|---|---|---|---|
| Reglas de seguridad | Que cada rol pueda y no pueda leer o escribir lo que corresponde (moderación, un voto, montos, coeficiente, proveedores, perfiles). | Vitest 5 + `@firebase/rules-unit-testing` 6 | Emulador de Firestore (puerto 8080) | 55 |
| Unitarias | Cálculo de expensas por coeficiente, rendición por categoría, períodos, filtros de pago, cumpleaños. | Vitest 5 | Ninguna | 48 |
| Punta a punta (web) | Flujos completos en el navegador: registro, ingreso, permisos por ruta, gastos, muro, votación, reservas, reclamos, proveedores, rendición. | Playwright 1.64 (Chromium) | Emulador (Auth, Firestore, Storage) + Vite | 19 |
| APK contra Firebase | Pantallas y flujos con los tres roles, que leen y escriben en Firestore y llaman a Cloud Functions: ingreso, menú por rol, muro, gastos, cobros, voto por unidad, pago con Mercado Pago, roles, registro con términos. | Emulador Android + adb (`pruebas/apk-emulador.py`) | APK `emulatorDebug` + Emulator Suite con Functions | 20 |
| Cloud Functions | Callables de Mercado Pago (rol, pertenencia, monto del servidor), webhook con firma, triggers de reclamos y las cuatro funciones programadas (cierre de votación por doble mayoría, borrado del muro, vencimientos, cumpleaños). | Node + `functions/test/emulator-integration.cjs` | Emulador de Auth, Firestore y Functions | 30 |

### Convenciones

- Cada prueba arma sus propios datos: los tests de reglas crean usuarios y edificios en cada caso; las de punta a punta parten de una semilla limpia (`pruebas/semilla-demo.cjs`).
- Los tests de reglas usan un proyecto `demo-*` del emulador y **borran sus datos** al terminar; por eso la semilla de punta a punta se carga después.
- Los nombres de los casos están en español y describen la regla que fijan.
- La app Android no tiene tests unitarios (carpetas `test`/`androidTest` vacías); se cubre con recorridos en el emulador, automatizados con adb (`pruebas/adbui.py`), contra Firebase.

## 3. Entorno y comandos

| Elemento | Valor |
|---|---|
| Sistema operativo | Windows 11 Pro |
| Node.js | 20+ (el del sistema) |
| Vitest | 5.0 |
| Playwright | 1.64 con Chromium incluido |
| Firebase CLI / Emulator Suite | Auth 9099, Firestore 8080, Storage 9199, Functions 5001; proyecto `demo-consorcio-transparente`; Java del JBR de Android Studio |
| Android | Emulador «Medium Phone» API 36; `app-emulator-debug.apk` |
| Base del código | rama `feature/correcciones-profe` (11/12/2026) |

| Objetivo | Comando |
|---|---|
| Levantar el emulador | `firebase emulators:start --only auth,firestore,storage --project demo-consorcio-transparente` |
| Tests unitarios y de reglas | `cd web && npx vitest run` |
| Reporte JSON | `npx vitest run --reporter=json --outputFile=vitest.json` |
| Sembrar datos de demostración | `node docs/entregables/fuentes/pruebas/semilla-demo.cjs` |
| Web contra el emulador | `VITE_USE_EMULATOR=true VITE_FIREBASE_PROJECT_ID=demo-consorcio-transparente npx vite` |
| Pruebas de punta a punta | `node docs/entregables/fuentes/pruebas/e2e-web.cjs <carpeta-salida>` |
| APK de prueba | `./gradlew assembleEmulatorDebug` |
| APK contra Firebase | emuladores con Functions + semilla, luego `python docs/entregables/fuentes/pruebas/apk-emulador.py` |
| Cloud Functions | `firebase emulators:exec --only auth,firestore,functions --project demo-consorcio-transparente "node functions/test/emulator-integration.cjs"` |
| Circuito de Mercado Pago (simulado) | `firebase emulators:exec --only firestore --project demo-consorcio-transparente "node functions/test/mercadopago.cjs"` |

## 4. Resultados de las corridas

<div class="kpis"><div class="kpi"><b>172</b><span>casos ejecutados</span></div><div class="kpi"><b>172</b><span>pasaron</span></div><div class="kpi"><b>0</b><span>fallaron</span></div><div class="kpi"><b>5.3 s</b><span>duración de Vitest</span></div></div>

| Suite | Archivo | Casos | Pasaron | Fallaron | Estado |
|---|---|---|---|---|---|
| Reglas de seguridad | `web/tests/firestore-rules.test.ts` | 55 | 55 | 0 | <span class="b ok">PASÓ</span> |
| Navegación de períodos | `web/src/components/PeriodPicker.test.ts` | 4 | 4 | 0 | <span class="b ok">PASÓ</span> |
| Cumpleaños | `web/src/lib/birthdays.test.ts` | 7 | 7 | 0 | <span class="b ok">PASÓ</span> |
| Cálculo de expensas | `web/src/lib/expensasLiquidacion.test.ts` | 12 | 12 | 0 | <span class="b ok">PASÓ</span> |
| Filtro de pagos | `web/src/lib/paymentFilter.test.ts` | 4 | 4 | 0 | <span class="b ok">PASÓ</span> |
| Períodos AAAA-MM | `web/src/lib/period.test.ts` | 2 | 2 | 0 | <span class="b ok">PASÓ</span> |
| Rendición de cuentas | `web/src/lib/rendicion.test.ts` | 6 | 6 | 0 | <span class="b ok">PASÓ</span> |
| Margen de 24 h de reservas | `web/src/lib/reservas.test.ts` | 6 | 6 | 0 | <span class="b ok">PASÓ</span> |
| Doble mayoría | `web/src/lib/votacion.test.ts` | 7 | 7 | 0 | <span class="b ok">PASÓ</span> |
| Punta a punta web | `pruebas/e2e-web.cjs` | 19 | 19 | 0 | <span class="b ok">PASÓ</span> |
| APK contra Firebase | `pruebas/apk-emulador.py` | 20 | 20 | 0 | <span class="b ok">PASÓ</span> |
| Cloud Functions | `functions/test/emulator-integration.cjs` y `mercadopago.cjs` | 30 | 30 | 0 | <span class="b ok">PASÓ</span> |

Vitest: 103 de 103 casos y 34 de 34 grupos aprobados. Punta a punta: corrida limpia del 2026-12-12, con la base vaciada y sembrada antes de empezar. APK contra Firebase: corrida del 2026-12-12 11:08.

Fuente: pruebas/vitest.json · pruebas/e2e.json · pruebas/apk-emulador.json · pruebas/functions-emulador-resultado.txt

## 5. Catálogo de casos de prueba

### 5.1 Pruebas de punta a punta de la web

Cada ficha indica el requisito que verifica (documento «Requisitos funcionales — Web»), los pasos, el resultado esperado, el obtenido y la captura tomada al final del caso.

<div class="ficha"><div class="fh"><span>E2E-01 · Registro con código de edificio inexistente</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Registro</td></tr><tr><td>Requisito</td><td>RFW-03</td></tr><tr><td>Precondición</td><td>Edificio <code>building-demo</code> existente.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /registro.</li><li>Completar nombre, correo nuevo y contraseña válida.</li><li>Código de edificio «no-existe-123» y aceptar los términos.</li><li>«Crear cuenta».</li></ol></td></tr><tr><td>Resultado esperado</td><td>La cuenta queda sin edificio y se avisa: «Cuenta creada, sin edificio — Tu cuenta se creó, pero no encontramos un edificio con ese código…».</td></tr><tr><td>Resultado obtenido</td><td>Se muestra «Cuenta creada, sin edificio»: «Tu cuenta se creó, pero no encontramos un edificio con ese código…», con el botón «Entrar».</td></tr><tr><td>Duración</td><td>4.1 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-01.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-02 · Registro con contraseña de menos de 6 caracteres</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Registro</td></tr><tr><td>Requisito</td><td>RFW-02</td></tr><tr><td>Precondición</td><td>—</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /registro.</li><li>Contraseña «123».</li><li>«Crear cuenta».</li></ol></td></tr><tr><td>Resultado esperado</td><td>No se crea la cuenta; se indica que la contraseña necesita al menos 6 caracteres.</td></tr><tr><td>Resultado obtenido</td><td>El navegador bloquea el envío (minLength=6): «Please lengthen this text to 6 characters or more (you are currently using 3 characters).».</td></tr><tr><td>Duración</td><td>2.0 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-02.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-03 · Registro válido con código de edificio</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Registro</td></tr><tr><td>Requisito</td><td>RFW-02</td></tr><tr><td>Precondición</td><td>Edificio <code>building-demo</code> existente.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /registro.</li><li>Datos válidos, código «building-demo» y aceptar los términos.</li><li>«Crear cuenta».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Pantalla «Cuenta creada»; «Entrar» lleva al muro: toda cuenta nueva nace Inquilino, asignada al edificio.</td></tr><tr><td>Resultado obtenido</td><td>Pantalla «Cuenta creada»; «Entrar» lleva a /muro: la cuenta nace Inquilino y queda asignada al edificio.</td></tr><tr><td>Duración</td><td>3.7 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-03.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-04 · Ingreso con contraseña incorrecta</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Ingreso</td></tr><tr><td>Requisito</td><td>RFW-05</td></tr><tr><td>Precondición</td><td>Usuario propietario1 existente.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /login.</li><li>Contraseña incorrecta.</li><li>«Ingresar».</li></ol></td></tr><tr><td>Resultado esperado</td><td>No se ingresa; se muestra un error.</td></tr><tr><td>Resultado obtenido</td><td>Permanece en /login con mensaje de error.</td></tr><tr><td>Duración</td><td>3.0 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-04.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-05 · Inquilino no accede a una ruta del Administrador</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Seguridad por rol</td></tr><tr><td>Requisito</td><td>RFW-06</td></tr><tr><td>Precondición</td><td>Sesión de Inquilino.</td></tr><tr><td>Pasos</td><td><ol><li>Navegar a /unidades.</li></ol></td></tr><tr><td>Resultado esperado</td><td>El Inquilino no ve Unidades; se lo redirige.</td></tr><tr><td>Resultado obtenido</td><td>Redirigido a /muro.</td></tr><tr><td>Duración</td><td>5.5 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-05.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-06 · Administrador carga un gasto sin comprobante: queda Bloqueado</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Gastos (HU-01)</td></tr><tr><td>Requisito</td><td>RFW-21</td></tr><tr><td>Precondición</td><td>Sesión de Administrador.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /gastos.</li><li>«+ Agregar gasto».</li><li>Descripción y monto 38000, sin comprobante.</li><li>Guardar.</li></ol></td></tr><tr><td>Resultado esperado</td><td>El gasto aparece con estado BLOQUEADO.</td></tr><tr><td>Resultado obtenido</td><td>Fila nueva con estado BLOQUEADO.</td></tr><tr><td>Duración</td><td>8.2 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-06.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-07 · Inquilino publica un aviso: queda pendiente y no se ve en el muro</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Muro (HU-05)</td></tr><tr><td>Requisito</td><td>RFW-41</td></tr><tr><td>Precondición</td><td>Sesión de Inquilino.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /muro.</li><li>«Publicar un aviso».</li><li>Título y mensaje.</li><li>«Enviar a moderación».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Aviso «Tu publicación se va a ver en el muro apenas se apruebe.»</td></tr><tr><td>Resultado obtenido</td><td>Aviso enviado a moderación.</td></tr><tr><td>Duración</td><td>7.7 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-07.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-08 · Administrador aprueba el aviso y el Inquilino lo ve en el muro</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Muro (HU-05)</td></tr><tr><td>Requisito</td><td>RFW-44</td></tr><tr><td>Precondición</td><td>Publicación de E2E-07 pendiente.</td></tr><tr><td>Pasos</td><td><ol><li>Como Administrador, «Aprobar».</li><li>Como otro vecino (propietario2), abrir /muro.</li></ol></td></tr><tr><td>Resultado esperado</td><td>El aviso aprobado es visible para el resto de los vecinos.</td></tr><tr><td>Resultado obtenido</td><td>Aprobado por el Administrador y visible para otro vecino.</td></tr><tr><td>Duración</td><td>13.2 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-08.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-09 · Administrador intenta crear una votación sin tema</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Votaciones (HU-02)</td></tr><tr><td>Requisito</td><td>RFW-34</td></tr><tr><td>Precondición</td><td>Sesión de Administrador.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /votaciones.</li><li>«+ Nueva votación».</li><li>Enviar sin tema.</li></ol></td></tr><tr><td>Resultado esperado</td><td>No se crea la votación; se exige el tema.</td></tr><tr><td>Resultado obtenido</td><td>El campo «Tema a tratar» es obligatorio: el navegador bloquea el envío («Please fill out this field.»).</td></tr><tr><td>Duración</td><td>6.4 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-09.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-10 · Propietario vota por su unidad y no puede volver a votar</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Votaciones (HU-02)</td></tr><tr><td>Requisito</td><td>RFW-37</td></tr><tr><td>Precondición</td><td>Votación «Pintura del hall de entrada» abierta.</td></tr><tr><td>Pasos</td><td><ol><li>Como propietario1 (unidad 4B), elegir «Blanco roto».</li><li>«Votar».</li><li>Recargar la página.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Se ven los resultados por unidades y coeficientes y no vuelve a aparecer el botón «Votar».</td></tr><tr><td>Resultado obtenido</td><td>Tras votar se muestran los resultados por unidades y coeficientes, y desaparece el botón «Votar».</td></tr><tr><td>Duración</td><td>10.8 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-10.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-11 · Un vecino reserva una franja y otro la ve ocupada</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Reservas (HU-06)</td></tr><tr><td>Requisito</td><td>RFW-54</td></tr><tr><td>Precondición</td><td>Franja libre dentro de 9 días.</td></tr><tr><td>Pasos</td><td><ol><li>Como propietario3, reservar 13:00-17:00.</li><li>Como inquilino1, abrir la misma fecha.</li></ol></td></tr><tr><td>Resultado esperado</td><td>La franja figura ocupada para el segundo vecino.</td></tr><tr><td>Resultado obtenido</td><td>Franja 13:00-17:00 del 2026-12-21 figura ocupada para el segundo vecino.</td></tr><tr><td>Duración</td><td>16.8 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-11.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-12 · Reclamo derivado a proveedor sin elegir proveedor</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Reclamos (HU-10)</td></tr><tr><td>Requisito</td><td>RFW-48</td></tr><tr><td>Precondición</td><td>Proveedor de Plomería en el directorio.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /tickets → «Reportar un problema».</li><li>Categoría Plomería, «Un proveedor de Plomería ya registrado» sin elegir proveedor.</li><li>«Reportar».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Mensaje «Elegí un proveedor de la lista, o dejalo para Administración.»</td></tr><tr><td>Resultado obtenido</td><td>Validación de derivación mostrada.</td></tr><tr><td>Duración</td><td>5.3 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-12.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-13 · Administrador da de alta un proveedor sin teléfono</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Proveedores (HU-08)</td></tr><tr><td>Requisito</td><td>RFW-58</td></tr><tr><td>Precondición</td><td>Sesión de Administrador.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /proveedores.</li><li>«+ Agregar proveedor».</li><li>Sólo el nombre.</li><li>Guardar.</li></ol></td></tr><tr><td>Resultado esperado</td><td>No se crea el proveedor; se exige el teléfono.</td></tr><tr><td>Resultado obtenido</td><td>«Teléfono» es obligatorio: el navegador bloquea el envío («Please fill out this field.»); no se crea el proveedor.</td></tr><tr><td>Duración</td><td>6.4 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-13.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-14 · Rendición de cuentas excluye gastos sin comprobante</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Rendición de cuentas</td></tr><tr><td>Requisito</td><td>RFW-60</td></tr><tr><td>Precondición</td><td>Hay un gasto BLOQUEADO en el período.</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /rendicion.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Los gastos sin comprobante quedan fuera del total con un aviso «pendiente(s) de comprobante».</td></tr><tr><td>Resultado obtenido</td><td>Aviso de gastos pendientes de comprobante, fuera del total.</td></tr><tr><td>Duración</td><td>5.9 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-14.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-15 · Registro sin aceptar términos y política de privacidad</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Registro y marco legal</td></tr><tr><td>Requisito</td><td>RFW-62</td></tr><tr><td>Precondición</td><td>—</td></tr><tr><td>Pasos</td><td><ol><li>Ir a /registro.</li><li>Completar nombre, correo y contraseña sin tildar la casilla de términos.</li><li>«Crear cuenta».</li></ol></td></tr><tr><td>Resultado esperado</td><td>No se crea la cuenta y se pide aceptar los términos y condiciones y la política de privacidad.</td></tr><tr><td>Resultado obtenido</td><td>No se crea la cuenta: «Para crear la cuenta tenés que aceptar los términos y condiciones y la política de privacidad.»</td></tr><tr><td>Duración</td><td>0.6 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-15.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-16 · Un Inquilino no puede votar ni pagar expensas</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Seguridad por rol</td></tr><tr><td>Requisito</td><td>RFW-37</td></tr><tr><td>Precondición</td><td>Sesión de Inquilino (inquilino1).</td></tr><tr><td>Pasos</td><td><ol><li>Navegar a /votar y a /facturas.</li><li>Revisar el menú.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Las dos rutas redirigen; el menú no ofrece «Votar» ni «Mis expensas» (vota y paga el propietario, arts. 2048 y 2060 CCyC).</td></tr><tr><td>Resultado obtenido</td><td>/votar y /facturas redirigen a /muro; el menú no muestra «Votar» ni «Mis expensas».</td></tr><tr><td>Duración</td><td>7.2 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-16.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-17 · No se puede cancelar una reserva a menos de 24 horas</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Reservas (HU-06)</td></tr><tr><td>Requisito</td><td>RFW-56</td></tr><tr><td>Precondición</td><td>Reserva de propietario2 que empieza en menos de 24 h y otra dentro de 3 días.</td></tr><tr><td>Pasos</td><td><ol><li>Como propietario2, abrir /reservas.</li></ol></td></tr><tr><td>Resultado esperado</td><td>La reserva cercana muestra «Sólo podés cancelar con al menos 24 horas de anticipación.» en lugar de «Cancelar» (DEF-03).</td></tr><tr><td>Resultado obtenido</td><td>La reserva de la Terraza (empieza en menos de 24 h) muestra el aviso en lugar del botón «Cancelar»; la de la Parrilla, en 3 días, sí tiene «Cancelar».</td></tr><tr><td>Duración</td><td>5.6 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-17.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-18 · Consejo de propietarios controla la recaudación</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Consejo de propietarios</td></tr><tr><td>Requisito</td><td>RFW-19</td></tr><tr><td>Precondición</td><td>propietario1 integra el consejo; propietario2 no.</td></tr><tr><td>Pasos</td><td><ol><li>Como propietario1, abrir /consejo.</li><li>Como propietario2, abrir /consejo.</li></ol></td></tr><tr><td>Resultado esperado</td><td>La consejera ve la recaudación del período y el saldo del fondo de reserva; quien no es consejero no ve el panel.</td></tr><tr><td>Resultado obtenido</td><td>La consejera ve la recaudación del período y el saldo del fondo de reserva; un propietario que no integra el consejo no accede.</td></tr><tr><td>Duración</td><td>10.7 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-18.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>E2E-19 · El gasto individual de un inquilino lo paga el propietario de su unidad</span><span class="b ok">PASÓ</span></div><table><tr><td>Módulo</td><td>Expensas (HU-01 / HU-03)</td></tr><tr><td>Requisito</td><td>RFW-23</td></tr><tr><td>Precondición</td><td>Un gasto individual de $ 50.000 imputado a un inquilino del 7C (como lo guarda la app al saldar su reclamo) y otro de $ 8.000 a un inquilino del 9Z, unidad sin propietario registrado.</td></tr><tr><td>Pasos</td><td><ol><li>Como Administrador, ir a /gastos.</li><li>Leer el aviso de «Calcular expensas».</li><li>«Calcular y aplicar».</li></ol></td></tr><tr><td>Resultado esperado</td><td>El gasto del 7C se suma completo a las expensas del propietario del 7C; el inquilino no debe nada; el del 9Z se avisa en pantalla.</td></tr><tr><td>Resultado obtenido</td><td>A Juan Pereyra (propietario del 7C) se le suman los $ 50.000 completos (total $ 135.459); al inquilino y al resto, nada. El gasto del 9Z, unidad sin propietario registrado, aparece en un aviso.</td></tr><tr><td>Duración</td><td>9.1 s</td></tr><tr><td>Evidencia</td><td><img src="capturas/e2e_E2E-19.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

### 5.2 APK contra Firebase (flavor emulator)

La variante `emulator` usa los mismos repositorios Firebase que producción, apuntados al Emulator Suite de la PC (Auth, Firestore, Storage y Functions). Cada acción pasa por `firestore.rules` y por las Cloud Functions; el script verifica en Firestore lo que la app escribió. Usuarios de la semilla: `propietario1@test.com` (Inés, 4B, consejo), `propietario2@test.com` (Juan, 7C), `propietario3@test.com` (Carlos, 5D), `inquilino1@test.com` (Lucía, 2A) y `admin@test.com`.

<div class="ficha"><div class="fh"><span>CP-A-01 · Ingreso del Inquilino</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Inquilino</td></tr><tr><td>Pasos</td><td><ol><li>Ingresar con inquilino1@test.com / test1234.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Se abre Inicio con el nombre, el edificio y el menú inferior.</td></tr><tr><td>Resultado obtenido</td><td>Inicio con «Hola, Lucía», el edificio, su unidad («Dto. 2A») y el menú inferior.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_inq_inicio.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-02 · Ingreso con campos vacíos</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Visitante</td></tr><tr><td>Pasos</td><td><ol><li>Abrir la app sin sesión.</li><li>Tocar «Ingresar» sin completar los campos.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Se muestra «Completá tu correo y contraseña» y no se ingresa.</td></tr><tr><td>Resultado obtenido</td><td>Aparece «Completá tu correo y contraseña» y la app sigue en el ingreso.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_login_vacio.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-03 · Menú «Más» según el rol</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Inquilino y Administrador</td></tr><tr><td>Pasos</td><td><ol><li>Abrir «Más» como Inquilino.</li><li>Abrir «Más» como Administrador.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Sólo el Administrador ve «Configuración del edificio», «Vecinos» y «Panel de cobros».</td></tr><tr><td>Resultado obtenido</td><td>El Inquilino no ve «Configuración del edificio», «Vecinos», «Panel de cobros» ni «Pagar expensas»; el Administrador ve los tres primeros.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_adm_mas.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-04 · No se puede votar dos veces</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Propietario</td></tr><tr><td>Pasos</td><td><ol><li>Ingresar con propietario2@test.com, que ya votó.</li><li>Votar → «Pintura del hall de entrada».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Se muestra el resultado y no se ofrece volver a votar.</td></tr><tr><td>Resultado obtenido</td><td>Se ve el resultado parcial por unidades y coeficientes y no se ofrece «Emitir voto».</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_inq_voto_resultado.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-05 · Proponer una publicación</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Inquilino</td></tr><tr><td>Pasos</td><td><ol><li>Muro → «Publicar».</li><li>Completar título y texto.</li><li>«Enviar a moderación».</li></ol></td></tr><tr><td>Resultado esperado</td><td>El formulario avisa que hay moderación previa y la publicación se guarda como PENDIENTE.</td></tr><tr><td>Resultado obtenido</td><td>El formulario avisa que la publicación pasa por moderación; al enviarla queda en Firestore con estado PENDIENTE.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_inq_muro_publicar.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-06 · Cola de moderación</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Administrador</td></tr><tr><td>Pasos</td><td><ol><li>Abrir Muro.</li><li>Tocar el aviso de publicaciones pendientes.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Se abre «Moderación del muro» con «Aprobar» y «Rechazar».</td></tr><tr><td>Resultado obtenido</td><td>Se abre «Moderación del muro» con las publicaciones pendientes y los botones «Aprobar» y «Rechazar».</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_adm_moderacion.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-07 · Formulario de gasto con comprobante obligatorio</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Administrador</td></tr><tr><td>Pasos</td><td><ol><li>Facturas → «Cargar gasto».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Se abre «Nuevo gasto» con el aviso de comprobante obligatorio.</td></tr><tr><td>Resultado obtenido</td><td>Se abre «Nuevo gasto» con el aviso «El comprobante es obligatorio…».</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_adm_gasto_nuevo.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-08 · Modo simple</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Inquilino</td></tr><tr><td>Pasos</td><td><ol><li>Más → activar «Modo simple (letra más grande)».</li><li>Ir a Inicio.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Inicio muestra los botones «Ver mis facturas», «Reclamar un problema» y «Ver avisos» con letra grande.</td></tr><tr><td>Resultado obtenido</td><td>Inicio muestra los tres botones grandes; al desactivarlo vuelve a las tarjetas.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_inq_modo_simple.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-09 · Historial de pagos de 12 meses</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Propietario</td></tr><tr><td>Pasos</td><td><ol><li>Más → «Pagar expensas».</li><li>Tocar «Ver historial de meses anteriores».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Lista de meses con «Pagado», «Rechazado» (con motivo) y «Sin pago registrado».</td></tr><tr><td>Resultado obtenido</td><td>Inés (4B) ve los meses «Pagado» y «Sin pago registrado»; Carlos (5D) ve su mes «Rechazado» con el motivo.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_inq_historial_pagos.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-10 · Configuración del edificio</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Administrador</td></tr><tr><td>Pasos</td><td><ol><li>Más → «Configuración del edificio».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Código para invitar vecinos, datos del edificio, CBU/alias y vencimiento de expensas, sin alquiler.</td></tr><tr><td>Resultado obtenido</td><td>Muestra el código para invitar vecinos, los datos del edificio y el CBU; ya no aparece la opción de cobrar alquiler.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_adm_config_edificio.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-11 · Panel de cobros</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Administrador</td></tr><tr><td>Pasos</td><td><ol><li>Más → «Panel de cobros».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Estado de pago de cada propietario y acceso a «Ver historial».</td></tr><tr><td>Resultado obtenido</td><td>Lista a los propietarios con su estado y «Ver historial»; los inquilinos no figuran porque no pagan al consorcio.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_adm_cobros.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-12 · Detalle de ticket para el Administrador</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Administrador</td></tr><tr><td>Pasos</td><td><ol><li>Más → «Tickets de mantenimiento».</li><li>Abrir el ticket de plomería.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Estado «Reportado» y «Guardar presupuesto».</td></tr><tr><td>Resultado obtenido</td><td>Se ve el estado «Reportado», la descripción y «Guardar presupuesto».</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_adm_ticket_detalle.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-13 · Protocolo de emergencia sin conexión</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Inquilino</td></tr><tr><td>Pasos</td><td><ol><li>Activar el modo avión.</li><li>Más → «Protocolos de emergencia» → «Incendio».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Los pasos del protocolo se ven sin conexión.</td></tr><tr><td>Resultado obtenido</td><td>Con el teléfono en modo avión se ven los pasos del protocolo: el contenido está dentro de la app.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_inq_protocolo_incendio.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-14 · Métrica «Expensas del mes» en Inicio</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Propietario</td></tr><tr><td>Pasos</td><td><ol><li>Con la misma sesión, abrir Inicio.</li></ol></td></tr><tr><td>Resultado esperado</td><td>La tarjeta muestra las expensas de la unidad.</td></tr><tr><td>Resultado obtenido</td><td>La tarjeta muestra «$ 85.459,00»: 5,75 % de los gastos verificados más el 2,5 % del fondo de reserva.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_prop_metrica.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-15 · Ingreso de la propietaria contra Firebase</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Propietario</td></tr><tr><td>Pasos</td><td><ol><li>Flavor emulator, semilla de demostración.</li><li>Ingresar con propietario1@test.com / test1234.</li></ol></td></tr><tr><td>Resultado esperado</td><td>Inicio con el nombre, la unidad y el monto de expensas leídos de Firestore.</td></tr><tr><td>Resultado obtenido</td><td>Inicio con «Hola, Inés», «Dto. 4B» y «$ 47.560,00» en «Expensas del mes», leídos de Firestore.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_emu_prop_inicio.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-16 · Voto por unidad registrado en Firestore</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Propietario</td></tr><tr><td>Pasos</td><td><ol><li>Votar → «Pintura del hall de entrada».</li><li>Elegir «Blanco roto».</li><li>«Emitir voto».</li></ol></td></tr><tr><td>Resultado esperado</td><td>El voto se guarda en Firestore con el coeficiente de la unidad y se muestra el resultado por unidades y coeficientes.</td></tr><tr><td>Resultado obtenido</td><td>El voto quedó en Firestore (responses, opción «Blanco roto», coeficiente 3,2 de la unidad 4B) y la pantalla muestra el resultado por unidades y coeficientes.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_emu_prop_voto.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-17 · Pago con Mercado Pago contra la Cloud Function</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Propietario</td></tr><tr><td>Pasos</td><td><ol><li>Más → «Pagar expensas».</li><li>Tocar «Pagar con Mercado Pago».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Detalle con el aporte al fondo de reserva; la Cloud Function registra el pago pendiente con el monto del servidor; sin credenciales de Mercado Pago se informa el error.</td></tr><tr><td>Resultado obtenido</td><td>«Pagar expensas» muestra el detalle con el aporte al fondo de reserva; «Pagar con Mercado Pago» llama a la Cloud Function createMercadoPagoPreference del emulador, que registra el pago A_VERIFICAR con el monto de Firestore y, sin credenciales de Mercado Pago, la app informa que no se pudo conectar.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_emu_prop_pagar.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-18 · La inquilina no paga expensas ni vota</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Inquilino</td></tr><tr><td>Pasos</td><td><ol><li>Ingresar con inquilino1@test.com.</li><li>Abrir Inicio, la votación y «Más».</li></ol></td></tr><tr><td>Resultado esperado</td><td>«No aplica» en expensas, aviso de que vota el propietario y sin «Pagar expensas».</td></tr><tr><td>Resultado obtenido</td><td>Inicio muestra «No aplica» en expensas; en la votación aparece «Vota el propietario de cada unidad funcional…» sin opciones para votar; «Más» no ofrece «Pagar expensas».</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_emu_inq.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-19 · Roles en «Vecinos y montos»</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Administrador</td></tr><tr><td>Pasos</td><td><ol><li>Ingresar con admin@test.com.</li><li>Más → «Vecinos».</li></ol></td></tr><tr><td>Resultado esperado</td><td>Cada residente con su rol y el botón para cambiarlo.</td></tr><tr><td>Resultado obtenido</td><td>«Vecinos y montos» lista a cada residente con su rol (Inés figura «Propietario (consejo)», Lucía «Inquilino») y el botón para cambiar el rol.</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_emu_adm_vecinos.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CP-A-20 · Registro sin aceptar términos</span><span class="b ok">PASÓ</span></div><table><tr><td>Actor</td><td>Visitante</td></tr><tr><td>Pasos</td><td><ol><li>Registrate → completar nombre, correo y contraseña.</li><li>Tocar «Crear cuenta» sin tildar la casilla.</li></ol></td></tr><tr><td>Resultado esperado</td><td>No se crea la cuenta y se pide aceptar los términos y la política de privacidad.</td></tr><tr><td>Resultado obtenido</td><td>Sin tildar la casilla no se crea la cuenta: «Para crear la cuenta tenés que aceptar los términos y condiciones y la política de privacidad.»</td></tr><tr><td>Evidencia</td><td><img src="capturas/apk_emu_registro_legal.png" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr></table></div>

### 5.3 Cloud Functions en ejecución

Cada función corre en el emulador de Functions contra el emulador de Firestore. Las callables se invocan por HTTP con un token real del emulador de Auth; las programadas, con su handler real (el emulador no las dispara solo); los triggers, escribiendo el documento. Sin credenciales de Mercado Pago, la API de Mercado Pago rechaza la preferencia y la función responde `unavailable`: se prueba todo lo anterior a ese paso. CF-23 a CF-30 cubren lo que sigue (`functions/test/mercadopago.cjs`): el mismo código de las funciones contra un servidor local que **simula la API de Mercado Pago**, con la firma del webhook calculada y validada de verdad. Las notificaciones push no tienen emulador: CF-18 a CF-22 verifican en el registro de la corrida que cada función llegó hasta el envío.

| ID | Caso | Detalle | Resultado |
|---|---|---|---|
| CF-01 | Pagar expensas sin sesión es rechazado | UNAUTHENTICATED | <span class="b ok">PASÓ</span> |
| CF-02 | Período con formato inválido es rechazado | INVALID_ARGUMENT | <span class="b ok">PASÓ</span> |
| CF-03 | Un INQUILINO no puede pagar expensas | art. 2048 CCyC) (PERMISSION_DENIED | <span class="b ok">PASÓ</span> |
| CF-04 | Un propietario de otro edificio no puede pagar en este | PERMISSION_DENIED | <span class="b ok">PASÓ</span> |
| CF-05 | Propietario sin monto asignado es rechazado | FAILED_PRECONDITION | <span class="b ok">PASÓ</span> |
| CF-06 | Propietario válido: el servidor escribe el Payment con el monto de Firestore | amount=48250.5, status=A_VERIFICAR | <span class="b ok">PASÓ</span> |
| CF-07 | Sin credenciales de Mercado Pago la función responde 'unavailable' | no un error interno) (UNAVAILABLE | <span class="b ok">PASÓ</span> |
| CF-08 | No se puede volver a pagar un período ya PAGADO | FAILED_PRECONDITION | <span class="b ok">PASÓ</span> |
| CF-09 | Sólo quien reportó el ticket puede pagarlo | PERMISSION_DENIED | <span class="b ok">PASÓ</span> |
| CF-10 | Un ticket que no está A_COBRAR no se puede pagar | FAILED_PRECONDITION | <span class="b ok">PASÓ</span> |
| CF-11 | Ticket A_COBRAR: llega hasta Mercado Pago | 'unavailable' sin credenciales) (UNAVAILABLE | <span class="b ok">PASÓ</span> |
| CF-12 | Un aviso sin firma válida no confirma nada por sí solo: se consulta el pago a Mercado Pago | HTTP 500 | <span class="b ok">PASÓ</span> |
| CF-13 | Ese aviso no modifica ningún pago |  | <span class="b ok">PASÓ</span> |
| CF-14 | Votación vencida con 2 de 3 unidades y 8,95 de 12 de coeficiente: cierra y queda aprobada | approvedIndex=0, unidades=2,0, coef=8.95,0 | <span class="b ok">PASÓ</span> |
| CF-15 | Mayoría de coeficiente sin mayoría de unidades: cierra sin aprobar | doble mayoría) (isClosed=true, approvedIndex=null | <span class="b ok">PASÓ</span> |
| CF-16 | Una votación que todavía no venció sigue abierta |  | <span class="b ok">PASÓ</span> |
| CF-17 | Las publicaciones del muro de más de 30 días se borran; las recientes quedan |  | <span class="b ok">PASÓ</span> |
| CF-18 | onTicketCreated se dispara al crear un ticket y notifica a Administración |  | <span class="b ok">PASÓ</span> |
| CF-19 | onTicketStatusChanged se dispara al cambiar el estado y notifica a quien lo reportó |  | <span class="b ok">PASÓ</span> |
| CF-20 | closeExpiredVotes notifica el resultado al edificio |  | <span class="b ok">PASÓ</span> |
| CF-21 | sendDueDateReminders avisa el vencimiento de expensas |  | <span class="b ok">PASÓ</span> |
| CF-22 | sendBirthdayReminders avisa los cumpleaños del día |  | <span class="b ok">PASÓ</span> |
| CF-23 | Con credenciales, la preferencia lleva el monto del servidor y devuelve el enlace de pago | unit_price=48250.5 | <span class="b ok">PASÓ</span> |
| CF-24 | Un aviso con firma falsa de un pago que Mercado Pago no tiene, o con un id inválido, no confirma nada | HTTP 500 y 400 | <span class="b ok">PASÓ</span> |
| CF-25 | Un pago pendiente no se da por pagado | HTTP 200 | <span class="b ok">PASÓ</span> |
| CF-26 | Un pago aprobado por un monto distinto no salda las expensas | HTTP 200 | <span class="b ok">PASÓ</span> |
| CF-27 | Si la consulta a Mercado Pago falla, el webhook devuelve 500 para que reintente | HTTP 500 | <span class="b ok">PASÓ</span> |
| CF-28 | Aviso de un pago aprobado, aunque la firma no valide: Mercado Pago lo confirma y las expensas quedan PAGADO | HTTP 200, status=PAGADO, pago=101 | <span class="b ok">PASÓ</span> |
| CF-29 | El mismo aviso repetido no cambia el pago ya confirmado | HTTP 200 | <span class="b ok">PASÓ</span> |
| CF-30 | Pago de una reparación: el aviso firmado deja el ticket RESUELTO | HTTP 200, status=RESUELTO | <span class="b ok">PASÓ</span> |

### 5.4 Pruebas automatizadas de reglas de seguridad

Cada caso intenta una lectura o escritura con un usuario autenticado concreto contra el emulador y comprueba que la regla la permita o la rechace (`assertSucceeds` / `assertFails`).

| ID | Colección o campo | Caso | Resultado |
|---|---|---|---|
| CP-R-01 | users/{uid} — piso/letra (reemplaza a buildings/{id}/units) | el propio Inquilino puede escribir su piso y letra | <span class="b ok">PASÓ</span> |
| CP-R-02 | users/{uid} — piso/letra (reemplaza a buildings/{id}/units) | el Administrador del edificio puede escribir piso/letra de un inquilino ajeno | <span class="b ok">PASÓ</span> |
| CP-R-03 | users/{uid} — piso/letra (reemplaza a buildings/{id}/units) | un Administrador de otro edificio no puede escribir piso/letra de un inquilino ajeno | <span class="b ok">PASÓ</span> |
| CP-R-04 | users/{uid} — lectura de otros perfiles | el Administrador del edificio puede leer el perfil de otro usuario | <span class="b ok">PASÓ</span> |
| CP-R-05 | users/{uid} — lectura de otros perfiles | un Inquilino no puede leer el perfil de otro usuario | <span class="b ok">PASÓ</span> |
| CP-R-06 | users/{uid}.expensesAmount — la escritura real que mueve plata | un Administrador de otro edificio no puede actualizar expensesAmount de un inquilino ajeno | <span class="b ok">PASÓ</span> |
| CP-R-07 | users/{uid}.expensesAmount — la escritura real que mueve plata | el Administrador del edificio sí puede actualizar expensesAmount de su propio inquilino | <span class="b ok">PASÓ</span> |
| CP-R-08 | users/{uid}.coefficient — coeficiente de copropiedad (Unidades) | el Administrador del edificio puede cargar el coeficiente de su propio inquilino | <span class="b ok">PASÓ</span> |
| CP-R-09 | users/{uid}.coefficient — coeficiente de copropiedad (Unidades) | un Administrador de otro edificio no puede cargar el coeficiente de un inquilino ajeno | <span class="b ok">PASÓ</span> |
| CP-R-10 | users/{uid}.coefficient — coeficiente de copropiedad (Unidades) | el propio Inquilino NO puede cambiar su coeficiente | <span class="b ok">PASÓ</span> |
| CP-R-11 | users/{uid}.coefficient — coeficiente de copropiedad (Unidades) | el propio Inquilino puede seguir editando su piso/letra aunque nunca tuvo un coeficiente cargado | <span class="b ok">PASÓ</span> |
| CP-R-12 | roles de propiedad horizontal — PROPIETARIO, INQUILINO y consejo | una cuenta nueva sólo puede nacer INQUILINO (nadie se autodeclara propietario) | <span class="b ok">PASÓ</span> |
| CP-R-13 | roles de propiedad horizontal — PROPIETARIO, INQUILINO y consejo | el inquilino no puede pasarse a PROPIETARIO por su cuenta | <span class="b ok">PASÓ</span> |
| CP-R-14 | roles de propiedad horizontal — PROPIETARIO, INQUILINO y consejo | el Administrador pasa un inquilino a PROPIETARIO y lo marca como consejero | <span class="b ok">PASÓ</span> |
| CP-R-15 | roles de propiedad horizontal — PROPIETARIO, INQUILINO y consejo | un propietario no puede marcarse a sí mismo como consejero | <span class="b ok">PASÓ</span> |
| CP-R-16 | buildings/{buildingId}/votes/{id}/responses — un voto por unidad funcional | el propietario vota con el coeficiente de su unidad | <span class="b ok">PASÓ</span> |
| CP-R-17 | buildings/{buildingId}/votes/{id}/responses — un voto por unidad funcional | el propietario NO puede inflar el peso de su voto | <span class="b ok">PASÓ</span> |
| CP-R-18 | buildings/{buildingId}/votes/{id}/responses — un voto por unidad funcional | el inquilino (ocupante) NO vota | <span class="b ok">PASÓ</span> |
| CP-R-19 | buildings/{buildingId}/payments — expensas del propietario y control del consejo | el propietario registra el pago de sus expensas | <span class="b ok">PASÓ</span> |
| CP-R-20 | buildings/{buildingId}/payments — expensas del propietario y control del consejo | el inquilino NO paga expensas al consorcio | <span class="b ok">PASÓ</span> |
| CP-R-21 | buildings/{buildingId}/payments — expensas del propietario y control del consejo | un consejero lee los pagos de otros propietarios (art. 2064 CCyC) | <span class="b ok">PASÓ</span> |
| CP-R-22 | buildings/{buildingId}/payments — expensas del propietario y control del consejo | un propietario que no es consejero NO lee pagos ajenos | <span class="b ok">PASÓ</span> |
| CP-R-23 | buildings/{buildingId}/votes | el Administrador puede crear una votación con 2+ opciones | <span class="b ok">PASÓ</span> |
| CP-R-24 | buildings/{buildingId}/votes | una votación con menos de 2 opciones se rechaza | <span class="b ok">PASÓ</span> |
| CP-R-25 | buildings/{buildingId}/votes | un Inquilino no puede crear una votación | <span class="b ok">PASÓ</span> |
| CP-R-26 | buildings/{buildingId}/votes | el Administrador puede editar el tema de una votación existente | <span class="b ok">PASÓ</span> |
| CP-R-27 | buildings/{buildingId}/votes | el Administrador puede borrar una votación | <span class="b ok">PASÓ</span> |
| CP-R-28 | buildings/{buildingId}/votes | un usuario con rol ENCARGADO (eliminado) no puede crear una votación | <span class="b ok">PASÓ</span> |
| CP-R-29 | buildings/{buildingId}/posts — moderación y edición del propio autor | el Administrador puede aprobar una publicación pendiente | <span class="b ok">PASÓ</span> |
| CP-R-30 | buildings/{buildingId}/posts — moderación y edición del propio autor | un Inquilino no puede aprobar una publicación | <span class="b ok">PASÓ</span> |
| CP-R-31 | buildings/{buildingId}/posts — moderación y edición del propio autor | el autor puede editar su propia publicación mientras sigue PENDIENTE | <span class="b ok">PASÓ</span> |
| CP-R-32 | buildings/{buildingId}/posts — moderación y edición del propio autor | el autor NO puede editar su publicación una vez aprobada | <span class="b ok">PASÓ</span> |
| CP-R-33 | buildings/{buildingId}/posts — moderación y edición del propio autor | el autor NO puede auto-aprobarse la publicación al editarla | <span class="b ok">PASÓ</span> |
| CP-R-34 | buildings/{buildingId}/posts — moderación y edición del propio autor | otro Inquilino no puede editar una publicación que no es suya | <span class="b ok">PASÓ</span> |
| CP-R-35 | buildings/{buildingId}/posts — moderación y edición del propio autor | el autor puede borrar su propia publicación mientras sigue PENDIENTE | <span class="b ok">PASÓ</span> |
| CP-R-36 | buildings/{buildingId}/posts — moderación y edición del propio autor | el autor NO puede borrar su publicación una vez aprobada | <span class="b ok">PASÓ</span> |
| CP-R-37 | buildings/{buildingId}/posts — moderación y edición del propio autor | el Administrador puede borrar una publicación en cualquier estado | <span class="b ok">PASÓ</span> |
| CP-R-38 | providers/{providerId} | el Administrador puede dar de alta un proveedor | <span class="b ok">PASÓ</span> |
| CP-R-39 | providers/{providerId} | el Administrador puede editar y borrar un proveedor | <span class="b ok">PASÓ</span> |
| CP-R-40 | providers/{providerId} | un Inquilino no puede dar de alta un proveedor | <span class="b ok">PASÓ</span> |
| CP-R-41 | providers/{providerId} | un usuario con rol ENCARGADO (eliminado) no puede dar de alta un proveedor | <span class="b ok">PASÓ</span> |
| CP-R-42 | buildings/{buildingId}/residentProfiles | un Inquilino puede leer el perfil público de otro vecino del mismo edificio | <span class="b ok">PASÓ</span> |
| CP-R-43 | buildings/{buildingId}/residentProfiles | un usuario de otro edificio no puede leer residentProfiles de este edificio | <span class="b ok">PASÓ</span> |
| CP-R-44 | buildings/{buildingId}/residentProfiles | el propio usuario puede escribir su residentProfile | <span class="b ok">PASÓ</span> |
| CP-R-45 | buildings/{buildingId}/residentProfiles | un Inquilino no puede escribir el residentProfile de otro vecino | <span class="b ok">PASÓ</span> |
| CP-R-46 | buildings/{buildingId}/reservations — margen de 24 h (DEF-03) | el inquilino cancela su reserva con más de 24 h de anticipación | <span class="b ok">PASÓ</span> |
| CP-R-47 | buildings/{buildingId}/reservations — margen de 24 h (DEF-03) | el inquilino NO puede cancelar su reserva con menos de 24 h | <span class="b ok">PASÓ</span> |
| CP-R-48 | buildings/{buildingId}/reservations — margen de 24 h (DEF-03) | el inquilino NO puede editar su reserva con menos de 24 h | <span class="b ok">PASÓ</span> |
| CP-R-49 | buildings/{buildingId}/reservations — margen de 24 h (DEF-03) | el Administrador puede cancelar aunque falten menos de 24 h | <span class="b ok">PASÓ</span> |
| CP-R-50 | fondo de reserva — reserveFundMovements y expensasLiquidaciones | el Administrador registra el aporte del período | <span class="b ok">PASÓ</span> |
| CP-R-51 | fondo de reserva — reserveFundMovements y expensasLiquidaciones | el Administrador sobreescribe el aporte del mismo período al recalcular | <span class="b ok">PASÓ</span> |
| CP-R-52 | fondo de reserva — reserveFundMovements y expensasLiquidaciones | un retiro sin comprobante se rechaza | <span class="b ok">PASÓ</span> |
| CP-R-53 | fondo de reserva — reserveFundMovements y expensasLiquidaciones | un propietario lee el fondo pero no puede registrar movimientos | <span class="b ok">PASÓ</span> |
| CP-R-54 | fondo de reserva — reserveFundMovements y expensasLiquidaciones | el propietario lee su propio desglose, otro propietario no | <span class="b ok">PASÓ</span> |
| CP-R-55 | fondo de reserva — reserveFundMovements y expensasLiquidaciones | un no-administrador no puede escribir un desglose | <span class="b ok">PASÓ</span> |

### 5.5 Pruebas unitarias

| ID | Función | Caso | Resultado |
|---|---|---|---|
| CP-U-01 | `shiftPeriod` | suma un mes dentro del mismo año | <span class="b ok">PASÓ</span> |
| CP-U-02 | `shiftPeriod` | resta un mes dentro del mismo año | <span class="b ok">PASÓ</span> |
| CP-U-03 | `shiftPeriod` | diciembre + 1 pasa al enero del año siguiente | <span class="b ok">PASÓ</span> |
| CP-U-04 | `shiftPeriod` | enero - 1 pasa al diciembre del año anterior | <span class="b ok">PASÓ</span> |
| CP-U-05 | `daysUntilNextBirthday` | es 0 cuando el cumpleaños es hoy | <span class="b ok">PASÓ</span> |
| CP-U-06 | `daysUntilNextBirthday` | cuenta los días cuando el cumpleaños todavía no pasó este año | <span class="b ok">PASÓ</span> |
| CP-U-07 | `daysUntilNextBirthday` | salta al año que viene cuando el cumpleaños ya pasó este año | <span class="b ok">PASÓ</span> |
| CP-U-08 | `daysUntilNextBirthday` | funciona para un cumpleaños 29 de febrero contra un año no bisiesto (no debería tirar error) | <span class="b ok">PASÓ</span> |
| CP-U-09 | `isBirthdayToday` | true cuando mes y día coinciden, sin importar el año | <span class="b ok">PASÓ</span> |
| CP-U-10 | `isBirthdayToday` | false cuando el día no coincide | <span class="b ok">PASÓ</span> |
| CP-U-11 | `sortByUpcomingBirthday` | ordena por el más próximo primero y descarta los sin fecha | <span class="b ok">PASÓ</span> |
| CP-U-12 | `calcularExpensasLiquidacion` | reparte los gastos comunes del período según el coeficiente de cada uno | <span class="b ok">PASÓ</span> |
| CP-U-13 | `calcularExpensasLiquidacion` | un gasto imputado a un inquilino no entra en gastosComunes, se le suma completo sólo a él | <span class="b ok">PASÓ</span> |
| CP-U-14 | `calcularExpensasLiquidacion` | si falta el coeficiente de algún propietario con unidad asignada, no calcula nada | <span class="b ok">PASÓ</span> |
| CP-U-15 | `calcularExpensasLiquidacion` | un propietario sin piso/letra (sin unidad asignada todavía) no bloquea ni se calcula | <span class="b ok">PASÓ</span> |
| CP-U-16 | `calcularExpensasLiquidacion` | sólo entran los gastos VERIFICADO del período pedido | <span class="b ok">PASÓ</span> |
| CP-U-17 | `calcularExpensasLiquidacion` | no le liquida expensas a un INQUILINO aunque tenga unidad y coeficiente cargados | <span class="b ok">PASÓ</span> |
| CP-U-18 | `calcularExpensasLiquidacion` | un gasto imputado a un INQUILINO se le suma al propietario de su misma unidad | <span class="b ok">PASÓ</span> |
| CP-U-19 | `calcularExpensasLiquidacion` | un gasto individual sin propietario a quien cobrarle se informa, no se pierde en silencio | <span class="b ok">PASÓ</span> |
| CP-U-20 | `calcularExpensasLiquidacion — fondo de reserva (art. 2050 CCyC)` | suma el % sólo sobre la parte prorrateada, no sobre lo imputado individualmente | <span class="b ok">PASÓ</span> |
| CP-U-21 | `calcularExpensasLiquidacion — fondo de reserva (art. 2050 CCyC)` | las tres partes siempre suman exacto el total, aun con redondeo | <span class="b ok">PASÓ</span> |
| CP-U-22 | `calcularExpensasLiquidacion — fondo de reserva (art. 2050 CCyC)` | con el fondo inactivo (0 o ausente) el resultado es el de siempre | <span class="b ok">PASÓ</span> |
| CP-U-23 | `calcularExpensasLiquidacion — fondo de reserva (art. 2050 CCyC)` | sin gastos comunes en el período el aporte es 0 | <span class="b ok">PASÓ</span> |
| CP-U-24 | `paymentFilterStatus` | sin pago registrado devuelve SIN_PAGO | <span class="b ok">PASÓ</span> |
| CP-U-25 | `paymentFilterStatus` | pago PAGADO devuelve PAGADO | <span class="b ok">PASÓ</span> |
| CP-U-26 | `paymentFilterStatus` | pago A_VERIFICAR devuelve A_VERIFICAR | <span class="b ok">PASÓ</span> |
| CP-U-27 | `paymentFilterStatus` | pago RECHAZADO devuelve RECHAZADO | <span class="b ok">PASÓ</span> |
| CP-U-28 | `toPeriod` | formatea año y mes en hora local, no UTC | <span class="b ok">PASÓ</span> |
| CP-U-29 | `toPeriod` | meses de un dígito van con cero adelante | <span class="b ok">PASÓ</span> |
| CP-U-30 | `calcularRendicion` | suma sólo los VERIFICADO del período en totalVerificado | <span class="b ok">PASÓ</span> |
| CP-U-31 | `calcularRendicion` | los BLOQUEADO no entran en totalVerificado, pero sí en bloqueadoCount/bloqueadoTotal | <span class="b ok">PASÓ</span> |
| CP-U-32 | `calcularRendicion` | agrupa por categoría en el orden fijo del menú, categorías sin gasto no aparecen | <span class="b ok">PASÓ</span> |
| CP-U-33 | `calcularRendicion` | un mes sin ningún gasto VERIFICADO da total 0, no undefined | <span class="b ok">PASÓ</span> |
| CP-U-34 | `calcularRendicion` | una categoría fuera del enum (dato viejo, texto libre) cae en OTRO y entra en el desglose | <span class="b ok">PASÓ</span> |
| CP-U-35 | `calcularRendicion` | un mes sólo con BLOQUEADOs no se confunde con un mes sin gastos | <span class="b ok">PASÓ</span> |
| CP-U-36 | `reservationStartMs` | interpreta la fecha y la hora de inicio en hora de Buenos Aires (UTC-3) | <span class="b ok">PASÓ</span> |
| CP-U-37 | `reservationStartMs` | la franja nocturna toma la hora de inicio, no la de fin | <span class="b ok">PASÓ</span> |
| CP-U-38 | `reservationStartMs` | devuelve null con un formato ilegible | <span class="b ok">PASÓ</span> |
| CP-U-39 | `canModifyReservation` | permite con exactamente 24 h de anticipación | <span class="b ok">PASÓ</span> |
| CP-U-40 | `canModifyReservation` | rechaza con menos de 24 h | <span class="b ok">PASÓ</span> |
| CP-U-41 | `canModifyReservation` | rechaza una reserva que ya empezó | <span class="b ok">PASÓ</span> |
| CP-U-42 | `tallyVote — doble mayoría (art. 2060 CCyC)` | aprueba cuando la opción supera la mitad de unidades y de coeficientes | <span class="b ok">PASÓ</span> |
| CP-U-43 | `tallyVote — doble mayoría (art. 2060 CCyC)` | NO aprueba con mayoría de unidades pero no de coeficientes | <span class="b ok">PASÓ</span> |
| CP-U-44 | `tallyVote — doble mayoría (art. 2060 CCyC)` | NO aprueba con mayoría de coeficientes pero no de unidades | <span class="b ok">PASÓ</span> |
| CP-U-45 | `tallyVote — doble mayoría (art. 2060 CCyC)` | la mayoría se mide contra el total del edificio, no contra los votos emitidos | <span class="b ok">PASÓ</span> |
| CP-U-46 | `tallyVote — doble mayoría (art. 2060 CCyC)` | exactamente la mitad no alcanza: hace falta más de la mitad | <span class="b ok">PASÓ</span> |
| CP-U-47 | `tallyVote — doble mayoría (art. 2060 CCyC)` | ignora índices fuera de rango y votos sin coeficiente no suman peso | <span class="b ok">PASÓ</span> |
| CP-U-48 | `tallyVote — doble mayoría (art. 2060 CCyC)` | suma coeficientes decimales sin error de coma flotante | <span class="b ok">PASÓ</span> |

### 5.6 Pago con Mercado Pago en producción

Verificación manual del 12 y 13/12/2026 sobre lo publicado: la web `consorcio-transparente.web.app` y las Cloud Functions del proyecto `consorcio-transparente` (Node.js 22, us-central1). Mercado Pago se usó con **credenciales de prueba** de una aplicación de Checkout Pro: el checkout y la API son los reales, pero no se mueve dinero. No se suma a los 172 casos automatizados.

| ID | Caso | Pasos | Resultado obtenido | Resultado |
|---|---|---|---|---|
| PROD-01 | La propietaria inicia el pago de sus expensas | Inés Robledo (Propietario, 4B, expensas 2026-12 de $ 25.000) toca «Pagar con Mercado Pago» en «Mis expensas». | `createMercadoPagoPreference` crea la preferencia con el monto del servidor y la `notification_url` del webhook, y abre el checkout de Mercado Pago con «Expensas 2026-12» por $ 25.000. | <span class="b ok">PASÓ</span> |
| PROD-02 | Pago aprobado en el checkout | En el checkout, «Tarjeta» con la tarjeta de prueba de Mercado Pago y titular APRO, en una cuota. | «¡Listo! Tu pago ya se acreditó», operación 194989831890 por $ 25.000. | <span class="b ok">PASÓ</span> |
| PROD-03 | Mercado Pago avisa y las expensas quedan pagadas | Mercado Pago notifica el pago a `mercadoPagoWebhook`; el webhook consulta la operación a la API de Mercado Pago. | El aviso llegó al webhook publicado. La primera vez la función lo rechazó por la firma (DEF-08); con la corrección, ese mismo aviso se volvió a enviar al webhook, que consultó la operación, la encontró aprobada por $ 25.000 y dejó las expensas 2026-12 de Inés en **Pagado**, visible en la web. | <span class="b ok">PASÓ</span> |

Fuente: registros de `mercadoPagoWebhook` (Cloud Logging) · Firestore `buildings/{id}/payments/{uid}_2026-12` · functions/index.js

## 6. Defectos encontrados

Las pruebas de la primera corrida (01/12/2026) encontraron dos defectos; el tercero surgió de la revisión del código los tres siguientes de las pruebas de la APK contra Firebase del 11 y 12/12/2026, el séptimo de la revisión del dominio del 12/12/2026 y el último del pago con Mercado Pago en producción (13/12/2026). Los ocho están corregidos y sus casos se volvieron a ejecutar con resultado aprobado.

| ID | Caso | Severidad | Descripción | Causa | Corrección | Estado |
|---|---|---|---|---|---|---|
| DEF-01 | E2E-01 | Media | Al registrarse con un código de edificio inexistente no se mostraba ningún aviso: la cuenta se creaba, se iniciaba sesión y el usuario veía «Tu usuario todavía no está asignado a un edificio.» sin saber por qué. | `RegisterPage.tsx`: `createUserWithEmailAndPassword` inicia sesión y el `<Navigate to="/">` redirigía antes de mostrar el error o «Cuenta creada». | La redirección se suspende mientras dura el alta (`registering`); con código inválido se muestra «Cuenta creada, sin edificio» y el botón «Entrar». | <span class="b ok">CORREGIDO</span> |
| DEF-02 | CP-A-14 | Baja | En Inicio de la APK, «Expensas del mes» mostraba siempre $ 0,00. | `DashboardFragment.kt`: `currencyFormat.format(0)`. | Se muestra `data.user.expensesAmount`; vuelto a verificar contra Firebase en CP-A-14 y CP-A-15. | <span class="b ok">CORREGIDO</span> |
| DEF-03 | Revisión de código | Baja | El margen de 24 horas para cancelar una reserva sólo lo controla la app Android; la web y las reglas permiten cancelar en cualquier momento. | `ReservasActivity.canModify` sin equivalente en `ReservasPage.tsx` ni en `firestore.rules`. | La regla de `reservations` exige `request.time + 24 h <= inicio de la franja` para el autor (el Administrador puede siempre); la web usa `canModifyReservation` (`lib/reservas.ts`). Verificado por 4 casos de reglas, 6 unitarios y E2E-17. | <span class="b ok">CORREGIDO</span> |
| DEF-04 | CP-A-17 | Media | En la APK contra Firebase, «Pagar con Mercado Pago» fallaba con «Please set a valid API key» sin llegar a la Cloud Function. | `app/src/emulator/google-services.json` tenía la clave ficticia `demo-api-key`; el SDK de Functions pide un token de Firebase Installations, que rechaza claves sin el formato de una clave de Google. Auth y Firestore no lo validan, por eso el resto de la app funcionaba. | Clave ficticia con formato válido (no es una credencial real). La llamada llega a `createMercadoPagoPreference`, que registra el pago y consulta a Mercado Pago. | <span class="b ok">CORREGIDO</span> |
| DEF-05 | CP-A-11 | Media | El «Panel de cobros» de la APK listaba también a los inquilinos, como «Pendiente», aunque no pagan expensas; y los pagos rechazados figuraban como «Pendiente». | `CobrosViewModel.kt` armaba una fila por residente sin filtrar por rol; `CobroAdapter.kt` no contemplaba el estado RECHAZADO. | El panel lista sólo propietarios y muestra «Rechazado», igual que la web. | <span class="b ok">CORREGIDO</span> |
| DEF-06 | CP-A-01 | Baja | En Inicio de la APK la unidad aparecía siempre como «Dto. -». | `DashboardFragment.kt` leía `users.unitId`, un campo heredado que ya no se carga; la unidad está en `floor` y `letter`. | `User.unitLabel()` arma la unidad con piso y letra («4B»), igual que la web. | <span class="b ok">CORREGIDO</span> |
| DEF-07 | Revisión de código | Media | Si el reclamo lo había hecho un inquilino y el Administrador marcaba el gasto como individual, no se le cobraba a nadie. | La app guarda en `imputedToUid` a quien reportó, y `calcularExpensasLiquidacion` sólo sumaba los gastos imputados a un propietario. | El cálculo busca al propietario de la misma unidad (piso y letra) y le suma el gasto (art. 2048 CCyC); si la unidad no tiene propietario registrado, «Gastos del mes» lo avisa. Verificado por 2 casos unitarios y E2E-19. | <span class="b ok">CORREGIDO</span> |
| DEF-08 | PROD-03 | Alta | Con Mercado Pago real, un pago aprobado quedaba «A verificar»: el webhook no se enteraba o rechazaba el aviso. | Las preferencias no llevaban `notification_url` (faltaba `MERCADO_PAGO_WEBHOOK_URL` en el proyecto real) y la URL cargada en el panel de Mercado Pago no avisó; y el webhook exigía la firma, pero el panel de Mercado Pago no deja ver la clave secreta (sólo restablecerla), así que todo aviso real se rechazaba con 401. | `functions/.env.consorcio-transparente` fija la URL que viaja en cada preferencia; el webhook confirma cada pago consultándolo a la API de Mercado Pago con el access token y cruzándolo con método, monto y estado (la firma se valida y se registra, pero no es requisito) y rechaza un id no numérico. Verificado por CF-12, CF-24, CF-28 y PROD-03. | <span class="b ok">CORREGIDO</span> |

## 7. Limitaciones

1. **Mercado Pago en producción, con alcance acotado**: el pago de expensas se probó de punta a punta en producción con credenciales de prueba (PROD-01 a PROD-03), sin dinero real. No se probaron en producción el pago de un reclamo (lo cubre CF-30 contra la API simulada) ni el pago iniciado desde la APK (CP-A-17 llega hasta la Cloud Function contra el emulador; el webhook y la confirmación son los mismos). El aviso de la operación 194989831890 llegó antes de la corrección de DEF-08 y se reenvió al webhook corregido; el próximo pago lo confirma el aviso de Mercado Pago sin intervención.
2. **Notificaciones push**: FCM no tiene emulador; se verificó que cada función llega al envío (CF-18 a CF-22), no la llegada al teléfono.
3. **App Android sin tests unitarios**: se cubre con recorridos automatizados por adb, que dependen de la interfaz.
4. **Validación nativa del navegador**: en tres formularios (registro, votación, proveedor) el atributo `required`/`minLength` del HTML bloquea el envío antes que el mensaje propio de la app; los casos E2E-02, E2E-09 y E2E-13 verifican ese comportamiento, que es el que ve el usuario.
5. Las pruebas de punta a punta usan Chromium; no se probaron Firefox ni Safari.

## 8. Anexo: listado completo de casos

| ID | Tipo | Grupo | Caso | Resultado |
|---|---|---|---|---|
| E2E-01 | Punta a punta | Registro | Registro con código de edificio inexistente | <span class="b ok">PASÓ</span> |
| E2E-02 | Punta a punta | Registro | Registro con contraseña de menos de 6 caracteres | <span class="b ok">PASÓ</span> |
| E2E-03 | Punta a punta | Registro | Registro válido con código de edificio | <span class="b ok">PASÓ</span> |
| E2E-04 | Punta a punta | Ingreso | Ingreso con contraseña incorrecta | <span class="b ok">PASÓ</span> |
| E2E-05 | Punta a punta | Seguridad por rol | Inquilino no accede a una ruta del Administrador | <span class="b ok">PASÓ</span> |
| E2E-06 | Punta a punta | Gastos (HU-01) | Administrador carga un gasto sin comprobante: queda Bloqueado | <span class="b ok">PASÓ</span> |
| E2E-07 | Punta a punta | Muro (HU-05) | Inquilino publica un aviso: queda pendiente y no se ve en el muro | <span class="b ok">PASÓ</span> |
| E2E-08 | Punta a punta | Muro (HU-05) | Administrador aprueba el aviso y el Inquilino lo ve en el muro | <span class="b ok">PASÓ</span> |
| E2E-09 | Punta a punta | Votaciones (HU-02) | Administrador intenta crear una votación sin tema | <span class="b ok">PASÓ</span> |
| E2E-10 | Punta a punta | Votaciones (HU-02) | Propietario vota por su unidad y no puede volver a votar | <span class="b ok">PASÓ</span> |
| E2E-11 | Punta a punta | Reservas (HU-06) | Un vecino reserva una franja y otro la ve ocupada | <span class="b ok">PASÓ</span> |
| E2E-12 | Punta a punta | Reclamos (HU-10) | Reclamo derivado a proveedor sin elegir proveedor | <span class="b ok">PASÓ</span> |
| E2E-13 | Punta a punta | Proveedores (HU-08) | Administrador da de alta un proveedor sin teléfono | <span class="b ok">PASÓ</span> |
| E2E-14 | Punta a punta | Rendición de cuentas | Rendición de cuentas excluye gastos sin comprobante | <span class="b ok">PASÓ</span> |
| E2E-15 | Punta a punta | Registro y marco legal | Registro sin aceptar términos y política de privacidad | <span class="b ok">PASÓ</span> |
| E2E-16 | Punta a punta | Seguridad por rol | Un Inquilino no puede votar ni pagar expensas | <span class="b ok">PASÓ</span> |
| E2E-17 | Punta a punta | Reservas (HU-06) | No se puede cancelar una reserva a menos de 24 horas | <span class="b ok">PASÓ</span> |
| E2E-18 | Punta a punta | Consejo de propietarios | Consejo de propietarios controla la recaudación | <span class="b ok">PASÓ</span> |
| E2E-19 | Punta a punta | Expensas (HU-01 / HU-03) | El gasto individual de un inquilino lo paga el propietario de su unidad | <span class="b ok">PASÓ</span> |
| CP-A-01 | APK contra Firebase | Inquilino | Ingreso del Inquilino | <span class="b ok">PASÓ</span> |
| CP-A-02 | APK contra Firebase | Visitante | Ingreso con campos vacíos | <span class="b ok">PASÓ</span> |
| CP-A-03 | APK contra Firebase | Inquilino y Administrador | Menú «Más» según el rol | <span class="b ok">PASÓ</span> |
| CP-A-04 | APK contra Firebase | Propietario | No se puede votar dos veces | <span class="b ok">PASÓ</span> |
| CP-A-05 | APK contra Firebase | Inquilino | Proponer una publicación | <span class="b ok">PASÓ</span> |
| CP-A-06 | APK contra Firebase | Administrador | Cola de moderación | <span class="b ok">PASÓ</span> |
| CP-A-07 | APK contra Firebase | Administrador | Formulario de gasto con comprobante obligatorio | <span class="b ok">PASÓ</span> |
| CP-A-08 | APK contra Firebase | Inquilino | Modo simple | <span class="b ok">PASÓ</span> |
| CP-A-09 | APK contra Firebase | Propietario | Historial de pagos de 12 meses | <span class="b ok">PASÓ</span> |
| CP-A-10 | APK contra Firebase | Administrador | Configuración del edificio | <span class="b ok">PASÓ</span> |
| CP-A-11 | APK contra Firebase | Administrador | Panel de cobros | <span class="b ok">PASÓ</span> |
| CP-A-12 | APK contra Firebase | Administrador | Detalle de ticket para el Administrador | <span class="b ok">PASÓ</span> |
| CP-A-13 | APK contra Firebase | Inquilino | Protocolo de emergencia sin conexión | <span class="b ok">PASÓ</span> |
| CP-A-14 | APK contra Firebase | Propietario | Métrica «Expensas del mes» en Inicio | <span class="b ok">PASÓ</span> |
| CP-A-15 | APK contra Firebase | Propietario | Ingreso de la propietaria contra Firebase | <span class="b ok">PASÓ</span> |
| CP-A-16 | APK contra Firebase | Propietario | Voto por unidad registrado en Firestore | <span class="b ok">PASÓ</span> |
| CP-A-17 | APK contra Firebase | Propietario | Pago con Mercado Pago contra la Cloud Function | <span class="b ok">PASÓ</span> |
| CP-A-18 | APK contra Firebase | Inquilino | La inquilina no paga expensas ni vota | <span class="b ok">PASÓ</span> |
| CP-A-19 | APK contra Firebase | Administrador | Roles en «Vecinos y montos» | <span class="b ok">PASÓ</span> |
| CP-A-20 | APK contra Firebase | Visitante | Registro sin aceptar términos | <span class="b ok">PASÓ</span> |
| CF-01 | Cloud Functions | Servidor | Pagar expensas sin sesión es rechazado | <span class="b ok">PASÓ</span> |
| CF-02 | Cloud Functions | Servidor | Período con formato inválido es rechazado | <span class="b ok">PASÓ</span> |
| CF-03 | Cloud Functions | Servidor | Un INQUILINO no puede pagar expensas | <span class="b ok">PASÓ</span> |
| CF-04 | Cloud Functions | Servidor | Un propietario de otro edificio no puede pagar en este | <span class="b ok">PASÓ</span> |
| CF-05 | Cloud Functions | Servidor | Propietario sin monto asignado es rechazado | <span class="b ok">PASÓ</span> |
| CF-06 | Cloud Functions | Servidor | Propietario válido: el servidor escribe el Payment con el monto de Firestore | <span class="b ok">PASÓ</span> |
| CF-07 | Cloud Functions | Servidor | Sin credenciales de Mercado Pago la función responde 'unavailable' | <span class="b ok">PASÓ</span> |
| CF-08 | Cloud Functions | Servidor | No se puede volver a pagar un período ya PAGADO | <span class="b ok">PASÓ</span> |
| CF-09 | Cloud Functions | Servidor | Sólo quien reportó el ticket puede pagarlo | <span class="b ok">PASÓ</span> |
| CF-10 | Cloud Functions | Servidor | Un ticket que no está A_COBRAR no se puede pagar | <span class="b ok">PASÓ</span> |
| CF-11 | Cloud Functions | Servidor | Ticket A_COBRAR: llega hasta Mercado Pago | <span class="b ok">PASÓ</span> |
| CF-12 | Cloud Functions | Servidor | Un aviso sin firma válida no confirma nada por sí solo: se consulta el pago a Mercado Pago | <span class="b ok">PASÓ</span> |
| CF-13 | Cloud Functions | Servidor | Ese aviso no modifica ningún pago | <span class="b ok">PASÓ</span> |
| CF-14 | Cloud Functions | Servidor | Votación vencida con 2 de 3 unidades y 8,95 de 12 de coeficiente: cierra y queda aprobada | <span class="b ok">PASÓ</span> |
| CF-15 | Cloud Functions | Servidor | Mayoría de coeficiente sin mayoría de unidades: cierra sin aprobar | <span class="b ok">PASÓ</span> |
| CF-16 | Cloud Functions | Servidor | Una votación que todavía no venció sigue abierta | <span class="b ok">PASÓ</span> |
| CF-17 | Cloud Functions | Servidor | Las publicaciones del muro de más de 30 días se borran; las recientes quedan | <span class="b ok">PASÓ</span> |
| CF-18 | Cloud Functions | Servidor | onTicketCreated se dispara al crear un ticket y notifica a Administración | <span class="b ok">PASÓ</span> |
| CF-19 | Cloud Functions | Servidor | onTicketStatusChanged se dispara al cambiar el estado y notifica a quien lo reportó | <span class="b ok">PASÓ</span> |
| CF-20 | Cloud Functions | Servidor | closeExpiredVotes notifica el resultado al edificio | <span class="b ok">PASÓ</span> |
| CF-21 | Cloud Functions | Servidor | sendDueDateReminders avisa el vencimiento de expensas | <span class="b ok">PASÓ</span> |
| CF-22 | Cloud Functions | Servidor | sendBirthdayReminders avisa los cumpleaños del día | <span class="b ok">PASÓ</span> |
| CF-23 | Cloud Functions | Servidor | Con credenciales, la preferencia lleva el monto del servidor y devuelve el enlace de pago | <span class="b ok">PASÓ</span> |
| CF-24 | Cloud Functions | Servidor | Un aviso con firma falsa de un pago que Mercado Pago no tiene, o con un id inválido, no confirma nada | <span class="b ok">PASÓ</span> |
| CF-25 | Cloud Functions | Servidor | Un pago pendiente no se da por pagado | <span class="b ok">PASÓ</span> |
| CF-26 | Cloud Functions | Servidor | Un pago aprobado por un monto distinto no salda las expensas | <span class="b ok">PASÓ</span> |
| CF-27 | Cloud Functions | Servidor | Si la consulta a Mercado Pago falla, el webhook devuelve 500 para que reintente | <span class="b ok">PASÓ</span> |
| CF-28 | Cloud Functions | Servidor | Aviso de un pago aprobado, aunque la firma no valide: Mercado Pago lo confirma y las expensas quedan PAGADO | <span class="b ok">PASÓ</span> |
| CF-29 | Cloud Functions | Servidor | El mismo aviso repetido no cambia el pago ya confirmado | <span class="b ok">PASÓ</span> |
| CF-30 | Cloud Functions | Servidor | Pago de una reparación: el aviso firmado deja el ticket RESUELTO | <span class="b ok">PASÓ</span> |
| CP-R-01 | Reglas | Reglas de seguridad | el propio Inquilino puede escribir su piso y letra | <span class="b ok">PASÓ</span> |
| CP-R-02 | Reglas | Reglas de seguridad | el Administrador del edificio puede escribir piso/letra de un inquilino ajeno | <span class="b ok">PASÓ</span> |
| CP-R-03 | Reglas | Reglas de seguridad | un Administrador de otro edificio no puede escribir piso/letra de un inquilino ajeno | <span class="b ok">PASÓ</span> |
| CP-R-04 | Reglas | Reglas de seguridad | el Administrador del edificio puede leer el perfil de otro usuario | <span class="b ok">PASÓ</span> |
| CP-R-05 | Reglas | Reglas de seguridad | un Inquilino no puede leer el perfil de otro usuario | <span class="b ok">PASÓ</span> |
| CP-R-06 | Reglas | Reglas de seguridad | un Administrador de otro edificio no puede actualizar expensesAmount de un inquilino ajeno | <span class="b ok">PASÓ</span> |
| CP-R-07 | Reglas | Reglas de seguridad | el Administrador del edificio sí puede actualizar expensesAmount de su propio inquilino | <span class="b ok">PASÓ</span> |
| CP-R-08 | Reglas | Reglas de seguridad | el Administrador del edificio puede cargar el coeficiente de su propio inquilino | <span class="b ok">PASÓ</span> |
| CP-R-09 | Reglas | Reglas de seguridad | un Administrador de otro edificio no puede cargar el coeficiente de un inquilino ajeno | <span class="b ok">PASÓ</span> |
| CP-R-10 | Reglas | Reglas de seguridad | el propio Inquilino NO puede cambiar su coeficiente | <span class="b ok">PASÓ</span> |
| CP-R-11 | Reglas | Reglas de seguridad | el propio Inquilino puede seguir editando su piso/letra aunque nunca tuvo un coeficiente cargado | <span class="b ok">PASÓ</span> |
| CP-R-12 | Reglas | Reglas de seguridad | una cuenta nueva sólo puede nacer INQUILINO (nadie se autodeclara propietario) | <span class="b ok">PASÓ</span> |
| CP-R-13 | Reglas | Reglas de seguridad | el inquilino no puede pasarse a PROPIETARIO por su cuenta | <span class="b ok">PASÓ</span> |
| CP-R-14 | Reglas | Reglas de seguridad | el Administrador pasa un inquilino a PROPIETARIO y lo marca como consejero | <span class="b ok">PASÓ</span> |
| CP-R-15 | Reglas | Reglas de seguridad | un propietario no puede marcarse a sí mismo como consejero | <span class="b ok">PASÓ</span> |
| CP-R-16 | Reglas | Reglas de seguridad | el propietario vota con el coeficiente de su unidad | <span class="b ok">PASÓ</span> |
| CP-R-17 | Reglas | Reglas de seguridad | el propietario NO puede inflar el peso de su voto | <span class="b ok">PASÓ</span> |
| CP-R-18 | Reglas | Reglas de seguridad | el inquilino (ocupante) NO vota | <span class="b ok">PASÓ</span> |
| CP-R-19 | Reglas | Reglas de seguridad | el propietario registra el pago de sus expensas | <span class="b ok">PASÓ</span> |
| CP-R-20 | Reglas | Reglas de seguridad | el inquilino NO paga expensas al consorcio | <span class="b ok">PASÓ</span> |
| CP-R-21 | Reglas | Reglas de seguridad | un consejero lee los pagos de otros propietarios (art. 2064 CCyC) | <span class="b ok">PASÓ</span> |
| CP-R-22 | Reglas | Reglas de seguridad | un propietario que no es consejero NO lee pagos ajenos | <span class="b ok">PASÓ</span> |
| CP-R-23 | Reglas | Reglas de seguridad | el Administrador puede crear una votación con 2+ opciones | <span class="b ok">PASÓ</span> |
| CP-R-24 | Reglas | Reglas de seguridad | una votación con menos de 2 opciones se rechaza | <span class="b ok">PASÓ</span> |
| CP-R-25 | Reglas | Reglas de seguridad | un Inquilino no puede crear una votación | <span class="b ok">PASÓ</span> |
| CP-R-26 | Reglas | Reglas de seguridad | el Administrador puede editar el tema de una votación existente | <span class="b ok">PASÓ</span> |
| CP-R-27 | Reglas | Reglas de seguridad | el Administrador puede borrar una votación | <span class="b ok">PASÓ</span> |
| CP-R-28 | Reglas | Reglas de seguridad | un usuario con rol ENCARGADO (eliminado) no puede crear una votación | <span class="b ok">PASÓ</span> |
| CP-R-29 | Reglas | Reglas de seguridad | el Administrador puede aprobar una publicación pendiente | <span class="b ok">PASÓ</span> |
| CP-R-30 | Reglas | Reglas de seguridad | un Inquilino no puede aprobar una publicación | <span class="b ok">PASÓ</span> |
| CP-R-31 | Reglas | Reglas de seguridad | el autor puede editar su propia publicación mientras sigue PENDIENTE | <span class="b ok">PASÓ</span> |
| CP-R-32 | Reglas | Reglas de seguridad | el autor NO puede editar su publicación una vez aprobada | <span class="b ok">PASÓ</span> |
| CP-R-33 | Reglas | Reglas de seguridad | el autor NO puede auto-aprobarse la publicación al editarla | <span class="b ok">PASÓ</span> |
| CP-R-34 | Reglas | Reglas de seguridad | otro Inquilino no puede editar una publicación que no es suya | <span class="b ok">PASÓ</span> |
| CP-R-35 | Reglas | Reglas de seguridad | el autor puede borrar su propia publicación mientras sigue PENDIENTE | <span class="b ok">PASÓ</span> |
| CP-R-36 | Reglas | Reglas de seguridad | el autor NO puede borrar su publicación una vez aprobada | <span class="b ok">PASÓ</span> |
| CP-R-37 | Reglas | Reglas de seguridad | el Administrador puede borrar una publicación en cualquier estado | <span class="b ok">PASÓ</span> |
| CP-R-38 | Reglas | Reglas de seguridad | el Administrador puede dar de alta un proveedor | <span class="b ok">PASÓ</span> |
| CP-R-39 | Reglas | Reglas de seguridad | el Administrador puede editar y borrar un proveedor | <span class="b ok">PASÓ</span> |
| CP-R-40 | Reglas | Reglas de seguridad | un Inquilino no puede dar de alta un proveedor | <span class="b ok">PASÓ</span> |
| CP-R-41 | Reglas | Reglas de seguridad | un usuario con rol ENCARGADO (eliminado) no puede dar de alta un proveedor | <span class="b ok">PASÓ</span> |
| CP-R-42 | Reglas | Reglas de seguridad | un Inquilino puede leer el perfil público de otro vecino del mismo edificio | <span class="b ok">PASÓ</span> |
| CP-R-43 | Reglas | Reglas de seguridad | un usuario de otro edificio no puede leer residentProfiles de este edificio | <span class="b ok">PASÓ</span> |
| CP-R-44 | Reglas | Reglas de seguridad | el propio usuario puede escribir su residentProfile | <span class="b ok">PASÓ</span> |
| CP-R-45 | Reglas | Reglas de seguridad | un Inquilino no puede escribir el residentProfile de otro vecino | <span class="b ok">PASÓ</span> |
| CP-R-46 | Reglas | Reglas de seguridad | el inquilino cancela su reserva con más de 24 h de anticipación | <span class="b ok">PASÓ</span> |
| CP-R-47 | Reglas | Reglas de seguridad | el inquilino NO puede cancelar su reserva con menos de 24 h | <span class="b ok">PASÓ</span> |
| CP-R-48 | Reglas | Reglas de seguridad | el inquilino NO puede editar su reserva con menos de 24 h | <span class="b ok">PASÓ</span> |
| CP-R-49 | Reglas | Reglas de seguridad | el Administrador puede cancelar aunque falten menos de 24 h | <span class="b ok">PASÓ</span> |
| CP-R-50 | Reglas | Reglas de seguridad | el Administrador registra el aporte del período | <span class="b ok">PASÓ</span> |
| CP-R-51 | Reglas | Reglas de seguridad | el Administrador sobreescribe el aporte del mismo período al recalcular | <span class="b ok">PASÓ</span> |
| CP-R-52 | Reglas | Reglas de seguridad | un retiro sin comprobante se rechaza | <span class="b ok">PASÓ</span> |
| CP-R-53 | Reglas | Reglas de seguridad | un propietario lee el fondo pero no puede registrar movimientos | <span class="b ok">PASÓ</span> |
| CP-R-54 | Reglas | Reglas de seguridad | el propietario lee su propio desglose, otro propietario no | <span class="b ok">PASÓ</span> |
| CP-R-55 | Reglas | Reglas de seguridad | un no-administrador no puede escribir un desglose | <span class="b ok">PASÓ</span> |
| CP-U-01 | Unitaria | Navegación de períodos | suma un mes dentro del mismo año | <span class="b ok">PASÓ</span> |
| CP-U-02 | Unitaria | Navegación de períodos | resta un mes dentro del mismo año | <span class="b ok">PASÓ</span> |
| CP-U-03 | Unitaria | Navegación de períodos | diciembre + 1 pasa al enero del año siguiente | <span class="b ok">PASÓ</span> |
| CP-U-04 | Unitaria | Navegación de períodos | enero - 1 pasa al diciembre del año anterior | <span class="b ok">PASÓ</span> |
| CP-U-05 | Unitaria | Cumpleaños | es 0 cuando el cumpleaños es hoy | <span class="b ok">PASÓ</span> |
| CP-U-06 | Unitaria | Cumpleaños | cuenta los días cuando el cumpleaños todavía no pasó este año | <span class="b ok">PASÓ</span> |
| CP-U-07 | Unitaria | Cumpleaños | salta al año que viene cuando el cumpleaños ya pasó este año | <span class="b ok">PASÓ</span> |
| CP-U-08 | Unitaria | Cumpleaños | funciona para un cumpleaños 29 de febrero contra un año no bisiesto (no debería tirar error) | <span class="b ok">PASÓ</span> |
| CP-U-09 | Unitaria | Cumpleaños | true cuando mes y día coinciden, sin importar el año | <span class="b ok">PASÓ</span> |
| CP-U-10 | Unitaria | Cumpleaños | false cuando el día no coincide | <span class="b ok">PASÓ</span> |
| CP-U-11 | Unitaria | Cumpleaños | ordena por el más próximo primero y descarta los sin fecha | <span class="b ok">PASÓ</span> |
| CP-U-12 | Unitaria | Cálculo de expensas | reparte los gastos comunes del período según el coeficiente de cada uno | <span class="b ok">PASÓ</span> |
| CP-U-13 | Unitaria | Cálculo de expensas | un gasto imputado a un inquilino no entra en gastosComunes, se le suma completo sólo a él | <span class="b ok">PASÓ</span> |
| CP-U-14 | Unitaria | Cálculo de expensas | si falta el coeficiente de algún propietario con unidad asignada, no calcula nada | <span class="b ok">PASÓ</span> |
| CP-U-15 | Unitaria | Cálculo de expensas | un propietario sin piso/letra (sin unidad asignada todavía) no bloquea ni se calcula | <span class="b ok">PASÓ</span> |
| CP-U-16 | Unitaria | Cálculo de expensas | sólo entran los gastos VERIFICADO del período pedido | <span class="b ok">PASÓ</span> |
| CP-U-17 | Unitaria | Cálculo de expensas | no le liquida expensas a un INQUILINO aunque tenga unidad y coeficiente cargados | <span class="b ok">PASÓ</span> |
| CP-U-18 | Unitaria | Cálculo de expensas | un gasto imputado a un INQUILINO se le suma al propietario de su misma unidad | <span class="b ok">PASÓ</span> |
| CP-U-19 | Unitaria | Cálculo de expensas | un gasto individual sin propietario a quien cobrarle se informa, no se pierde en silencio | <span class="b ok">PASÓ</span> |
| CP-U-20 | Unitaria | Cálculo de expensas | suma el % sólo sobre la parte prorrateada, no sobre lo imputado individualmente | <span class="b ok">PASÓ</span> |
| CP-U-21 | Unitaria | Cálculo de expensas | las tres partes siempre suman exacto el total, aun con redondeo | <span class="b ok">PASÓ</span> |
| CP-U-22 | Unitaria | Cálculo de expensas | con el fondo inactivo (0 o ausente) el resultado es el de siempre | <span class="b ok">PASÓ</span> |
| CP-U-23 | Unitaria | Cálculo de expensas | sin gastos comunes en el período el aporte es 0 | <span class="b ok">PASÓ</span> |
| CP-U-24 | Unitaria | Filtro de pagos | sin pago registrado devuelve SIN_PAGO | <span class="b ok">PASÓ</span> |
| CP-U-25 | Unitaria | Filtro de pagos | pago PAGADO devuelve PAGADO | <span class="b ok">PASÓ</span> |
| CP-U-26 | Unitaria | Filtro de pagos | pago A_VERIFICAR devuelve A_VERIFICAR | <span class="b ok">PASÓ</span> |
| CP-U-27 | Unitaria | Filtro de pagos | pago RECHAZADO devuelve RECHAZADO | <span class="b ok">PASÓ</span> |
| CP-U-28 | Unitaria | Períodos AAAA-MM | formatea año y mes en hora local, no UTC | <span class="b ok">PASÓ</span> |
| CP-U-29 | Unitaria | Períodos AAAA-MM | meses de un dígito van con cero adelante | <span class="b ok">PASÓ</span> |
| CP-U-30 | Unitaria | Rendición de cuentas | suma sólo los VERIFICADO del período en totalVerificado | <span class="b ok">PASÓ</span> |
| CP-U-31 | Unitaria | Rendición de cuentas | los BLOQUEADO no entran en totalVerificado, pero sí en bloqueadoCount/bloqueadoTotal | <span class="b ok">PASÓ</span> |
| CP-U-32 | Unitaria | Rendición de cuentas | agrupa por categoría en el orden fijo del menú, categorías sin gasto no aparecen | <span class="b ok">PASÓ</span> |
| CP-U-33 | Unitaria | Rendición de cuentas | un mes sin ningún gasto VERIFICADO da total 0, no undefined | <span class="b ok">PASÓ</span> |
| CP-U-34 | Unitaria | Rendición de cuentas | una categoría fuera del enum (dato viejo, texto libre) cae en OTRO y entra en el desglose | <span class="b ok">PASÓ</span> |
| CP-U-35 | Unitaria | Rendición de cuentas | un mes sólo con BLOQUEADOs no se confunde con un mes sin gastos | <span class="b ok">PASÓ</span> |
| CP-U-36 | Unitaria | Margen de 24 h de reservas | interpreta la fecha y la hora de inicio en hora de Buenos Aires (UTC-3) | <span class="b ok">PASÓ</span> |
| CP-U-37 | Unitaria | Margen de 24 h de reservas | la franja nocturna toma la hora de inicio, no la de fin | <span class="b ok">PASÓ</span> |
| CP-U-38 | Unitaria | Margen de 24 h de reservas | devuelve null con un formato ilegible | <span class="b ok">PASÓ</span> |
| CP-U-39 | Unitaria | Margen de 24 h de reservas | permite con exactamente 24 h de anticipación | <span class="b ok">PASÓ</span> |
| CP-U-40 | Unitaria | Margen de 24 h de reservas | rechaza con menos de 24 h | <span class="b ok">PASÓ</span> |
| CP-U-41 | Unitaria | Margen de 24 h de reservas | rechaza una reserva que ya empezó | <span class="b ok">PASÓ</span> |
| CP-U-42 | Unitaria | Doble mayoría | aprueba cuando la opción supera la mitad de unidades y de coeficientes | <span class="b ok">PASÓ</span> |
| CP-U-43 | Unitaria | Doble mayoría | NO aprueba con mayoría de unidades pero no de coeficientes | <span class="b ok">PASÓ</span> |
| CP-U-44 | Unitaria | Doble mayoría | NO aprueba con mayoría de coeficientes pero no de unidades | <span class="b ok">PASÓ</span> |
| CP-U-45 | Unitaria | Doble mayoría | la mayoría se mide contra el total del edificio, no contra los votos emitidos | <span class="b ok">PASÓ</span> |
| CP-U-46 | Unitaria | Doble mayoría | exactamente la mitad no alcanza: hace falta más de la mitad | <span class="b ok">PASÓ</span> |
| CP-U-47 | Unitaria | Doble mayoría | ignora índices fuera de rango y votos sin coeficiente no suman peso | <span class="b ok">PASÓ</span> |
| CP-U-48 | Unitaria | Doble mayoría | suma coeficientes decimales sin error de coma flotante | <span class="b ok">PASÓ</span> |
| PROD-01 | Producción (manual) | Propietario | La propietaria inicia el pago de sus expensas | <span class="b ok">PASÓ</span> |
| PROD-02 | Producción (manual) | Propietario | Pago aprobado en el checkout | <span class="b ok">PASÓ</span> |
| PROD-03 | Producción (manual) | Servidor | Mercado Pago avisa y las expensas quedan pagadas | <span class="b ok">PASÓ</span> |