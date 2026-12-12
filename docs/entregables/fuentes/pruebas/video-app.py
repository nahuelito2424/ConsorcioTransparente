# Graba el video demo de la app Android (flavor "emulator") contra el Firebase Local Emulator
# Suite con la semilla de demostración. Cada tramo se graba por separado con la grabación de
# pantalla del propio emulador de Android (webm, máx. 3 min por tramo) y se anota su cartel en
# tramos.json; video-app-montaje.cjs los une con los carteles en un solo video.
# Requisitos: emulador de Firebase corriendo, emulador de Android con app-emulator-debug.apk.
# Uso: python docs/entregables/fuentes/pruebas/video-app.py <carpeta-de-salida>
import json, os, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
import adbui
from adbui import adb, back, swipe_up, swipe_down, hide_kb, find


def tap(pat, wait=1.5, optional=False, **kw):
    # Si un paso no encuentra su botón, cortar: seguir a ciegas termina tocando fuera de la app.
    ok = adbui.tap(pat, wait=wait, **kw)
    if not ok and not optional:
        adb("emu", "screenrecord", "stop")
        raise SystemExit(f"no se encontró «{pat}»")
    return ok


def login_fields(email):
    adbui.type_into("inputEmail", email); hide_kb(); pause(0.6)
    adbui.type_into("inputPassword", "test1234"); hide_kb(); pause(0.8)
    tap("buttonLogin", wait=5)
    tap("dashboardFragment", wait=1.5)

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "out-video-app"))
PKG = "com.consorciotransparente.app.emulator"
os.makedirs(OUT, exist_ok=True)
tramos = []


def pause(s):
    time.sleep(s)


class tramo:
    """Graba un tramo con su cartel (título + bajada)."""
    def __init__(self, titulo, bajada):
        self.titulo, self.bajada = titulo, bajada
        self.file = os.path.join(OUT, f"tramo_{len(tramos) + 1:02d}.webm")

    def __enter__(self):
        adb("emu", "screenrecord", "start", "--time-limit", "170", self.file.replace("\\", "/"))
        pause(1.2)

    def __exit__(self, *exc):
        pause(1.0)
        adb("emu", "screenrecord", "stop")
        pause(2.5)
        tramos.append(dict(file=os.path.basename(self.file), titulo=self.titulo, bajada=self.bajada))
        print("tramo", len(tramos), self.titulo, flush=True)


def type_slow(pat, text):
    tap(pat, 0.6)
    for word in text.split(" "):
        adb("shell", "input", "text", word)
        adb("shell", "input", "keyevent", "KEYCODE_SPACE")
    adb("shell", "input", "keyevent", "KEYCODE_DEL")
    pause(0.5)


def mas(item):
    tap("masFragment", wait=1.5)
    tap(item, wait=3)


# --- Datos limpios: vacía Firestore del emulador y vuelve a cargar la semilla ---
req = urllib.request.Request("http://127.0.0.1:8080/emulator/v1/projects/demo-consorcio-transparente/databases/(default)/documents", method="DELETE")
urllib.request.urlopen(req).read()
subprocess.run(["node", os.path.join(os.path.dirname(__file__), "semilla-demo.cjs")], check=True, capture_output=True)
adb("shell", "settings", "put", "system", "show_touches", "1")

# ===================== Administradora =====================
adb("shell", "pm", "clear", PKG)
adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1"); pause(4)
with tramo("Ingreso como Administradora", "Marta Gómez · admin@test.com"):
    pause(1.5)
    adb("shell", "pm", "grant", PKG, "android.permission.POST_NOTIFICATIONS")
    login_fields("admin@test.com")
    pause(3)

with tramo("Facturas del mes (HU-01)", "Un gasto sin comprobante queda «Bloqueado» y no suma al total verificado"):
    tap("facturasFragment", wait=3)
    pause(2); swipe_up(); pause(2.5); swipe_down(); pause(1)
    tap("buttonAddExpense", wait=3); pause(3); back(); hide_kb(); pause(1.5)

with tramo("Votaciones (HU-02)", "Un voto por unidad y doble mayoría: unidades y coeficientes (art. 2060 CCyC)"):
    tap("votacionesFragment", wait=3); pause(2)
    tap("Pintura del hall", wait=3); pause(3.5); back(); pause(1.5)

with tramo("Moderación del muro (HU-05)", "Los avisos de los vecinos se publican sólo si el Administrador los aprueba"):
    tap("muroFragment", wait=3); pause(2)
    tap("textModerationBanner", wait=3); pause(2)
    tap("buttonApprove", wait=3); pause(2); back(); pause(2.5)

with tramo("Panel de cobros (HU-04)", "Pago de cada propietario: aprobado, a verificar o rechazado"):
    mas("Panel de cobros"); pause(3); swipe_up(); pause(2); back(); pause(1)

with tramo("Vecinos y roles", "Propietario o Inquilino, y quién integra el consejo. El consorcio no cobra alquiler"):
    mas("^Vecinos$"); pause(3); swipe_up(); pause(2); back(); pause(1)

with tramo("Tickets de mantenimiento (HU-10)", "Cada reclamo con su estado y a quién se derivó"):
    mas("Tickets de mantenimiento"); pause(3.5); back(); pause(1)

with tramo("Rendición de cuentas", "Gastos verificados por categoría, con su comprobante, descargable en PDF"):
    mas("Rendición de cuentas"); pause(3); swipe_up(); pause(2.5); back(); pause(1)

# ===================== Propietaria =====================
# Sin «Cerrar sesión» en el video: en el emulador no hay Cloud Messaging, y el logout se queda
# esperando la desuscripción de los tópicos push. Se reinicia la app limpia en su lugar.
adb("shell", "pm", "clear", PKG)
adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1"); pause(4)
with tramo("Ingreso como Propietaria", "Inés Robledo, unidad 4B · propietario1@test.com"):
    adb("shell", "pm", "grant", PKG, "android.permission.POST_NOTIFICATIONS")
    login_fields("propietario1@test.com"); pause(3)

with tramo("Pagar expensas (HU-03 / HU-04)", "Detalle con el aporte al fondo de reserva; Mercado Pago o comprobante de transferencia"):
    mas("Pagar expensas"); pause(3); swipe_up(); pause(2.5); back(); pause(1)

with tramo("Votar desde el celular (HU-02)", "Vota la unidad a través de su propietario, con su coeficiente"):
    tap("votacionesFragment", wait=3); pause(1.5)
    tap("Pintura del hall", wait=3); pause(1.5)
    tap("Blanco roto", wait=1.5); tap("buttonSubmit", wait=3.5); pause(2); back(); pause(1)

# ===================== Inquilina =====================
adb("shell", "pm", "clear", PKG)
adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1"); pause(4)
with tramo("Ingreso como Inquilina", "Lucía Fariña, unidad 2A · inquilino1@test.com"):
    adb("shell", "pm", "grant", PKG, "android.permission.POST_NOTIFICATIONS")
    login_fields("inquilino1@test.com"); pause(3)

with tramo("El inquilino no vota ni paga al consorcio", "Expensas y voto corresponden al propietario (arts. 2048 y 2060 CCyC)"):
    tap("votacionesFragment", wait=3); pause(1)
    tap("Pintura del hall", wait=3); pause(3.5); back(); pause(1)

with tramo("Proponer un aviso en el muro (HU-05)", "Queda pendiente hasta que el Administrador lo apruebe"):
    tap("muroFragment", wait=3); pause(1.5)
    tap("buttonNewPost", wait=2.5)
    type_slow("inputTitle", "Paquete para el 6A")  # adb input text sólo acepta ASCII
    type_slow("inputBody", "Dejaron un paquete para el 6A en la entrada")
    hide_kb(); pause(1)
    tap("buttonPublish", wait=3); pause(2)

with tramo("Reservar espacios comunes (HU-06)", "Franjas por espacio y día; no se puede reservar dos veces la misma"):
    mas("Reserva de espacios"); pause(2.5)
    tap("Libre", wait=2.5); pause(1)
    tap("^OK$", wait=3)  # diálogo «Confirmar reserva»
    pause(2); swipe_up(); pause(2); back(); pause(1)

with tramo("Directorio de proveedores (HU-08)", "Rubro, teléfono y reseñas con estrellas de los vecinos"):
    mas("Directorio de proveedores"); pause(3)
    tap("Plomer", wait=3); pause(3); back(); pause(1); back(); pause(1)

with tramo("Protocolos de emergencia (HU-07)", "Qué hacer ante incendio, sismo, corte de luz o inundación, también sin conexión"):
    mas("Protocolos de emergencia"); pause(2.5)
    tap("Incendio", wait=3); pause(3); back(); pause(1); back(); pause(1)

with tramo("Modo simple (accesibilidad)", "Letra más grande y botones gigantes para los vecinos mayores"):
    tap("masFragment", wait=1.5); swipe_up(); pause(1)
    tap("Modo simple", wait=3); pause(1)
    tap("dashboardFragment", wait=3); pause(4)
    tap("masFragment", wait=2); swipe_up(); tap("Modo simple", wait=3)
    tap("dashboardFragment", wait=2.5); pause(1)

adb("shell", "settings", "put", "system", "show_touches", "0")
json.dump(tramos, open(os.path.join(OUT, "tramos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("listo", len(tramos), "tramos en", OUT)
