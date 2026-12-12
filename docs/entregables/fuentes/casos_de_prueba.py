"""Genera 03-Casos-de-prueba.md con los resultados reales de las corridas.

Uso: python casos_de_prueba.py
Lee pruebas/vitest.json (reporte JSON de Vitest) y pruebas/e2e.json (pruebas de punta
a punta con Playwright); las de la APK, de pruebas/apk-emulador.json.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
vt = json.load(open(os.path.join(HERE, "pruebas", "vitest.json"), encoding="utf-8"))
e2e = json.load(open(os.path.join(HERE, "pruebas", "e2e.json"), encoding="utf-8"))
apk_emu = json.load(open(os.path.join(HERE, "pruebas", "apk-emulador.json"), encoding="utf-8"))
# Cloud Functions en ejecución (functions/test/emulator-integration.cjs + check-logs.cjs).
import re as _re
CF = [m.groups() for m in _re.finditer(r"^(PASA|FALLA)\s+(CF-\d+) — (.+?)(?: \((.*)\))?$",
      open(os.path.join(HERE, "pruebas", "functions-emulador-resultado.txt"), encoding="utf-8").read(), _re.M)]

ESC = str.maketrans({"<": "&lt;", ">": "&gt;", "|": "\\|"})


def b(st):
    return {"Pasó": '<span class="b ok">PASÓ</span>', "Falló": '<span class="b no">FALLÓ</span>',
            "passed": '<span class="b ok">PASÓ</span>', "failed": '<span class="b no">FALLÓ</span>'}[st]


# ---------- Pruebas automatizadas (Vitest) ----------
SUITES = {
    "tests/firestore-rules.test.ts": ("Reglas de seguridad", "CP-R", "web/tests/firestore-rules.test.ts", "Emulador de Firestore + `@firebase/rules-unit-testing`"),
    "src/components/PeriodPicker.test.ts": ("Navegación de períodos", "CP-U", "web/src/components/PeriodPicker.test.ts", "Ninguna"),
    "src/lib/birthdays.test.ts": ("Cumpleaños", "CP-U", "web/src/lib/birthdays.test.ts", "Ninguna"),
    "src/lib/expensasLiquidacion.test.ts": ("Cálculo de expensas", "CP-U", "web/src/lib/expensasLiquidacion.test.ts", "Ninguna"),
    "src/lib/paymentFilter.test.ts": ("Filtro de pagos", "CP-U", "web/src/lib/paymentFilter.test.ts", "Ninguna"),
    "src/lib/period.test.ts": ("Períodos AAAA-MM", "CP-U", "web/src/lib/period.test.ts", "Ninguna"),
    "src/lib/rendicion.test.ts": ("Rendición de cuentas", "CP-U", "web/src/lib/rendicion.test.ts", "Ninguna"),
    "src/lib/reservas.test.ts": ("Margen de 24 h de reservas", "CP-U", "web/src/lib/reservas.test.ts", "Ninguna"),
    "src/lib/votacion.test.ts": ("Doble mayoría", "CP-U", "web/src/lib/votacion.test.ts", "Ninguna"),
}
auto = []  # (id, suite, grupo, título, estado, ms)
nr = nu = 0
for f in vt["testResults"]:
    key = next(k for k in SUITES if f["name"].replace("\\", "/").endswith(k))
    suite, pref, path, dep = SUITES[key]
    for a in f["assertionResults"]:
        if pref == "CP-R":
            nr += 1; cid = f"CP-R-{nr:02d}"
        else:
            nu += 1; cid = f"CP-U-{nu:02d}"
        auto.append((cid, suite, " › ".join(a["ancestorTitles"]), a["title"], a["status"], a.get("duration") or 0))

CAT_E2E = {  # id: (módulo, requisito, precondición, pasos, resultado esperado)
    "E2E-01": ("Registro", "RFW-03", "Edificio `building-demo` existente.", ["Ir a /registro.", "Completar nombre, correo nuevo y contraseña válida.", "Código de edificio «no-existe-123» y aceptar los términos.", "«Crear cuenta»."], "La cuenta queda sin edificio y se avisa: «Cuenta creada, sin edificio — Tu cuenta se creó, pero no encontramos un edificio con ese código…»."),
    "E2E-02": ("Registro", "RFW-02", "—", ["Ir a /registro.", "Contraseña «123».", "«Crear cuenta»."], "No se crea la cuenta; se indica que la contraseña necesita al menos 6 caracteres."),
    "E2E-03": ("Registro", "RFW-02", "Edificio `building-demo` existente.", ["Ir a /registro.", "Datos válidos, código «building-demo» y aceptar los términos.", "«Crear cuenta»."], "Pantalla «Cuenta creada»; «Entrar» lleva al muro: toda cuenta nueva nace Inquilino, asignada al edificio."),
    "E2E-04": ("Ingreso", "RFW-05", "Usuario propietario1 existente.", ["Ir a /login.", "Contraseña incorrecta.", "«Ingresar»."], "No se ingresa; se muestra un error."),
    "E2E-05": ("Seguridad por rol", "RFW-06", "Sesión de Inquilino.", ["Navegar a /unidades."], "El Inquilino no ve Unidades; se lo redirige."),
    "E2E-06": ("Gastos (HU-01)", "RFW-21", "Sesión de Administrador.", ["Ir a /gastos.", "«+ Agregar gasto».", "Descripción y monto 38000, sin comprobante.", "Guardar."], "El gasto aparece con estado BLOQUEADO."),
    "E2E-07": ("Muro (HU-05)", "RFW-41", "Sesión de Inquilino.", ["Ir a /muro.", "«Publicar un aviso».", "Título y mensaje.", "«Enviar a moderación»."], "Aviso «Tu publicación se va a ver en el muro apenas se apruebe.»"),
    "E2E-08": ("Muro (HU-05)", "RFW-44", "Publicación de E2E-07 pendiente.", ["Como Administrador, «Aprobar».", "Como otro vecino (propietario2), abrir /muro."], "El aviso aprobado es visible para el resto de los vecinos."),
    "E2E-09": ("Votaciones (HU-02)", "RFW-34", "Sesión de Administrador.", ["Ir a /votaciones.", "«+ Nueva votación».", "Enviar sin tema."], "No se crea la votación; se exige el tema."),
    "E2E-10": ("Votaciones (HU-02)", "RFW-37", "Votación «Pintura del hall de entrada» abierta.", ["Como propietario1 (unidad 4B), elegir «Blanco roto».", "«Votar».", "Recargar la página."], "Se ven los resultados por unidades y coeficientes y no vuelve a aparecer el botón «Votar»."),
    "E2E-11": ("Reservas (HU-06)", "RFW-54", "Franja libre dentro de 9 días.", ["Como propietario3, reservar 13:00-17:00.", "Como inquilino1, abrir la misma fecha."], "La franja figura ocupada para el segundo vecino."),
    "E2E-12": ("Reclamos (HU-10)", "RFW-48", "Proveedor de Plomería en el directorio.", ["Ir a /tickets → «Reportar un problema».", "Categoría Plomería, «Un proveedor de Plomería ya registrado» sin elegir proveedor.", "«Reportar»."], "Mensaje «Elegí un proveedor de la lista, o dejalo para Administración.»"),
    "E2E-13": ("Proveedores (HU-08)", "RFW-58", "Sesión de Administrador.", ["Ir a /proveedores.", "«+ Agregar proveedor».", "Sólo el nombre.", "Guardar."], "No se crea el proveedor; se exige el teléfono."),
    "E2E-14": ("Rendición de cuentas", "RFW-60", "Hay un gasto BLOQUEADO en el período.", ["Ir a /rendicion."], "Los gastos sin comprobante quedan fuera del total con un aviso «pendiente(s) de comprobante»."),
    "E2E-15": ("Registro y marco legal", "RFW-62", "—", ["Ir a /registro.", "Completar nombre, correo y contraseña sin tildar la casilla de términos.", "«Crear cuenta»."], "No se crea la cuenta y se pide aceptar los términos y condiciones y la política de privacidad."),
    "E2E-16": ("Seguridad por rol", "RFW-37", "Sesión de Inquilino (inquilino1).", ["Navegar a /votar y a /facturas.", "Revisar el menú."], "Las dos rutas redirigen; el menú no ofrece «Votar» ni «Mis expensas» (vota y paga el propietario, arts. 2048 y 2060 CCyC)."),
    "E2E-17": ("Reservas (HU-06)", "RFW-56", "Reserva de propietario2 que empieza en menos de 24 h y otra dentro de 3 días.", ["Como propietario2, abrir /reservas."], "La reserva cercana muestra «Sólo podés cancelar con al menos 24 horas de anticipación.» en lugar de «Cancelar» (DEF-03)."),
    "E2E-18": ("Consejo de propietarios", "RFW-19", "propietario1 integra el consejo; propietario2 no.", ["Como propietario1, abrir /consejo.", "Como propietario2, abrir /consejo."], "La consejera ve la recaudación del período y el saldo del fondo de reserva; quien no es consejero no ve el panel."),
    "E2E-19": ("Expensas (HU-01 / HU-03)", "RFW-23", "Un gasto individual de $ 50.000 imputado a un inquilino del 7C (como lo guarda la app al saldar su reclamo) y otro de $ 8.000 a un inquilino del 9Z, unidad sin propietario registrado.", ["Como Administrador, ir a /gastos.", "Leer el aviso de «Calcular expensas».", "«Calcular y aplicar»."], "El gasto del 7C se suma completo a las expensas del propietario del 7C; el inquilino no debe nada; el del 9Z se avisa en pantalla."),
}


def ficha(cid, titulo, estado, filas, img=None):
    trs = "".join(f"<tr><td>{k}</td><td>{v}</td></tr>" for k, v in filas)
    fig = f'<tr><td>Evidencia</td><td><img src="capturas/{img}" style="max-width:100%;max-height:70mm;border:1px solid #e5e7eb;border-radius:6px"></td></tr>' if img else ""
    return f'<div class="ficha"><div class="fh"><span>{cid} · {titulo}</span>{b(estado)}</div><table>{trs}{fig}</table></div>\n'


def ol(xs):
    return "<ol>" + "".join(f"<li>{x}</li>" for x in xs) + "</ol>"


def code(t):
    import re
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", t)


def main():
    n_auto = len(auto); ok_auto = sum(1 for a in auto if a[4] == "passed")
    res = e2e["results"]; n_e2e = len(res); ok_e2e = sum(1 for r in res if r["status"] == "Pasó")
    emu = apk_emu["results"]; n_emu = len(emu); ok_emu = sum(1 for r in emu if r["status"] == "Pasó")
    n_cf = len(CF); ok_cf = sum(1 for c in CF if c[0] == "PASA")
    total = n_auto + n_e2e + n_emu + n_cf; ok = ok_auto + ok_e2e + ok_emu + ok_cf
    dur = sum(a[5] for a in auto) / 1000
    o = ["---", "titulo: Casos de prueba",
         "subtitulo: Estrategia de pruebas, entorno, resultados de las corridas y catálogo de casos de Consorcio Transparente: pruebas automatizadas, pruebas de punta a punta de la web, pruebas de la APK contra Firebase y pruebas de las Cloud Functions en ejecución.",
         "---", "", "## 1. Introducción y alcance", "",
         "Este documento describe cómo se prueba Consorcio Transparente y presenta los casos de prueba tal como existen y se ejecutaron. No contiene casos inventados para el documento: los automatizados se toman de los tests del repositorio; los de punta a punta, de un script de Playwright que recorre la web real contra el emulador de Firebase; los de la APK, de recorridos en un emulador Android; y los de Cloud Functions, de una prueba de integración que ejecuta cada función en el emulador de Functions.", "",
         "**Versión 1.1 (11/12/2026).** Incorpora las correcciones del docente: el dominio sin alquiler, con roles Propietario e Inquilino y consejo; las pruebas de la APK **contra Firebase** (flavor `emulator`) en todos sus recorridos (antes se habían hecho sobre la variante `mock`, con datos en memoria); la ejecución real de las Cloud Functions y de la llamada a Mercado Pago; y la corrección de DEF-03. Los casos automatizados, de punta a punta y de la APK contra Firebase corresponden a la corrida final del **12/12/2026** y los de Cloud Functions a la del mismo día, sobre la rama `feature/correcciones-profe`. Los recorridos CP-A-01 a CP-A-14, que el 01/12/2026 se habían hecho con la variante `mock`, se volvieron a ejecutar contra Firebase con los roles corregidos.", "",
         "| Dato | Valor |", "|---|---|",
         f"| Casos de prueba ejecutados | {total} |",
         f"| Pasaron | {ok} ({ok * 100 // total} %) |",
         f"| Fallaron | {total - ok} (los 7 defectos encontrados se corrigieron, sección 6) |",
         f"| Automatizados (Vitest) | {n_auto}: {nr} de reglas de seguridad y {nu} unitarios |",
         f"| De punta a punta (web, Playwright) | {n_e2e} |",
         f"| APK Android contra Firebase (flavor emulator) | {n_emu} |",
         f"| Cloud Functions en ejecución (emulador) | {n_cf} |", "",
         "Fuente: web/tests/firestore-rules.test.ts · web/src/**/*.test.ts · functions/test/emulator-integration.cjs · docs/entregables/fuentes/pruebas/*", "",
         "## 2. Estrategia de pruebas", "",
         "La arquitectura del sistema define dónde tiene que estar cada prueba: como no hay backend propio, **la seguridad vive en las reglas de Firestore** y se prueba contra el emulador real; los **cálculos de negocio** son funciones puras en `web/src/lib/` y se prueban aislados; y el **comportamiento visible** se prueba recorriendo la interfaz.", "",
         "| Nivel | Qué prueba | Herramienta | Dependencias | Casos |", "|---|---|---|---|---|",
         f"| Reglas de seguridad | Que cada rol pueda y no pueda leer o escribir lo que corresponde (moderación, un voto, montos, coeficiente, proveedores, perfiles). | Vitest 5 + `@firebase/rules-unit-testing` 6 | Emulador de Firestore (puerto 8080) | {nr} |",
         f"| Unitarias | Cálculo de expensas por coeficiente, rendición por categoría, períodos, filtros de pago, cumpleaños. | Vitest 5 | Ninguna | {nu} |",
         f"| Punta a punta (web) | Flujos completos en el navegador: registro, ingreso, permisos por ruta, gastos, muro, votación, reservas, reclamos, proveedores, rendición. | Playwright 1.64 (Chromium) | Emulador (Auth, Firestore, Storage) + Vite | {n_e2e} |",
         f"| APK contra Firebase | Pantallas y flujos con los tres roles, que leen y escriben en Firestore y llaman a Cloud Functions: ingreso, menú por rol, muro, gastos, cobros, voto por unidad, pago con Mercado Pago, roles, registro con términos. | Emulador Android + adb (`pruebas/apk-emulador.py`) | APK `emulatorDebug` + Emulator Suite con Functions | {n_emu} |",
         f"| Cloud Functions | Callables de Mercado Pago (rol, pertenencia, monto del servidor), webhook con firma, triggers de reclamos y las cuatro funciones programadas (cierre de votación por doble mayoría, borrado del muro, vencimientos, cumpleaños). | Node + `functions/test/emulator-integration.cjs` | Emulador de Auth, Firestore y Functions | {n_cf} |", "",
         "### Convenciones", "",
         "- Cada prueba arma sus propios datos: los tests de reglas crean usuarios y edificios en cada caso; las de punta a punta parten de una semilla limpia (`pruebas/semilla-demo.cjs`).",
         "- Los tests de reglas usan un proyecto `demo-*` del emulador y **borran sus datos** al terminar; por eso la semilla de punta a punta se carga después.",
         "- Los nombres de los casos están en español y describen la regla que fijan.",
         "- La app Android no tiene tests unitarios (carpetas `test`/`androidTest` vacías); se cubre con recorridos en el emulador, automatizados con adb (`pruebas/adbui.py`), contra Firebase.", "",
         "## 3. Entorno y comandos", "",
         "| Elemento | Valor |", "|---|---|",
         "| Sistema operativo | Windows 11 Pro |", "| Node.js | 20+ (el del sistema) |",
         "| Vitest | 5.0 |", "| Playwright | 1.64 con Chromium incluido |",
         "| Firebase CLI / Emulator Suite | Auth 9099, Firestore 8080, Storage 9199, Functions 5001; proyecto `demo-consorcio-transparente`; Java del JBR de Android Studio |",
         "| Android | Emulador «Medium Phone» API 36; `app-emulator-debug.apk` |",
         "| Base del código | rama `feature/correcciones-profe` (11/12/2026) |", "",
         "| Objetivo | Comando |", "|---|---|",
         "| Levantar el emulador | `firebase emulators:start --only auth,firestore,storage --project demo-consorcio-transparente` |",
         "| Tests unitarios y de reglas | `cd web && npx vitest run` |",
         "| Reporte JSON | `npx vitest run --reporter=json --outputFile=vitest.json` |",
         "| Sembrar datos de demostración | `node docs/entregables/fuentes/pruebas/semilla-demo.cjs` |",
         "| Web contra el emulador | `VITE_USE_EMULATOR=true VITE_FIREBASE_PROJECT_ID=demo-consorcio-transparente npx vite` |",
         "| Pruebas de punta a punta | `node docs/entregables/fuentes/pruebas/e2e-web.cjs <carpeta-salida>` |",
         "| APK de prueba | `./gradlew assembleEmulatorDebug` |",
         "| APK contra Firebase | emuladores con Functions + semilla, luego `python docs/entregables/fuentes/pruebas/apk-emulador.py` |",
         "| Cloud Functions | `firebase emulators:exec --only auth,firestore,functions --project demo-consorcio-transparente \"node functions/test/emulator-integration.cjs\"` |",
         "| Circuito de Mercado Pago (simulado) | `firebase emulators:exec --only firestore --project demo-consorcio-transparente \"node functions/test/mercadopago.cjs\"` |", "",
         "## 4. Resultados de las corridas", "",
         f'<div class="kpis"><div class="kpi"><b>{total}</b><span>casos ejecutados</span></div><div class="kpi"><b>{ok}</b><span>pasaron</span></div><div class="kpi"><b>{total - ok}</b><span>fallaron</span></div><div class="kpi"><b>{dur:.1f} s</b><span>duración de Vitest</span></div></div>', "",
         "| Suite | Archivo | Casos | Pasaron | Fallaron | Estado |", "|---|---|---|---|---|---|"]
    for key, (suite, pref, path, dep) in SUITES.items():
        xs = [a for a in auto if a[1] == suite]
        p = sum(1 for a in xs if a[4] == "passed")
        o.append(f"| {suite} | `{path}` | {len(xs)} | {p} | {len(xs) - p} | {b('passed' if p == len(xs) else 'failed')} |")
    o.append(f"| Punta a punta web | `pruebas/e2e-web.cjs` | {n_e2e} | {ok_e2e} | {n_e2e - ok_e2e} | {b('Pasó' if ok_e2e == n_e2e else 'Falló')} |")
    o.append(f"| APK contra Firebase | `pruebas/apk-emulador.py` | {n_emu} | {ok_emu} | {n_emu - ok_emu} | {b('Pasó' if ok_emu == n_emu else 'Falló')} |")
    o.append(f"| Cloud Functions | `functions/test/emulator-integration.cjs` y `mercadopago.cjs` | {n_cf} | {ok_cf} | {n_cf - ok_cf} | {b('Pasó' if ok_cf == n_cf else 'Falló')} |")
    o += ["", f"Vitest: {vt['numPassedTests']} de {vt['numTotalTests']} casos y {vt['numPassedTestSuites']} de {vt['numTotalTestSuites']} grupos aprobados. Punta a punta: corrida limpia del {e2e['fecha'][:10]}, con la base vaciada y sembrada antes de empezar. APK contra Firebase: corrida del {apk_emu['fecha']}.", "",
          "Fuente: pruebas/vitest.json · pruebas/e2e.json · pruebas/apk-emulador.json · pruebas/functions-emulador-resultado.txt", "",
          "## 5. Catálogo de casos de prueba", "",
          "### 5.1 Pruebas de punta a punta de la web", "",
          "Cada ficha indica el requisito que verifica (documento «Requisitos funcionales — Web»), los pasos, el resultado esperado, el obtenido y la captura tomada al final del caso.", ""]
    for r in res:
        mod, req, pre, pasos, esp = CAT_E2E[r["id"]]
        o.append(ficha(r["id"], r["name"], r["status"], [
            ("Módulo", mod), ("Requisito", req), ("Precondición", code(pre)), ("Pasos", ol(pasos)),
            ("Resultado esperado", esp), ("Resultado obtenido", r["detail"].translate(ESC)), ("Duración", f"{r['ms'] / 1000:.1f} s")],
            f"e2e_{r['id']}.png"))
    o += ["### 5.2 APK contra Firebase (flavor emulator)", "",
          "La variante `emulator` usa los mismos repositorios Firebase que producción, apuntados al Emulator Suite de la PC (Auth, Firestore, Storage y Functions). Cada acción pasa por `firestore.rules` y por las Cloud Functions; el script verifica en Firestore lo que la app escribió. Usuarios de la semilla: `propietario1@test.com` (Inés, 4B, consejo), `propietario2@test.com` (Juan, 7C), `propietario3@test.com` (Carlos, 5D), `inquilino1@test.com` (Lucía, 2A) y `admin@test.com`.", ""]
    for r in emu:
        o.append(ficha(r["id"], r["title"], r["status"], [("Actor", r["actor"]), ("Pasos", ol(r["pasos"])),
                                                           ("Resultado esperado", r["esperado"]), ("Resultado obtenido", r["obtenido"])], r["img"]))
    o += ["### 5.3 Cloud Functions en ejecución", "",
          "Cada función corre en el emulador de Functions contra el emulador de Firestore. Las callables se invocan por HTTP con un token real del emulador de Auth; las programadas, con su handler real (el emulador no las dispara solo); los triggers, escribiendo el documento. Sin credenciales de Mercado Pago, la API de Mercado Pago rechaza la preferencia y la función responde `unavailable`: se prueba todo lo anterior a ese paso. CF-23 a CF-30 cubren lo que sigue (`functions/test/mercadopago.cjs`): el mismo código de las funciones contra un servidor local que **simula la API de Mercado Pago**, con la firma del webhook calculada y validada de verdad. Las notificaciones push no tienen emulador: CF-18 a CF-22 verifican en el registro de la corrida que cada función llegó hasta el envío.", "",
          "| ID | Caso | Detalle | Resultado |", "|---|---|---|---|"]
    for st, cid, desc, det in CF:
        o.append(f"| {cid} | {desc.translate(ESC)} | {(det or '').translate(ESC)} | {b('passed' if st == 'PASA' else 'failed')} |")
    o += ["", "### 5.4 Pruebas automatizadas de reglas de seguridad", "",
          "Cada caso intenta una lectura o escritura con un usuario autenticado concreto contra el emulador y comprueba que la regla la permita o la rechace (`assertSucceeds` / `assertFails`).", "",
          "| ID | Colección o campo | Caso | Resultado |", "|---|---|---|---|"]
    for a in auto:
        if a[0].startswith("CP-R"):
            o.append(f"| {a[0]} | {a[2].translate(ESC)} | {a[3].translate(ESC)} | {b(a[4])} |")
    o += ["", "### 5.5 Pruebas unitarias", "", "| ID | Función | Caso | Resultado |", "|---|---|---|---|"]
    for a in auto:
        if a[0].startswith("CP-U"):
            o.append(f"| {a[0]} | `{a[2]}` | {a[3].translate(ESC)} | {b(a[4])} |")
    o += ["", "## 6. Defectos encontrados", "",
          "Las pruebas de la primera corrida (01/12/2026) encontraron dos defectos; el tercero surgió de la revisión del código los tres siguientes de las pruebas de la APK contra Firebase del 11 y 12/12/2026, y el último de la revisión del dominio del 12/12/2026. Los siete están corregidos y sus casos se volvieron a ejecutar con resultado aprobado.", "",
          "| ID | Caso | Severidad | Descripción | Causa | Corrección | Estado |", "|---|---|---|---|---|---|---|",
          "| DEF-01 | E2E-01 | Media | Al registrarse con un código de edificio inexistente no se mostraba ningún aviso: la cuenta se creaba, se iniciaba sesión y el usuario veía «Tu usuario todavía no está asignado a un edificio.» sin saber por qué. | `RegisterPage.tsx`: `createUserWithEmailAndPassword` inicia sesión y el `<Navigate to=\"/\">` redirigía antes de mostrar el error o «Cuenta creada». | La redirección se suspende mientras dura el alta (`registering`); con código inválido se muestra «Cuenta creada, sin edificio» y el botón «Entrar». | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-02 | CP-A-14 | Baja | En Inicio de la APK, «Expensas del mes» mostraba siempre $ 0,00. | `DashboardFragment.kt`: `currencyFormat.format(0)`. | Se muestra `data.user.expensesAmount`; vuelto a verificar contra Firebase en CP-A-14 y CP-A-15. | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-03 | Revisión de código | Baja | El margen de 24 horas para cancelar una reserva sólo lo controla la app Android; la web y las reglas permiten cancelar en cualquier momento. | `ReservasActivity.canModify` sin equivalente en `ReservasPage.tsx` ni en `firestore.rules`. | La regla de `reservations` exige `request.time + 24 h <= inicio de la franja` para el autor (el Administrador puede siempre); la web usa `canModifyReservation` (`lib/reservas.ts`). Verificado por 4 casos de reglas, 6 unitarios y E2E-17. | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-04 | CP-A-17 | Media | En la APK contra Firebase, «Pagar con Mercado Pago» fallaba con «Please set a valid API key» sin llegar a la Cloud Function. | `app/src/emulator/google-services.json` tenía la clave ficticia `demo-api-key`; el SDK de Functions pide un token de Firebase Installations, que rechaza claves sin el formato de una clave de Google. Auth y Firestore no lo validan, por eso el resto de la app funcionaba. | Clave ficticia con formato válido (no es una credencial real). La llamada llega a `createMercadoPagoPreference`, que registra el pago y consulta a Mercado Pago. | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-05 | CP-A-11 | Media | El «Panel de cobros» de la APK listaba también a los inquilinos, como «Pendiente», aunque no pagan expensas; y los pagos rechazados figuraban como «Pendiente». | `CobrosViewModel.kt` armaba una fila por residente sin filtrar por rol; `CobroAdapter.kt` no contemplaba el estado RECHAZADO. | El panel lista sólo propietarios y muestra «Rechazado», igual que la web. | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-06 | CP-A-01 | Baja | En Inicio de la APK la unidad aparecía siempre como «Dto. -». | `DashboardFragment.kt` leía `users.unitId`, un campo heredado que ya no se carga; la unidad está en `floor` y `letter`. | `User.unitLabel()` arma la unidad con piso y letra («4B»), igual que la web. | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-07 | Revisión de código | Media | Si el reclamo lo había hecho un inquilino y el Administrador marcaba el gasto como individual, no se le cobraba a nadie. | La app guarda en `imputedToUid` a quien reportó, y `calcularExpensasLiquidacion` sólo sumaba los gastos imputados a un propietario. | El cálculo busca al propietario de la misma unidad (piso y letra) y le suma el gasto (art. 2048 CCyC); si la unidad no tiene propietario registrado, «Gastos del mes» lo avisa. Verificado por 2 casos unitarios y E2E-19. | <span class=\"b ok\">CORREGIDO</span> |", "",
          "## 7. Limitaciones", "",
          "1. **Pago real con Mercado Pago**: las Cloud Functions se ejecutaron (sección 5.3) y la APK llegó hasta la API de Mercado Pago (CP-A-17), y el pago aprobado con webhook firmado se probó contra un Mercado Pago simulado (CF-23 a CF-30). Falta un pago en el sandbox de Mercado Pago, que necesita una cuenta de prueba (`mercadopago.cjs --sandbox`), y que sea Mercado Pago quien llame al webhook, que necesita una URL pública. La configuración de los secretos está en el `README.md` de la raíz.",
          "2. **Notificaciones push**: FCM no tiene emulador; se verificó que cada función llega al envío (CF-18 a CF-22), no la llegada al teléfono.",
          "3. **App Android sin tests unitarios**: se cubre con recorridos automatizados por adb, que dependen de la interfaz.",
          "4. **Validación nativa del navegador**: en tres formularios (registro, votación, proveedor) el atributo `required`/`minLength` del HTML bloquea el envío antes que el mensaje propio de la app; los casos E2E-02, E2E-09 y E2E-13 verifican ese comportamiento, que es el que ve el usuario.",
          "5. Las pruebas de punta a punta usan Chromium; no se probaron Firefox ni Safari.", "",
          "## 8. Anexo: listado completo de casos", "",
          "| ID | Tipo | Grupo | Caso | Resultado |", "|---|---|---|---|---|"]
    for r in res:
        o.append(f"| {r['id']} | Punta a punta | {CAT_E2E[r['id']][0]} | {r['name']} | {b(r['status'])} |")
    for r in emu:
        o.append(f"| {r['id']} | APK contra Firebase | {r['actor']} | {r['title']} | {b(r['status'])} |")
    for st, cid, desc, det in CF:
        o.append(f"| {cid} | Cloud Functions | Servidor | {desc.translate(ESC)} | {b('passed' if st == 'PASA' else 'failed')} |")
    for a in auto:
        o.append(f"| {a[0]} | {'Reglas' if a[0].startswith('CP-R') else 'Unitaria'} | {a[1]} | {a[3].translate(ESC)} | {b(a[4])} |")
    path = os.path.join(HERE, "03-Casos-de-prueba.md")
    open(path, "w", encoding="utf-8").write("\n".join(o))
    print("escrito", path, total, "casos", ok, "ok")


main()
