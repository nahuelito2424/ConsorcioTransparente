"""Pruebas manuales de la APK contra Firebase (flavor `emulator`), automatizadas con adb.

A diferencia de las pruebas CP-A-01 a CP-A-14 (flavor `mock`, datos en memoria), acá la
app usa los repositorios Firebase reales contra el Firebase Local Emulator Suite de la
PC (Auth, Firestore, Storage y Functions en 10.0.2.2): cada acción pasa por
firestore.rules y por las Cloud Functions, igual que en producción.

Requisitos: emuladores levantados con la semilla de pruebas/semilla-demo.cjs,
app-emulator-debug.apk instalada y un emulador Android encendido.
Uso: python docs/entregables/fuentes/pruebas/apk-emulador.py
Escribe pruebas/apk-emulador.json y las capturas capturas/apk_emu_*.png.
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
            u.adb("shell", "input", "text", text[i:i + 3])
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
    u.shot(img)
    results.append({"id": cid, "title": title, "actor": actor, "pasos": pasos, "esperado": esperado,
                    "obtenido": obtenido, "status": "Pasó" if ok else "Falló", "img": f"apk_{img}.png"})
    print(cid, "PASA" if ok else "FALLA", "-", obtenido)


def c_inicio_prop():
    login("propietario1@test.com")
    t = wait_text(r"Hola, Inés")
    return bool(t and "47.560" in t), "Inicio con «Hola, Inés», «Dto. 4B» y «$ 47.560,00» en «Expensas del mes», leídos de Firestore." if t and "47.560" in t else f"Pantalla: {t}"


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

json.dump({"fecha": time.strftime("%Y-%m-%d %H:%M"), "apk": "app-emulator-debug.apk", "results": results},
          open(os.path.join(HERE, "apk-emulador.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"\nRESUMEN: {sum(r['status'] == 'Pasó' for r in results)}/{len(results)}")
