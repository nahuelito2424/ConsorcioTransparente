"""Genera 03-Casos-de-prueba.md con los resultados reales de las corridas.

Uso: python casos_de_prueba.py
Lee pruebas/vitest.json (reporte JSON de Vitest) y pruebas/e2e.json (pruebas de punta
a punta con Playwright); las pruebas manuales de la APK están en la lista MANUALES.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
vt = json.load(open(os.path.join(HERE, "pruebas", "vitest.json"), encoding="utf-8"))
e2e = json.load(open(os.path.join(HERE, "pruebas", "e2e.json"), encoding="utf-8"))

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

# ---------- Pruebas manuales de la APK ----------
# Ejecutadas el 01/12/2026 sobre app-mock-debug.apk (commit 3491656) en el emulador
# Medium Phone API 36, recorriendo la app con adb (ver pruebas/adbui.py).
MANUALES = [
    ("CP-A-01", "Ingreso del Inquilino", "Inquilino", ["APK mock instalada.", "Pantalla de ingreso."],
     ["Ingresar «inquilino@mock.com» y cualquier contraseña.", "Tocar «Ingresar»."],
     "Se abre Inicio con «Hola, Inés», el edificio y la unidad, y el menú inferior.", "Pasó", "apk_inq_inicio.png"),
    ("CP-A-02", "Ingreso con campos vacíos", "Visitante", ["Pantalla de ingreso."],
     ["Tocar «Ingresar» sin completar los campos."],
     "Se muestra «Completá tu correo y contraseña» y no se ingresa.", "Pasó", "apk_login_vacio.png"),
    ("CP-A-03", "Menú «Más» según el rol", "Inquilino y Administrador", ["Sesión iniciada."],
     ["Abrir «Más» como Inquilino.", "Cerrar sesión e ingresar como Administrador.", "Abrir «Más»."],
     "El Inquilino no ve «Configuración del edificio», «Vecinos» ni «Panel de cobros»; el Administrador sí.", "Pasó", "apk_adm_mas.png"),
    ("CP-A-04", "Emitir un voto", "Inquilino", ["Votación «Pintura de fachada» activa, sin voto del usuario."],
     ["Votar → abrir la votación.", "Elegir la primera opción.", "Tocar «Emitir voto»."],
     "Se muestran los resultados con barras y porcentaje; ya no se puede volver a votar.", "Pasó", "apk_inq_voto_resultado.png"),
    ("CP-A-05", "Proponer una publicación", "Inquilino", ["Muro abierto."],
     ["Tocar «Publicar».", "Ver el formulario."],
     "Formulario con «Título», «Texto de la publicación», «Adjuntar imagen (opcional)» y «Enviar a moderación», con el aviso de moderación previa.", "Pasó", "apk_inq_muro_publicar.png"),
    ("CP-A-06", "Cola de moderación", "Administrador", ["Hay una publicación pendiente."],
     ["Abrir Muro.", "Tocar «1 publicación(es) esperando tu aprobación»."],
     "Se abre «Moderación del muro» con «Aprobar» y «Rechazar».", "Pasó", "apk_adm_moderacion.png"),
    ("CP-A-07", "Formulario de gasto con comprobante obligatorio", "Administrador", ["Facturas abierta."],
     ["Tocar «Cargar gasto»."],
     "Se abre «Nuevo gasto» con las 8 categorías y el aviso «El comprobante es obligatorio…».", "Pasó", "apk_adm_gasto_nuevo.png"),
    ("CP-A-08", "Modo simple", "Inquilino", ["Sesión iniciada."],
     ["Más → activar «Modo simple (letra más grande)».", "Ir a Inicio."],
     "Inicio muestra los botones «Ver mis facturas», «Reclamar un problema» y «Ver avisos» con letra grande.", "Pasó", "apk_inq_modo_simple.png"),
    ("CP-A-09", "Historial de pagos de 12 meses", "Inquilino", ["Pagos sembrados en meses anteriores."],
     ["Más → «Pagar alquiler/expensas».", "Tocar «Ver historial de meses anteriores»."],
     "Lista de meses con «Pagado», «Rechazado» (con motivo) y «Sin pago registrado».", "Pasó", "apk_inq_historial_pagos.png"),
    ("CP-A-10", "Configuración del edificio", "Administrador", ["Sesión de Administrador."],
     ["Más → «Configuración del edificio»."],
     "Muestra el código para invitar vecinos con «Copiar código», los datos del edificio, CBU/alias y los vencimientos.", "Pasó", "apk_adm_config_edificio.png"),
    ("CP-A-11", "Panel de cobros", "Administrador", ["Sesión de Administrador."],
     ["Más → «Panel de cobros»."],
     "«Cobros de este mes» con el estado de cada vecino y el acceso a «Ver historial».", "Pasó", "apk_adm_cobros.png"),
    ("CP-A-12", "Detalle de ticket para el Administrador", "Administrador", ["Ticket «Reportado»."],
     ["Más → «Tickets de mantenimiento».", "Abrir el ticket."],
     "Se ve el estado «Reportado» y la sección «Monto estimado (dejalo en 0 para \"a cotizar\")» con «Guardar presupuesto».", "Pasó", "apk_adm_ticket_detalle.png"),
    ("CP-A-13", "Protocolo de emergencia sin conexión", "Inquilino", ["Sesión iniciada."],
     ["Más → «Protocolos de emergencia».", "Abrir «Incendio»."],
     "Lista de pasos y teléfonos con «Llamar»; el contenido está dentro de la app.", "Pasó", "apk_inq_protocolo_incendio.png"),
    ("CP-A-14", "Métrica «Expensas del mes» en Inicio", "Inquilino", ["Inquilino con monto de expensas asignado."],
     ["Abrir Inicio."],
     "La tarjeta muestra el monto de expensas del usuario.", "Pasó", "apk_inq_inicio.png"),
]
DEFECTO_A14 = "Muestra «$ 50.000,00», el monto de expensas del inquilino de prueba. En la primera corrida mostraba «$ 0,00» siempre (DEF-02); se corrigió y se volvió a ejecutar."

CAT_E2E = {  # id: (módulo, requisito, precondición, pasos, resultado esperado)
    "E2E-01": ("Registro", "RFW-03", "Edificio `building-demo` existente.", ["Ir a /registro.", "Completar nombre, correo nuevo y contraseña válida.", "Código de edificio «no-existe-123».", "«Crear cuenta»."], "La cuenta queda sin edificio y se avisa: «Cuenta creada, sin edificio — Tu cuenta se creó, pero no encontramos un edificio con ese código…»."),
    "E2E-02": ("Registro", "RFW-02", "—", ["Ir a /registro.", "Contraseña «123».", "«Crear cuenta»."], "No se crea la cuenta; se indica que la contraseña necesita al menos 6 caracteres."),
    "E2E-03": ("Registro", "RFW-02", "Edificio `building-demo` existente.", ["Ir a /registro.", "Datos válidos y código «building-demo».", "«Crear cuenta»."], "Pantalla «Cuenta creada»; «Entrar» lleva a «Mis facturas» con la cuenta de Inquilino asignada al edificio."),
    "E2E-04": ("Ingreso", "RFW-05", "Usuario inquilino1 existente.", ["Ir a /login.", "Contraseña incorrecta.", "«Ingresar»."], "No se ingresa; se muestra un error."),
    "E2E-05": ("Seguridad por rol", "RFW-06", "Sesión de Inquilino.", ["Navegar a /unidades."], "El Inquilino no ve Unidades; se lo redirige."),
    "E2E-06": ("Gastos (HU-01)", "RFW-21", "Sesión de Administrador.", ["Ir a /gastos.", "«+ Agregar gasto».", "Descripción y monto 38000, sin comprobante.", "Guardar."], "El gasto aparece con estado BLOQUEADO."),
    "E2E-07": ("Muro (HU-05)", "RFW-41", "Sesión de Inquilino.", ["Ir a /muro.", "«Publicar un aviso».", "Título y mensaje.", "«Enviar a moderación»."], "Aviso «Tu publicación se va a ver en el muro apenas se apruebe.»"),
    "E2E-08": ("Muro (HU-05)", "RFW-44", "Publicación de E2E-07 pendiente.", ["Como Administrador, «Aprobar».", "Como otro Inquilino, abrir /muro."], "El aviso aprobado es visible para el resto de los vecinos."),
    "E2E-09": ("Votaciones (HU-02)", "RFW-34", "Sesión de Administrador.", ["Ir a /votaciones.", "«+ Nueva votación».", "Enviar sin tema."], "No se crea la votación; se exige el tema."),
    "E2E-10": ("Votaciones (HU-02)", "RFW-37", "Votación «Pintura del hall de entrada» abierta.", ["Como inquilino1, elegir «Blanco roto».", "«Votar».", "Recargar la página."], "Se ven los resultados y no vuelve a aparecer el botón «Votar»."),
    "E2E-11": ("Reservas (HU-06)", "RFW-54", "Franja libre dentro de 9 días.", ["Como inquilino4, reservar 13:00-17:00.", "Como inquilino5, abrir la misma fecha."], "La franja figura ocupada para el segundo vecino."),
    "E2E-12": ("Reclamos (HU-10)", "RFW-48", "Proveedor de Plomería en el directorio.", ["Ir a /tickets → «Reportar un problema».", "Categoría Plomería, «Un proveedor de Plomería ya registrado» sin elegir proveedor.", "«Reportar»."], "Mensaje «Elegí un proveedor de la lista, o dejalo para Administración.»"),
    "E2E-13": ("Proveedores (HU-08)", "RFW-58", "Sesión de Administrador.", ["Ir a /proveedores.", "«+ Agregar proveedor».", "Sólo el nombre.", "Guardar."], "No se crea el proveedor; se exige el teléfono."),
    "E2E-14": ("Rendición de cuentas", "RFW-60", "Hay un gasto BLOQUEADO en el período.", ["Ir a /rendicion."], "Los gastos sin comprobante quedan fuera del total con un aviso «pendiente(s) de comprobante»."),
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
    n_man = len(MANUALES); ok_man = sum(1 for m in MANUALES if m[6] == "Pasó")
    total = n_auto + n_e2e + n_man; ok = ok_auto + ok_e2e + ok_man
    dur = sum(a[5] for a in auto) / 1000
    o = ["---", "titulo: Casos de prueba",
         "subtitulo: Estrategia de pruebas, entorno, resultados de las corridas y catálogo de casos de Consorcio Transparente: pruebas automatizadas, pruebas de punta a punta de la web y pruebas manuales de la APK.",
         "---", "", "## 1. Introducción y alcance", "",
         "Este documento describe cómo se prueba Consorcio Transparente y presenta los casos de prueba tal como existen y se ejecutaron sobre el commit `3491656` (rama `develop`). No contiene casos inventados para el documento: los casos automatizados se toman de los tests del repositorio, los de punta a punta de un script de Playwright que se corrió contra la web real con el emulador de Firebase, y los manuales de un recorrido de la APK en un emulador Android. Todos los resultados provienen de corridas del **01/12/2026**.", "",
         "| Dato | Valor |", "|---|---|",
         f"| Casos de prueba ejecutados | {total} |",
         f"| Pasaron | {ok} ({ok * 100 // total} %) |",
         f"| Fallaron | {total - ok} (los 2 defectos de la primera corrida se corrigieron, sección 6) |",
         f"| Automatizados (Vitest) | {n_auto}: {nr} de reglas de seguridad y {nu} unitarios |",
         f"| De punta a punta (web, Playwright) | {n_e2e} |",
         f"| Manuales (APK Android) | {n_man} |", "",
         "Fuente: web/tests/firestore-rules.test.ts · web/src/**/*.test.ts · docs/entregables/fuentes/pruebas/*", "",
         "## 2. Estrategia de pruebas", "",
         "La arquitectura del sistema define dónde tiene que estar cada prueba: como no hay backend propio, **la seguridad vive en las reglas de Firestore** y se prueba contra el emulador real; los **cálculos de negocio** son funciones puras en `web/src/lib/` y se prueban aislados; y el **comportamiento visible** se prueba recorriendo la interfaz.", "",
         "| Nivel | Qué prueba | Herramienta | Dependencias | Casos |", "|---|---|---|---|---|",
         f"| Reglas de seguridad | Que cada rol pueda y no pueda leer o escribir lo que corresponde (moderación, un voto, montos, coeficiente, proveedores, perfiles). | Vitest 5 + `@firebase/rules-unit-testing` 6 | Emulador de Firestore (puerto 8080) | {nr} |",
         f"| Unitarias | Cálculo de expensas por coeficiente, rendición por categoría, períodos, filtros de pago, cumpleaños. | Vitest 5 | Ninguna | {nu} |",
         f"| Punta a punta (web) | Flujos completos en el navegador: registro, ingreso, permisos por ruta, gastos, muro, votación, reservas, reclamos, proveedores, rendición. | Playwright 1.64 (Chromium) | Emulador (Auth, Firestore, Storage) + Vite | {n_e2e} |",
         f"| Manuales (Android) | Pantallas y flujos de la APK con los dos roles. | Emulador Android + adb | APK `mockDebug` | {n_man} |", "",
         "### Convenciones", "",
         "- Cada prueba arma sus propios datos: los tests de reglas crean usuarios y edificios en cada caso; las de punta a punta parten de una semilla limpia (`pruebas/semilla-demo.cjs`).",
         "- Los tests de reglas usan un proyecto `demo-*` del emulador y **borran sus datos** al terminar; por eso la semilla de punta a punta se carga después.",
         "- Los nombres de los casos están en español y describen la regla que fijan.",
         "- La app Android no tiene tests automatizados (carpetas `test`/`androidTest` vacías); se cubre con pruebas manuales.", "",
         "## 3. Entorno y comandos", "",
         "| Elemento | Valor |", "|---|---|",
         "| Sistema operativo | Windows 11 Pro |", "| Node.js | 20+ (el del sistema) |",
         "| Vitest | 5.0 |", "| Playwright | 1.64 con Chromium incluido |",
         "| Firebase CLI / Emulator Suite | Auth 9099, Firestore 8080, Storage 9199; proyecto `demo-consorcio-transparente`; Java del JBR de Android Studio |",
         "| Android | Emulador «Medium Phone» API 36, `app-mock-debug.apk` |",
         "| Base del código | commit `3491656`, rama `develop` |", "",
         "| Objetivo | Comando |", "|---|---|",
         "| Levantar el emulador | `firebase emulators:start --only auth,firestore,storage --project demo-consorcio-transparente` |",
         "| Tests unitarios y de reglas | `cd web && npx vitest run` |",
         "| Reporte JSON | `npx vitest run --reporter=json --outputFile=vitest.json` |",
         "| Sembrar datos de demostración | `node docs/entregables/fuentes/pruebas/semilla-demo.cjs` |",
         "| Web contra el emulador | `VITE_USE_EMULATOR=true VITE_FIREBASE_PROJECT_ID=demo-consorcio-transparente npx vite` |",
         "| Pruebas de punta a punta | `node docs/entregables/fuentes/pruebas/e2e-web.cjs <carpeta-salida>` |",
         "| APK de prueba | `./gradlew assembleMockDebug` |", "",
         "## 4. Resultados de las corridas", "",
         f'<div class="kpis"><div class="kpi"><b>{total}</b><span>casos ejecutados</span></div><div class="kpi"><b>{ok}</b><span>pasaron</span></div><div class="kpi"><b>{total - ok}</b><span>fallaron</span></div><div class="kpi"><b>{dur:.1f} s</b><span>duración de Vitest</span></div></div>', "",
         "| Suite | Archivo | Casos | Pasaron | Fallaron | Estado |", "|---|---|---|---|---|---|"]
    for key, (suite, pref, path, dep) in SUITES.items():
        xs = [a for a in auto if a[1] == suite]
        p = sum(1 for a in xs if a[4] == "passed")
        o.append(f"| {suite} | `{path}` | {len(xs)} | {p} | {len(xs) - p} | {b('passed' if p == len(xs) else 'failed')} |")
    o.append(f"| Punta a punta web | `pruebas/e2e-web.cjs` | {n_e2e} | {ok_e2e} | {n_e2e - ok_e2e} | {b('Pasó' if ok_e2e == n_e2e else 'Falló')} |")
    o.append(f"| Manuales APK | — | {n_man} | {ok_man} | {n_man - ok_man} | {b('Pasó' if ok_man == n_man else 'Falló')} |")
    o += ["", f"Vitest: {vt['numPassedTests']} de {vt['numTotalTests']} casos y {vt['numPassedTestSuites']} de {vt['numTotalTestSuites']} grupos aprobados. Punta a punta: corrida limpia del 01/12/2026 a las 20:38 (UTC−3), después de corregir los defectos, con la base vaciada y sembrada antes de empezar.", "",
          "Fuente: pruebas/vitest.json · pruebas/e2e.json", "",
          "## 5. Catálogo de casos de prueba", "",
          "### 5.1 Pruebas de punta a punta de la web", "",
          "Cada ficha indica el requisito que verifica (documento «Requisitos funcionales — Web»), los pasos, el resultado esperado, el obtenido y la captura tomada al final del caso.", ""]
    for r in res:
        mod, req, pre, pasos, esp = CAT_E2E[r["id"]]
        o.append(ficha(r["id"], r["name"], r["status"], [
            ("Módulo", mod), ("Requisito", req), ("Precondición", code(pre)), ("Pasos", ol(pasos)),
            ("Resultado esperado", esp), ("Resultado obtenido", r["detail"].translate(ESC)), ("Duración", f"{r['ms'] / 1000:.1f} s")],
            f"e2e_{r['id']}.png"))
    o += ["### 5.2 Pruebas manuales de la APK", "",
          "Ejecutadas el 01/12/2026 con `app-mock-debug.apk` en el emulador, con los usuarios de prueba `inquilino@mock.com` y `admin@mock.com`.", ""]
    for cid, tit, act, pre, pasos, esp, st, img in MANUALES:
        obt = DEFECTO_A14 if cid == "CP-A-14" else "Igual al esperado."
        o.append(ficha(cid, tit, st, [("Actor", act), ("Precondiciones", "<br>".join(pre)), ("Pasos", ol(pasos)),
                                      ("Resultado esperado", esp), ("Resultado obtenido", code(obt))], img))
    o += ["### 5.3 Pruebas automatizadas de reglas de seguridad", "",
          "Cada caso intenta una lectura o escritura con un usuario autenticado concreto contra el emulador y comprueba que la regla la permita o la rechace (`assertSucceeds` / `assertFails`).", "",
          "| ID | Colección o campo | Caso | Resultado |", "|---|---|---|---|"]
    for a in auto:
        if a[0].startswith("CP-R"):
            o.append(f"| {a[0]} | {a[2].translate(ESC)} | {a[3].translate(ESC)} | {b(a[4])} |")
    o += ["", "### 5.4 Pruebas unitarias", "", "| ID | Función | Caso | Resultado |", "|---|---|---|---|"]
    for a in auto:
        if a[0].startswith("CP-U"):
            o.append(f"| {a[0]} | `{a[2]}` | {a[3].translate(ESC)} | {b(a[4])} |")
    o += ["", "## 6. Defectos encontrados", "",
          "Las pruebas de la primera corrida (01/12/2026, 19:39) encontraron dos defectos reales; se corrigieron el mismo día y todos los casos se volvieron a ejecutar con resultado aprobado. El tercero surgió de la revisión del código y sigue abierto.", "",
          "| ID | Caso | Severidad | Descripción | Causa | Corrección | Estado |", "|---|---|---|---|---|---|---|",
          "| DEF-01 | E2E-01 | Media | Al registrarse con un código de edificio inexistente no se mostraba ningún aviso: la cuenta se creaba, se iniciaba sesión y el usuario veía «Tu usuario todavía no está asignado a un edificio.» sin saber por qué. | `RegisterPage.tsx`: `createUserWithEmailAndPassword` inicia sesión y el `<Navigate to=\"/\">` redirigía antes de mostrar el error o «Cuenta creada». | La redirección se suspende mientras dura el alta (`registering`); con código inválido se muestra «Cuenta creada, sin edificio» y el botón «Entrar». | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-02 | CP-A-14 | Baja | En Inicio de la APK, «Expensas del mes» mostraba siempre $ 0,00. | `DashboardFragment.kt`: `currencyFormat.format(0)`. | Se muestra `data.user.expensesAmount`; el inquilino del flavor mock tiene $ 50.000 cargados. | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-03 | Revisión de código | Baja | El margen de 24 horas para cancelar una reserva sólo lo controla la app Android; la web y las reglas permiten cancelar en cualquier momento. | `ReservasActivity.canModify` sin equivalente en `ReservasPage.tsx` ni en `firestore.rules`. | Llevar la condición a la regla de `reservations`. | <span class=\"b no\">ABIERTO</span> |", "",
          "## 7. Limitaciones", "",
          "1. **Cloud Functions y Mercado Pago**: no se probaron en ejecución porque requieren el plan Blaze y credenciales reales; se verificaron por lectura de código y con `node --check`. Sin credenciales, el emulador devuelve `unavailable` al pedir una preferencia.",
          "2. **Notificaciones push**: no se puede verificar la llegada real sin el proyecto de Firebase de producción; en el flavor `mock` el repositorio de notificaciones no hace nada.",
          "3. **App Android sin tests automatizados**: los casos de la sección 5.2 son manuales y dependen del recorrido realizado.",
          "4. **Validación nativa del navegador**: en tres formularios (registro, votación, proveedor) el atributo `required`/`minLength` del HTML bloquea el envío antes que el mensaje propio de la app; los casos E2E-02, E2E-09 y E2E-13 verifican ese comportamiento, que es el que ve el usuario.",
          "5. Las pruebas de punta a punta usan Chromium; no se probaron Firefox ni Safari.", "",
          "## 8. Anexo: listado completo de casos", "",
          "| ID | Tipo | Grupo | Caso | Resultado |", "|---|---|---|---|---|"]
    for r in res:
        o.append(f"| {r['id']} | Punta a punta | {CAT_E2E[r['id']][0]} | {r['name']} | {b(r['status'])} |")
    for m in MANUALES:
        o.append(f"| {m[0]} | Manual APK | {m[2]} | {m[1]} | {b(m[6])} |")
    for a in auto:
        o.append(f"| {a[0]} | {'Reglas' if a[0].startswith('CP-R') else 'Unitaria'} | {a[1]} | {a[3].translate(ESC)} | {b(a[4])} |")
    path = os.path.join(HERE, "03-Casos-de-prueba.md")
    open(path, "w", encoding="utf-8").write("\n".join(o))
    print("escrito", path, total, "casos", ok, "ok")


main()
