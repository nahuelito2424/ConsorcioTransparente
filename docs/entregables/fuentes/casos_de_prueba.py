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
# Los casos de abajo se ejecutaron el 01/12/2026, ANTES de la corrección de dominio
# (el inquilino votaba y pagaba): esos flujos pasaron al propietario y se volvieron a
# ejecutar contra Firebase (flavor emulator) en CP-A-15 a CP-A-18.
NOTA_DOMINIO = {
    "CP-A-04": "Igual al esperado (corrida del 01/12/2026, con el modelo anterior en el que votaba el inquilino). Tras la corrección, vota el propietario: ver CP-A-16 y CP-A-18.",
    "CP-A-09": "Igual al esperado (corrida del 01/12/2026, con el modelo anterior). Hoy el menú dice «Pagar expensas» y sólo lo ve el propietario: ver CP-A-17 y CP-A-18.",
}
DEFECTO_A14 = "Muestra «$ 50.000,00», el monto de expensas del inquilino de prueba. En la primera corrida mostraba «$ 0,00» siempre (DEF-02); se corrigió y se volvió a ejecutar."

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
    emu = apk_emu["results"]; n_emu = len(emu); ok_emu = sum(1 for r in emu if r["status"] == "Pasó")
    n_cf = len(CF); ok_cf = sum(1 for c in CF if c[0] == "PASA")
    total = n_auto + n_e2e + n_man + n_emu + n_cf; ok = ok_auto + ok_e2e + ok_man + ok_emu + ok_cf
    dur = sum(a[5] for a in auto) / 1000
    o = ["---", "titulo: Casos de prueba",
         "subtitulo: Estrategia de pruebas, entorno, resultados de las corridas y catálogo de casos de Consorcio Transparente: pruebas automatizadas, pruebas de punta a punta de la web, pruebas de la APK contra Firebase y pruebas de las Cloud Functions en ejecución.",
         "---", "", "## 1. Introducción y alcance", "",
         "Este documento describe cómo se prueba Consorcio Transparente y presenta los casos de prueba tal como existen y se ejecutaron. No contiene casos inventados para el documento: los automatizados se toman de los tests del repositorio; los de punta a punta, de un script de Playwright que recorre la web real contra el emulador de Firebase; los de la APK, de recorridos en un emulador Android; y los de Cloud Functions, de una prueba de integración que ejecuta cada función en el emulador de Functions.", "",
         "**Versión 1.1 (11/12/2026).** Incorpora las correcciones del docente: el dominio sin alquiler, con roles Propietario e Inquilino y consejo; las pruebas de la APK **contra Firebase** (flavor `emulator`) además de la variante `mock`; la ejecución real de las Cloud Functions y de la llamada a Mercado Pago; y la corrección de DEF-03. Los casos automatizados, de punta a punta, de APK contra Firebase y de Cloud Functions se corrieron el **11/12/2026** sobre la rama `feature/correcciones-profe`; los manuales con la variante `mock` (CP-A-01 a CP-A-14) son de la corrida del 01/12/2026.", "",
         "| Dato | Valor |", "|---|---|",
         f"| Casos de prueba ejecutados | {total} |",
         f"| Pasaron | {ok} ({ok * 100 // total} %) |",
         f"| Fallaron | {total - ok} (los 4 defectos encontrados se corrigieron, sección 6) |",
         f"| Automatizados (Vitest) | {n_auto}: {nr} de reglas de seguridad y {nu} unitarios |",
         f"| De punta a punta (web, Playwright) | {n_e2e} |",
         f"| APK Android, variante mock (datos en memoria) | {n_man} |",
         f"| APK Android contra Firebase (flavor emulator) | {n_emu} |",
         f"| Cloud Functions en ejecución (emulador) | {n_cf} |", "",
         "Fuente: web/tests/firestore-rules.test.ts · web/src/**/*.test.ts · functions/test/emulator-integration.cjs · docs/entregables/fuentes/pruebas/*", "",
         "## 2. Estrategia de pruebas", "",
         "La arquitectura del sistema define dónde tiene que estar cada prueba: como no hay backend propio, **la seguridad vive en las reglas de Firestore** y se prueba contra el emulador real; los **cálculos de negocio** son funciones puras en `web/src/lib/` y se prueban aislados; y el **comportamiento visible** se prueba recorriendo la interfaz.", "",
         "| Nivel | Qué prueba | Herramienta | Dependencias | Casos |", "|---|---|---|---|---|",
         f"| Reglas de seguridad | Que cada rol pueda y no pueda leer o escribir lo que corresponde (moderación, un voto, montos, coeficiente, proveedores, perfiles). | Vitest 5 + `@firebase/rules-unit-testing` 6 | Emulador de Firestore (puerto 8080) | {nr} |",
         f"| Unitarias | Cálculo de expensas por coeficiente, rendición por categoría, períodos, filtros de pago, cumpleaños. | Vitest 5 | Ninguna | {nu} |",
         f"| Punta a punta (web) | Flujos completos en el navegador: registro, ingreso, permisos por ruta, gastos, muro, votación, reservas, reclamos, proveedores, rendición. | Playwright 1.64 (Chromium) | Emulador (Auth, Firestore, Storage) + Vite | {n_e2e} |",
         f"| Manuales (Android, mock) | Pantallas y flujos de la APK con datos en memoria. | Emulador Android + adb | APK `mockDebug` | {n_man} |",
         f"| APK contra Firebase | Flujos con los tres roles que escriben en Firestore y llaman a Cloud Functions: voto por unidad, pago con Mercado Pago, roles, registro con términos. | Emulador Android + adb (`pruebas/apk-emulador.py`) | APK `emulatorDebug` + Emulator Suite con Functions | {n_emu} |",
         f"| Cloud Functions | Callables de Mercado Pago (rol, pertenencia, monto del servidor), webhook con firma, triggers de reclamos y las cuatro funciones programadas (cierre de votación por doble mayoría, borrado del muro, vencimientos, cumpleaños). | Node + `functions/test/emulator-integration.cjs` | Emulador de Auth, Firestore y Functions | {n_cf} |", "",
         "### Convenciones", "",
         "- Cada prueba arma sus propios datos: los tests de reglas crean usuarios y edificios en cada caso; las de punta a punta parten de una semilla limpia (`pruebas/semilla-demo.cjs`).",
         "- Los tests de reglas usan un proyecto `demo-*` del emulador y **borran sus datos** al terminar; por eso la semilla de punta a punta se carga después.",
         "- Los nombres de los casos están en español y describen la regla que fijan.",
         "- La app Android no tiene tests unitarios (carpetas `test`/`androidTest` vacías); se cubre con recorridos en el emulador, automatizados con adb (`pruebas/adbui.py`), en sus dos variantes: `mock` y contra Firebase.", "",
         "## 3. Entorno y comandos", "",
         "| Elemento | Valor |", "|---|---|",
         "| Sistema operativo | Windows 11 Pro |", "| Node.js | 20+ (el del sistema) |",
         "| Vitest | 5.0 |", "| Playwright | 1.64 con Chromium incluido |",
         "| Firebase CLI / Emulator Suite | Auth 9099, Firestore 8080, Storage 9199, Functions 5001; proyecto `demo-consorcio-transparente`; Java del JBR de Android Studio |",
         "| Android | Emulador «Medium Phone» API 36; `app-mock-debug.apk` y `app-emulator-debug.apk` |",
         "| Base del código | rama `feature/correcciones-profe` (11/12/2026); APK mock: commit `3491656` (01/12/2026) |", "",
         "| Objetivo | Comando |", "|---|---|",
         "| Levantar el emulador | `firebase emulators:start --only auth,firestore,storage --project demo-consorcio-transparente` |",
         "| Tests unitarios y de reglas | `cd web && npx vitest run` |",
         "| Reporte JSON | `npx vitest run --reporter=json --outputFile=vitest.json` |",
         "| Sembrar datos de demostración | `node docs/entregables/fuentes/pruebas/semilla-demo.cjs` |",
         "| Web contra el emulador | `VITE_USE_EMULATOR=true VITE_FIREBASE_PROJECT_ID=demo-consorcio-transparente npx vite` |",
         "| Pruebas de punta a punta | `node docs/entregables/fuentes/pruebas/e2e-web.cjs <carpeta-salida>` |",
         "| APK de prueba | `./gradlew assembleMockDebug` y `./gradlew assembleEmulatorDebug` |",
         "| APK contra Firebase | emuladores con Functions + semilla, luego `python docs/entregables/fuentes/pruebas/apk-emulador.py` |",
         "| Cloud Functions | `firebase emulators:exec --only auth,firestore,functions --project demo-consorcio-transparente \"node functions/test/emulator-integration.cjs\"` |", "",
         "## 4. Resultados de las corridas", "",
         f'<div class="kpis"><div class="kpi"><b>{total}</b><span>casos ejecutados</span></div><div class="kpi"><b>{ok}</b><span>pasaron</span></div><div class="kpi"><b>{total - ok}</b><span>fallaron</span></div><div class="kpi"><b>{dur:.1f} s</b><span>duración de Vitest</span></div></div>', "",
         "| Suite | Archivo | Casos | Pasaron | Fallaron | Estado |", "|---|---|---|---|---|---|"]
    for key, (suite, pref, path, dep) in SUITES.items():
        xs = [a for a in auto if a[1] == suite]
        p = sum(1 for a in xs if a[4] == "passed")
        o.append(f"| {suite} | `{path}` | {len(xs)} | {p} | {len(xs) - p} | {b('passed' if p == len(xs) else 'failed')} |")
    o.append(f"| Punta a punta web | `pruebas/e2e-web.cjs` | {n_e2e} | {ok_e2e} | {n_e2e - ok_e2e} | {b('Pasó' if ok_e2e == n_e2e else 'Falló')} |")
    o.append(f"| APK mock (01/12) | — | {n_man} | {ok_man} | {n_man - ok_man} | {b('Pasó' if ok_man == n_man else 'Falló')} |")
    o.append(f"| APK contra Firebase | `pruebas/apk-emulador.py` | {n_emu} | {ok_emu} | {n_emu - ok_emu} | {b('Pasó' if ok_emu == n_emu else 'Falló')} |")
    o.append(f"| Cloud Functions | `functions/test/emulator-integration.cjs` | {n_cf} | {ok_cf} | {n_cf - ok_cf} | {b('Pasó' if ok_cf == n_cf else 'Falló')} |")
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
          "La variante `emulator` usa los mismos repositorios Firebase que producción, apuntados al Emulator Suite de la PC (Auth, Firestore, Storage y Functions). Cada acción pasa por `firestore.rules` y por las Cloud Functions; el script verifica en Firestore lo que la app escribió. Usuarios de la semilla: `propietario1@test.com` (Inés, 4B, consejo), `inquilino1@test.com` (Lucía, 2A) y `admin@test.com`.", ""]
    for r in emu:
        o.append(ficha(r["id"], r["title"], r["status"], [("Actor", r["actor"]), ("Pasos", ol(r["pasos"])),
                                                           ("Resultado esperado", r["esperado"]), ("Resultado obtenido", r["obtenido"])], r["img"]))
    o += ["### 5.3 Pruebas manuales de la APK (variante mock)", "",
          "Ejecutadas el 01/12/2026 con `app-mock-debug.apk` en el emulador, con los usuarios de prueba `inquilino@mock.com` y `admin@mock.com`, antes de la corrección de dominio. La variante mock no usa Firebase: estas pruebas cubren pantallas y navegación; el comportamiento contra el servidor está en la sección 5.2.", ""]
    for cid, tit, act, pre, pasos, esp, st, img in MANUALES:
        obt = DEFECTO_A14 if cid == "CP-A-14" else NOTA_DOMINIO.get(cid, "Igual al esperado.")
        o.append(ficha(cid, tit, st, [("Actor", act), ("Precondiciones", "<br>".join(pre)), ("Pasos", ol(pasos)),
                                      ("Resultado esperado", esp), ("Resultado obtenido", code(obt))], img))
    o += ["### 5.4 Cloud Functions en ejecución", "",
          "Cada función corre en el emulador de Functions contra el emulador de Firestore. Las callables se invocan por HTTP con un token real del emulador de Auth; las programadas, con su handler real (el emulador no las dispara solo); los triggers, escribiendo el documento. Sin credenciales de Mercado Pago, la API de Mercado Pago rechaza la preferencia y la función responde `unavailable`: se prueba todo lo anterior a ese paso. Las notificaciones push no tienen emulador: CF-18 a CF-22 verifican en el registro de la corrida que cada función llegó hasta el envío.", "",
          "| ID | Caso | Detalle | Resultado |", "|---|---|---|---|"]
    for st, cid, desc, det in CF:
        o.append(f"| {cid} | {desc.translate(ESC)} | {(det or '').translate(ESC)} | {b('passed' if st == 'PASA' else 'failed')} |")
    o += ["", "### 5.5 Pruebas automatizadas de reglas de seguridad", "",
          "Cada caso intenta una lectura o escritura con un usuario autenticado concreto contra el emulador y comprueba que la regla la permita o la rechace (`assertSucceeds` / `assertFails`).", "",
          "| ID | Colección o campo | Caso | Resultado |", "|---|---|---|---|"]
    for a in auto:
        if a[0].startswith("CP-R"):
            o.append(f"| {a[0]} | {a[2].translate(ESC)} | {a[3].translate(ESC)} | {b(a[4])} |")
    o += ["", "### 5.6 Pruebas unitarias", "", "| ID | Función | Caso | Resultado |", "|---|---|---|---|"]
    for a in auto:
        if a[0].startswith("CP-U"):
            o.append(f"| {a[0]} | `{a[2]}` | {a[3].translate(ESC)} | {b(a[4])} |")
    o += ["", "## 6. Defectos encontrados", "",
          "Las pruebas de la primera corrida (01/12/2026) encontraron dos defectos; el tercero surgió de la revisión del código y el cuarto de las pruebas de la APK contra Firebase del 11/12/2026. Los cuatro están corregidos y sus casos se volvieron a ejecutar con resultado aprobado.", "",
          "| ID | Caso | Severidad | Descripción | Causa | Corrección | Estado |", "|---|---|---|---|---|---|---|",
          "| DEF-01 | E2E-01 | Media | Al registrarse con un código de edificio inexistente no se mostraba ningún aviso: la cuenta se creaba, se iniciaba sesión y el usuario veía «Tu usuario todavía no está asignado a un edificio.» sin saber por qué. | `RegisterPage.tsx`: `createUserWithEmailAndPassword` inicia sesión y el `<Navigate to=\"/\">` redirigía antes de mostrar el error o «Cuenta creada». | La redirección se suspende mientras dura el alta (`registering`); con código inválido se muestra «Cuenta creada, sin edificio» y el botón «Entrar». | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-02 | CP-A-14 | Baja | En Inicio de la APK, «Expensas del mes» mostraba siempre $ 0,00. | `DashboardFragment.kt`: `currencyFormat.format(0)`. | Se muestra `data.user.expensesAmount`; el inquilino del flavor mock tiene $ 50.000 cargados. | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-03 | Revisión de código | Baja | El margen de 24 horas para cancelar una reserva sólo lo controla la app Android; la web y las reglas permiten cancelar en cualquier momento. | `ReservasActivity.canModify` sin equivalente en `ReservasPage.tsx` ni en `firestore.rules`. | La regla de `reservations` exige `request.time + 24 h <= inicio de la franja` para el autor (el Administrador puede siempre); la web usa `canModifyReservation` (`lib/reservas.ts`). Verificado por 4 casos de reglas, 6 unitarios y E2E-17. | <span class=\"b ok\">CORREGIDO</span> |",
          "| DEF-04 | CP-A-17 | Media | En la APK contra Firebase, «Pagar con Mercado Pago» fallaba con «Please set a valid API key» sin llegar a la Cloud Function. | `app/src/emulator/google-services.json` tenía la clave ficticia `demo-api-key`; el SDK de Functions pide un token de Firebase Installations, que rechaza claves sin el formato de una clave de Google. Auth y Firestore no lo validan, por eso el resto de la app funcionaba. | Clave ficticia con formato válido (no es una credencial real). La llamada llega a `createMercadoPagoPreference`, que registra el pago y consulta a Mercado Pago. | <span class=\"b ok\">CORREGIDO</span> |", "",
          "## 7. Limitaciones", "",
          "1. **Pago real con Mercado Pago**: las Cloud Functions se ejecutaron (sección 5.4) y la APK llegó hasta la API de Mercado Pago (CP-A-17), pero completar un pago y recibir el webhook firmado requiere credenciales de prueba de una cuenta de Mercado Pago Developers y una URL pública para el webhook. Es el único tramo sin ejecutar; la configuración de los secretos está en el `README.md` de la raíz.",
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
    for m in MANUALES:
        o.append(f"| {m[0]} | APK mock | {m[2]} | {m[1]} | {b(m[6])} |")
    for st, cid, desc, det in CF:
        o.append(f"| {cid} | Cloud Functions | Servidor | {desc.translate(ESC)} | {b('passed' if st == 'PASA' else 'failed')} |")
    for a in auto:
        o.append(f"| {a[0]} | {'Reglas' if a[0].startswith('CP-R') else 'Unitaria'} | {a[1]} | {a[3].translate(ESC)} | {b(a[4])} |")
    path = os.path.join(HERE, "03-Casos-de-prueba.md")
    open(path, "w", encoding="utf-8").write("\n".join(o))
    print("escrito", path, total, "casos", ok, "ok")


main()
