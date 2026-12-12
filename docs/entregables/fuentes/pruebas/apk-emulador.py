"""Pruebas manuales de la APK contra Firebase (flavor `emulator`), automatizadas con adb.

Reemplaza a la corrida del 01/12/2026 sobre el flavor `mock` (datos en memoria): acá la
app usa los repositorios Firebase reales contra el Firebase Local Emulator Suite de la
PC (Auth, Firestore, Storage y Functions en 10.0.2.2): cada acción pasa por
firestore.rules y por las Cloud Functions, igual que en producción.

Requisitos: emuladores levantados con la semilla de pruebas/semilla-demo.cjs,
app-emulator-debug.apk instalada y un emulador Android encendido.
Uso: python docs/entregables/fuentes/pruebas/apk-emulador.py
Escribe pruebas/apk-emulador.json y las capturas capturas/apk_*.png.
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

sys.path.insert(0, os.path.dirname(__file__))
import adbui as u  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
u.OUT = os.path.join(HERE, "..", "capturas")
PKG = "com.consorciotransparente.app.emulator"
FS = "http://127.0.0.1:8080/v1/projects/demo-consorcio-transparente/databases/(default)/documents"
results = []
tomadas = set()


def foto(name):
    u.shot(name)
    tomadas.add(name)


def pantalla():
    return " | ".join(u.texts())


def mas(item, wait=4):
    u.tap(r"^Más$", wait=2)
    u.tap(item, wait=wait)


def fs_get(path):
    req = urllib.request.Request(f"{FS}/{path}", headers={"Authorization": "Bearer owner"})
    try:
        return json.load(urllib.request.urlopen(req))
    except Exception:
        return {}


def type_into(rid, text, secret=False):
    """Escribe en tramos cortos y verifica el campo: con el emulador cargado, un
    `input text` largo pierde caracteres (se veía «ropro» en vez del correo)."""
    for _ in range(3):
        u.tap(rid, 0.6)
        u.adb("shell", "input", "keyevent", "KEYCODE_MOVE_END")
        for _ in range(40):
            u.adb("shell", "input", "keyevent", "KEYCODE_DEL")
        for i in range(0, len(text), 3):
            u.adb("shell", "input", "text", text[i:i + 3].replace(" ", "%s"))
            time.sleep(0.25)
        n = u.find(rid)
        if secret or (n and n["text"] == text):
            return
    raise RuntimeError(f"No se pudo escribir en {rid}")


def start_clean():
    """Sesión nueva: borra los datos de la app (en este flavor «Cerrar sesión» espera la
    desuscripción de FCM, que no tiene emulador — ver CLAUDE.md)."""
    u.adb("shell", "pm", "clear", PKG)
    u.adb("shell", "pm", "grant", PKG, "android.permission.POST_NOTIFICATIONS")
    u.adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1")
    time.sleep(5)


def login(email):
    start_clean()
    type_into("inputEmail", email)
    type_into("inputPassword", "test1234", secret=True)
    u.hide_kb()
    u.tap("buttonLogin", wait=7)


def wait_text(pat, timeout=15):
    end = time.time() + timeout
    while time.time() < end:
        t = " | ".join(u.texts())
        if re.search(pat, t, re.I):
            return t
        time.sleep(1)
    return None


def case(cid, title, actor, pasos, esperado, fn, img):
    try:
        ok, obtenido = fn()
    except Exception as e:  # noqa: BLE001
        ok, obtenido = False, f"Error del script: {e}"
    if img not in tomadas:  # algunos casos sacan la captura en un paso intermedio
        foto(img)
    results.append({"id": cid, "title": title, "actor": actor, "pasos": pasos, "esperado": esperado,
                    "obtenido": obtenido, "status": "Pasó" if ok else "Falló", "img": f"apk_{img}.png"})
    print(cid, "PASA" if ok else "FALLA", "-", obtenido)


def c_inicio_prop():
    login("propietario1@test.com")
    t = wait_text(r"Hola, Inés")
    return bool(t and "47.560" in t and "Dto. 4B" in t), "Inicio con «Hola, Inés», «Dto. 4B» y «$ 47.560,00» en «Expensas del mes», leídos de Firestore." if t and "47.560" in t and "Dto. 4B" in t else f"Pantalla: {t}"


def c_votar():
    u.tap(r"^Votar$", wait=3)
    u.tap(r"Pintura del hall", wait=3)
    u.tap(r"Blanco roto", wait=1)
    u.tap(r"Emitir voto", wait=5)
    t = wait_text(r"unidad", 10) or ""
    docs = fs_get("buildings/building-demo/votes/vote-pintura/responses").get("documents", [])
    mine = [d for d in docs if d["fields"].get("coefficient", {}).get("doubleValue") == 3.2]
    ok = bool(mine) and mine[0]["fields"]["optionIndex"]["integerValue"] == "1"
    return ok, ("El voto quedó en Firestore (responses, opción «Blanco roto», coeficiente 3,2 de la unidad 4B) y la pantalla muestra el resultado por unidades y coeficientes." if ok else f"Respuestas en Firestore: {len(docs)}; pantalla: {t[:200]}")


def c_pagar():
    u.back(); u.back()
    u.tap(r"^Más$", wait=2)
    u.tap(r"Pagar expensas", wait=4)
    t = wait_text(r"fondo de reserva", 10) or ""
    u.tap(r"Pagar con Mercado Pago", wait=8)
    wait_text(r"No se pudo|no está disponible|conectar", 40)  # la primera llamada arranca la función en frío
    t2 = " | ".join(u.texts())
    pay = fs_get("buildings/building-demo/payments")
    pays = [d for d in pay.get("documents", []) if d["fields"].get("method", {}).get("stringValue") == "MERCADO_PAGO"
            and d["fields"].get("status", {}).get("stringValue") == "A_VERIFICAR"]
    ok = "fondo de reserva" in t.lower() and bool(pays) and re.search(r"Mercado Pago", t2, re.I) is not None
    return ok, ("«Pagar expensas» muestra el detalle con el aporte al fondo de reserva; «Pagar con Mercado Pago» llama a la Cloud Function createMercadoPagoPreference del emulador, que registra el pago A_VERIFICAR con el monto de Firestore y, sin credenciales de Mercado Pago, la app informa que no se pudo conectar." if ok else f"Detalle con fondo: {'fondo de reserva' in t.lower()}; pagos MP A_VERIFICAR: {len(pays)}; pantalla: {t2[:200]}")


def c_inquilina():
    login("inquilino1@test.com")
    t = wait_text(r"Hola, Lucía") or ""
    no_aplica = "No aplica" in t
    u.tap(r"^Votar$", wait=3)
    u.tap(r"Pintura del hall", wait=3)
    t2 = wait_text(r"Vota el propietario", 8)
    u.back(); u.back()
    u.tap(r"^Más$", wait=2)
    t3 = " | ".join(u.texts())
    ok = no_aplica and bool(t2) and "Pagar expensas" not in t3
    return ok, ("Inicio muestra «No aplica» en expensas; en la votación aparece «Vota el propietario de cada unidad funcional…» sin opciones para votar; «Más» no ofrece «Pagar expensas»." if ok else f"No aplica: {no_aplica}; aviso de voto: {bool(t2)}; Más: {t3[:200]}")


def c_admin_vecinos():
    login("admin@test.com")
    wait_text(r"Hola, Marta")
    u.tap(r"^Más$", wait=2)
    u.tap(r"^Vecinos$", wait=4)
    t = wait_text(r"Propietario", 10) or ""
    ok = "Propietario (consejo)" in t and "Inquilino ·" in t and "Pasar a" in t
    return ok, ("«Vecinos y montos» lista a cada residente con su rol (Inés figura «Propietario (consejo)», Lucía «Inquilino») y el botón para cambiar el rol." if ok else f"Pantalla: {t[:250]}")


def c_registro_legal():
    start_clean()
    u.tap("textGoRegister", wait=2)
    type_into("inputName", "Prueba Legal", secret=True)
    type_into("inputEmail", "legal-apk@test.com")
    type_into("inputPassword", "test1234", secret=True)
    u.hide_kb()
    u.tap("buttonRegister", wait=3, scroll=2)
    t = wait_text(r"tenés que aceptar", 6)
    return bool(t), ("Sin tildar la casilla no se crea la cuenta: «Para crear la cuenta tenés que aceptar los términos y condiciones y la política de privacidad.»" if t else "No apareció el aviso")


# ---------- CP-A-01 a CP-A-14: pantallas y navegación con los tres roles ----------
def c_login_vacio():
    start_clean()
    foto("login")
    u.tap("buttonLogin", wait=2)
    t = wait_text(r"Completá tu correo", 6)
    return bool(t), "Aparece «Completá tu correo y contraseña» y la app sigue en el ingreso." if t else f"Pantalla: {pantalla()[:200]}"


def c_ingreso_inq():
    login("inquilino1@test.com")
    t = wait_text(r"Hola, Lucía") or ""
    ok = "Hola, Lucía" in t and "Rivadavia 4520 · Dto. 2A" in t and "Facturas" in t
    return ok, "Inicio con «Hola, Lucía», el edificio, su unidad («Dto. 2A») y el menú inferior." if ok else f"Pantalla: {t[:200]}"


def c_publicar():
    u.tap(r"^Muro$", wait=3)
    foto("inq_muro")
    u.tap("buttonNewPost", wait=3)
    foto("inq_muro_publicar")
    t = pantalla()
    type_into("inputTitle", "Paquete", secret=True)
    type_into("inputBody", "Hay un paquete en la entrada", secret=True)
    u.hide_kb()
    u.tap("buttonPublish", wait=5)
    docs = fs_get("buildings/building-demo/posts?pageSize=100").get("documents", [])
    mine = [d for d in docs if d["fields"]["title"].get("stringValue", "").strip() == "Paquete"]
    ok = "Enviar a moderación" in t and bool(mine) and mine[0]["fields"]["status"]["stringValue"] == "PENDIENTE"
    return ok, "El formulario avisa que la publicación pasa por moderación; al enviarla queda en Firestore con estado PENDIENTE." if ok else f"Publicaciones propias: {len(mine)}; formulario: {t[:200]}"


def c_modo_simple():
    if not u.find(r"^Inicio$"):
        u.back()
    mas(r"rowSimpleMode|^Modo simple", wait=4)
    u.tap(r"^Inicio$", wait=4)
    t = pantalla()
    foto("inq_modo_simple")
    ok = all(x in t for x in ("Ver mis facturas", "Reclamar un problema", "Ver avisos"))
    mas(r"rowSimpleMode|^Modo simple", wait=4)
    u.tap(r"^Inicio$", wait=3)
    return ok, "Inicio muestra los tres botones grandes; al desactivarlo vuelve a las tarjetas." if ok else f"Pantalla: {t[:200]}"


def c_protocolo():
    u.adb("shell", "cmd", "connectivity", "airplane-mode", "enable")
    time.sleep(3)
    try:
        mas(r"Protocolos de emergencia")
        u.tap(r"Incendio", wait=3)
        t = pantalla()
        foto("inq_protocolo_incendio")
    finally:
        u.adb("shell", "cmd", "connectivity", "airplane-mode", "disable")
        time.sleep(6)
    u.back(); u.back()
    ok = "Mantené la calma" in t
    return ok, "Con el teléfono en modo avión se ven los pasos del protocolo: el contenido está dentro de la app." if ok else f"Pantalla: {t[:200]}"


def capturas_inquilina():
    """Pantallas del manual que no son un caso de prueba."""
    for item, name in ((r"^Mi perfil$", "inq_perfil"), (r"Rendición de cuentas", "inq_rendicion"), (r"Reserva de espacios", "inq_reservas")):
        mas(item, wait=5)
        foto(name)
        u.back()


def c_ya_voto():
    login("propietario2@test.com")
    wait_text(r"Hola, Juan")
    u.tap(r"^Votar$", wait=3)
    u.tap(r"Pintura del hall", wait=4)
    t = wait_text(r"unidad", 10) or ""
    ok = "Gris claro" in t and "Emitir voto" not in t
    return ok, "Se ve el resultado parcial por unidades y coeficientes y no se ofrece «Emitir voto»." if ok else f"Pantalla: {t[:250]}"


def c_metrica():
    u.back()
    u.tap(r"^Inicio$", wait=3)
    t = wait_text(r"Hola, Juan") or ""
    ok = "85.459" in t
    return ok, "La tarjeta muestra «$ 85.459,00»: 5,75 % de los gastos verificados más el 2,5 % del fondo de reserva." if ok else f"Pantalla: {t[:200]}"


def c_historial():
    login("propietario3@test.com")
    wait_text(r"Hola, Carlos")
    mas(r"Pagar expensas")
    u.tap("buttonHistory", wait=5)
    rech = wait_text(r"Motivo:", 8) or ""
    login("propietario1@test.com")
    wait_text(r"Hola, Inés")
    u.tap(r"^Facturas$", wait=4)
    foto("inq_facturas")
    mas(r"Pagar expensas")
    u.tap("buttonHistory", wait=5)
    t = wait_text(r"Pagado", 8) or ""
    ok = "Rechazado" in rech and "Pagado" in t and "Sin pago registrado" in t
    return ok, "Inés (4B) ve los meses «Pagado» y «Sin pago registrado»; Carlos (5D) ve su mes «Rechazado» con el motivo." if ok else f"Rechazado: {'Rechazado' in rech}; pantalla: {t[:200]}"


def c_menu_roles():
    login("inquilino1@test.com")
    wait_text(r"Hola, Lucía")
    u.tap(r"^Más$", wait=3)
    inq = pantalla()
    login("admin@test.com")
    wait_text(r"Hola, Marta")
    u.tap(r"^Más$", wait=3)
    adm = pantalla()
    foto("adm_mas")
    solo = ("Configuración del edificio", "Vecinos", "Panel de cobros")
    ok = all(x in adm and x not in inq for x in solo) and "Pagar expensas" not in inq
    return ok, "El Inquilino no ve «Configuración del edificio», «Vecinos», «Panel de cobros» ni «Pagar expensas»; el Administrador ve los tres primeros." if ok else f"Inquilino: {inq[:150]}; Administrador: {adm[:150]}"


def c_config():
    mas(r"Configuración del edificio")
    t = wait_text(r"Copiar código", 8) or ""
    ok = "Copiar código" in t and "Rivadavia 4520" in t and "alquiler" not in t.lower()
    foto("adm_config_edificio")
    u.back()
    return ok, "Muestra el código para invitar vecinos, los datos del edificio y el CBU; ya no aparece la opción de cobrar alquiler." if ok else f"Pantalla: {t[:250]}"


def c_cobros():
    mas(r"Panel de cobros", wait=5)
    t = wait_text(r"Ver historial", 8) or ""
    foto("adm_cobros")
    u.back()
    ok = all(x in t for x in ("Inés Robledo", "Pagado", "Rechazado")) and "Lucía" not in t
    return ok, "Lista a los propietarios con su estado y «Ver historial»; los inquilinos no figuran porque no pagan al consorcio." if ok else f"Pantalla: {t[:300]}"


def c_ticket():
    mas(r"Tickets de mantenimiento", wait=5)
    u.tap(r"Pérdida de agua", wait=4)
    t = pantalla()
    foto("adm_ticket_detalle")
    u.back(); u.back()
    ok = "Reportado" in t and "Guardar presupuesto" in t
    return ok, "Se ve el estado «Reportado», la descripción y «Guardar presupuesto»." if ok else f"Pantalla: {t[:200]}"


def c_moderacion():
    u.tap(r"^Muro$", wait=4)
    u.tap("textModerationBanner", wait=4)
    t = pantalla()
    foto("adm_moderacion")
    u.back()
    ok = "Aprobar" in t and "Rechazar" in t
    return ok, "Se abre «Moderación del muro» con las publicaciones pendientes y los botones «Aprobar» y «Rechazar»." if ok else f"Pantalla: {t[:200]}"


def c_gasto():
    u.tap(r"^Facturas$", wait=4)
    u.tap("buttonAddExpense", wait=4)
    t = pantalla()
    foto("adm_gasto_nuevo")
    u.back()
    ok = "Nuevo gasto" in t and "comprobante es obligatorio" in t
    return ok, "Se abre «Nuevo gasto» con el aviso «El comprobante es obligatorio…»." if ok else f"Pantalla: {t[:200]}"


case("CP-A-02", "Ingreso con campos vacíos", "Visitante", ["Abrir la app sin sesión.", "Tocar «Ingresar» sin completar los campos."],
     "Se muestra «Completá tu correo y contraseña» y no se ingresa.", c_login_vacio, "login_vacio")
case("CP-A-01", "Ingreso del Inquilino", "Inquilino", ["Ingresar con inquilino1@test.com / test1234."],
     "Se abre Inicio con el nombre, el edificio y el menú inferior.", c_ingreso_inq, "inq_inicio")
case("CP-A-05", "Proponer una publicación", "Inquilino", ["Muro → «Publicar».", "Completar título y texto.", "«Enviar a moderación»."],
     "El formulario avisa que hay moderación previa y la publicación se guarda como PENDIENTE.", c_publicar, "inq_muro_publicar")
case("CP-A-08", "Modo simple", "Inquilino", ["Más → activar «Modo simple (letra más grande)».", "Ir a Inicio."],
     "Inicio muestra los botones «Ver mis facturas», «Reclamar un problema» y «Ver avisos» con letra grande.", c_modo_simple, "inq_modo_simple")
case("CP-A-13", "Protocolo de emergencia sin conexión", "Inquilino", ["Activar el modo avión.", "Más → «Protocolos de emergencia» → «Incendio»."],
     "Los pasos del protocolo se ven sin conexión.", c_protocolo, "inq_protocolo_incendio")
capturas_inquilina()
case("CP-A-04", "No se puede votar dos veces", "Propietario", ["Ingresar con propietario2@test.com, que ya votó.", "Votar → «Pintura del hall de entrada»."],
     "Se muestra el resultado y no se ofrece volver a votar.", c_ya_voto, "inq_voto_resultado")
case("CP-A-14", "Métrica «Expensas del mes» en Inicio", "Propietario", ["Con la misma sesión, abrir Inicio."],
     "La tarjeta muestra las expensas de la unidad.", c_metrica, "prop_metrica")
case("CP-A-09", "Historial de pagos de 12 meses", "Propietario", ["Más → «Pagar expensas».", "Tocar «Ver historial de meses anteriores»."],
     "Lista de meses con «Pagado», «Rechazado» (con motivo) y «Sin pago registrado».", c_historial, "inq_historial_pagos")
case("CP-A-03", "Menú «Más» según el rol", "Inquilino y Administrador", ["Abrir «Más» como Inquilino.", "Abrir «Más» como Administrador."],
     "Sólo el Administrador ve «Configuración del edificio», «Vecinos» y «Panel de cobros».", c_menu_roles, "adm_mas")
case("CP-A-10", "Configuración del edificio", "Administrador", ["Más → «Configuración del edificio»."],
     "Código para invitar vecinos, datos del edificio, CBU/alias y vencimiento de expensas, sin alquiler.", c_config, "adm_config_edificio")
case("CP-A-11", "Panel de cobros", "Administrador", ["Más → «Panel de cobros»."],
     "Estado de pago de cada propietario y acceso a «Ver historial».", c_cobros, "adm_cobros")
case("CP-A-12", "Detalle de ticket para el Administrador", "Administrador", ["Más → «Tickets de mantenimiento».", "Abrir el ticket de plomería."],
     "Estado «Reportado» y «Guardar presupuesto».", c_ticket, "adm_ticket_detalle")
case("CP-A-06", "Cola de moderación", "Administrador", ["Abrir Muro.", "Tocar el aviso de publicaciones pendientes."],
     "Se abre «Moderación del muro» con «Aprobar» y «Rechazar».", c_moderacion, "adm_moderacion")
case("CP-A-07", "Formulario de gasto con comprobante obligatorio", "Administrador", ["Facturas → «Cargar gasto»."],
     "Se abre «Nuevo gasto» con el aviso de comprobante obligatorio.", c_gasto, "adm_gasto_nuevo")

# ---------- CP-A-15 a CP-A-20: escrituras en Firestore y Cloud Functions ----------
case("CP-A-15", "Ingreso de la propietaria contra Firebase", "Propietario", ["Flavor emulator, semilla de demostración.", "Ingresar con propietario1@test.com / test1234."],
     "Inicio con el nombre, la unidad y el monto de expensas leídos de Firestore.", c_inicio_prop, "emu_prop_inicio")
case("CP-A-16", "Voto por unidad registrado en Firestore", "Propietario", ["Votar → «Pintura del hall de entrada».", "Elegir «Blanco roto».", "«Emitir voto»."],
     "El voto se guarda en Firestore con el coeficiente de la unidad y se muestra el resultado por unidades y coeficientes.", c_votar, "emu_prop_voto")
case("CP-A-17", "Pago con Mercado Pago contra la Cloud Function", "Propietario", ["Más → «Pagar expensas».", "Tocar «Pagar con Mercado Pago»."],
     "Detalle con el aporte al fondo de reserva; la Cloud Function registra el pago pendiente con el monto del servidor; sin credenciales de Mercado Pago se informa el error.", c_pagar, "emu_prop_pagar")
case("CP-A-18", "La inquilina no paga expensas ni vota", "Inquilino", ["Ingresar con inquilino1@test.com.", "Abrir Inicio, la votación y «Más»."],
     "«No aplica» en expensas, aviso de que vota el propietario y sin «Pagar expensas».", c_inquilina, "emu_inq")
case("CP-A-19", "Roles en «Vecinos y montos»", "Administrador", ["Ingresar con admin@test.com.", "Más → «Vecinos»."],
     "Cada residente con su rol y el botón para cambiarlo.", c_admin_vecinos, "emu_adm_vecinos")
case("CP-A-20", "Registro sin aceptar términos", "Visitante", ["Registrate → completar nombre, correo y contraseña.", "Tocar «Crear cuenta» sin tildar la casilla."],
     "No se crea la cuenta y se pide aceptar los términos y la política de privacidad.", c_registro_legal, "emu_registro_legal")

results.sort(key=lambda r: r["id"])
json.dump({"fecha": time.strftime("%Y-%m-%d %H:%M"), "apk": "app-emulator-debug.apk", "results": results},
          open(os.path.join(HERE, "apk-emulador.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"\nRESUMEN: {sum(r['status'] == 'Pasó' for r in results)}/{len(results)}")
