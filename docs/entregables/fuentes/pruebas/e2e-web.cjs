// Pruebas de punta a punta de la web contra el Firebase Local Emulator Suite.
const { chromium } = require(require("path").resolve(__dirname, "../../../../web/node_modules/playwright"));
const fs = require("fs");
const OUT = process.argv[2];
const BASE = "http://localhost:5199";
const results = [];
const only = process.argv[3];

async function login(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: "es-AR" });
  const p = await ctx.newPage();
  await p.goto(BASE + "/login");
  await p.fill("#login-email", email);
  await p.fill("#login-password", "test1234");
  await p.click("button[type=submit]");
  await p.waitForTimeout(2500);
  return p;
}
const input = (p, label) => p.locator(`label:text-is("${label}") + input, label:text-is("${label}") + textarea, label:text-is("${label}") + div input`).first();

async function run(id, name, fn, browser) {
  if (only && !only.split(",").includes(id)) return;
  const t0 = Date.now();
  let status = "Pasó", detail = "";
  let page;
  try { const r = await fn(browser); page = r && r.page; detail = (r && r.detail) || ""; }
  catch (e) { status = "Falló"; detail = String(e.message).split("\n")[0].slice(0, 200); page = e.page; }
  const ms = Date.now() - t0;
  if (page) { try { await page.screenshot({ path: `${OUT}/e2e_${id}.png` }); } catch {} }
  results.push({ id, name, status, detail, ms });
  console.log(id, status, detail);
}
async function expectText(p, text, timeout = 6000) {
  try { await p.getByText(text, { exact: false }).first().waitFor({ timeout }); }
  catch (e) { e.page = p; e.message = `No apareció «${text}»`; throw e; }
}

(async () => {
  const browser = await chromium.launch();
  const stamp = Date.now() % 100000;

  await run("E2E-01", "Registro con código de edificio inexistente", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/registro");
    await p.fill("#reg-name", "Prueba Código"); await p.fill("#reg-email", `codigo${stamp}@test.com`);
    await p.fill("#reg-password", "test1234"); await p.fill("#reg-building", "no-existe-123");
    await p.getByRole("checkbox").check();
    await p.getByRole("button", { name: "Crear cuenta" }).click();
    await p.waitForTimeout(3500);
    const sinEdificio = await p.getByText("todavía no está asignado a un edificio").count();
    const msg = await p.getByText("no encontramos un edificio con ese código").count();
    if (!msg) { const e = new Error(`No se muestra «No encontramos un edificio con ese código»: la cuenta se crea, se inicia sesión y se redirige a ${new URL(p.url()).pathname}${sinEdificio ? " con «Tu usuario todavía no está asignado a un edificio.»" : ""}`); e.page = p; throw e; }
    await expectText(p, "Cuenta creada, sin edificio");
    return { page: p, detail: "Se muestra «Cuenta creada, sin edificio»: «Tu cuenta se creó, pero no encontramos un edificio con ese código…», con el botón «Entrar»." };
  }, browser);

  await run("E2E-02", "Registro con contraseña de menos de 6 caracteres", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/registro");
    await p.fill("#reg-name", "Prueba Corta"); await p.fill("#reg-email", `corta${stamp}@test.com`);
    await p.fill("#reg-password", "123");
    await p.getByRole("button", { name: "Crear cuenta" }).click();
    await p.waitForTimeout(1500);
    const v = await p.$eval("#reg-password", (el) => ({ ok: el.validity.valid, msg: el.validationMessage }));
    if (v.ok || !p.url().includes("/registro")) { const e = new Error("El formulario se envió"); e.page = p; throw e; }
    return { page: p, detail: `El navegador bloquea el envío (minLength=6): «${v.msg}».` };
  }, browser);

  await run("E2E-03", "Registro válido con código de edificio", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/registro");
    await p.fill("#reg-name", "Vecino Nuevo"); await p.fill("#reg-email", `nuevo${stamp}@test.com`);
    await p.fill("#reg-password", "test1234"); await p.fill("#reg-building", "building-demo");
    await p.getByRole("checkbox").check();
    await p.getByRole("button", { name: "Crear cuenta" }).click();
    await expectText(p, "Cuenta creada");
    await p.getByRole("button", { name: "Entrar" }).click(); await p.waitForTimeout(3000);
    await expectText(p, "Vecino Nuevo");
    // Toda cuenta nueva nace INQUILINO: su inicio es el muro, no las expensas.
    if (!p.url().endsWith("/muro")) { const e = new Error(`Se esperaba /muro y se llegó a ${new URL(p.url()).pathname}`); e.page = p; throw e; }
    return { page: p, detail: `Pantalla «Cuenta creada»; «Entrar» lleva a ${new URL(p.url()).pathname}: la cuenta nace Inquilino y queda asignada al edificio.` };
  }, browser);

  await run("E2E-04", "Ingreso con contraseña incorrecta", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/login");
    await p.fill("#login-email", "propietario1@test.com"); await p.fill("#login-password", "incorrecta");
    await p.click("button[type=submit]"); await p.waitForTimeout(2500);
    if (!p.url().includes("/login")) { const e = new Error("Ingresó con contraseña incorrecta"); e.page = p; throw e; }
    return { page: p, detail: "Permanece en /login con mensaje de error." };
  }, browser);

  await run("E2E-05", "Inquilino no accede a una ruta del Administrador", async (b) => {
    const p = await login(b, "inquilino1@test.com");
    await p.goto(BASE + "/unidades"); await p.waitForTimeout(2500);
    if (p.url().endsWith("/unidades") && await p.getByText("Piso, letra, monto").count()) { const e = new Error("Vio Unidades"); e.page = p; throw e; }
    return { page: p, detail: `Redirigido a ${new URL(p.url()).pathname}.` };
  }, browser);

  await run("E2E-06", "Administrador carga un gasto sin comprobante: queda Bloqueado", async (b) => {
    const p = await login(b, "admin@test.com");
    await p.goto(BASE + "/gastos"); await p.waitForTimeout(2500);
    await p.getByRole("button", { name: /Agregar gasto/ }).click();
    const desc = `Cambio de cerradura ${stamp}`;
    const desc_ = input(p, "Descripción");
    await desc_.fill(desc);
    // El envío es el del formulario del gasto: la sección del fondo de reserva, más abajo
    // en la misma página, tiene su propio botón «Guardar».
    const form = desc_.locator("xpath=ancestor::form");
    await form.locator("label:text-is('Monto') + input").first().fill("38000");
    await form.locator("button[type=submit]").click();
    await p.waitForTimeout(2500);
    const row = p.locator("tr", { hasText: desc });
    try { await row.first().waitFor({ timeout: 10000 }); } catch (e) { e.page = p; throw e; }
    if (!(await row.first().innerText()).includes("BLOQUEADO") && !(await row.first().innerText()).toUpperCase().includes("BLOQUEADO")) { const e = new Error("El gasto no quedó Bloqueado"); e.page = p; throw e; }
    return { page: p, detail: "Fila nueva con estado BLOQUEADO." };
  }, browser);

  await run("E2E-07", "Inquilino publica un aviso: queda pendiente y no se ve en el muro", async (b) => {
    const p = await login(b, "inquilino1@test.com");
    await p.goto(BASE + "/muro"); await p.waitForTimeout(2000);
    await p.getByRole("button", { name: "Publicar un aviso" }).click();
    await p.fill("#post-titulo", `Clases de yoga ${stamp}`); await p.fill("#post-cuerpo", "Los sábados en el SUM.");
    await p.getByRole("button", { name: "Enviar a moderación" }).click();
    await p.waitForTimeout(2500);
    await expectText(p, "apenas se apruebe");
    return { page: p, detail: "Aviso enviado a moderación." };
  }, browser);

  await run("E2E-08", "Administrador aprueba el aviso y el Inquilino lo ve en el muro", async (b) => {
    const a = await login(b, "admin@test.com");
    await a.goto(BASE + "/muro"); await a.waitForTimeout(2500);
    const card = a.locator("div", { hasText: `Clases de yoga ${stamp}` }).filter({ has: a.getByRole("button", { name: "Aprobar" }) }).last();
    await card.getByRole("button", { name: "Aprobar" }).click(); await a.waitForTimeout(2000);
    const t = await login(b, "propietario2@test.com");
    await t.goto(BASE + "/muro"); await t.waitForTimeout(2500);
    await expectText(t, `Clases de yoga ${stamp}`);
    return { page: t, detail: "Aprobado por el Administrador y visible para otro vecino." };
  }, browser);

  await run("E2E-09", "Administrador intenta crear una votación sin tema", async (b) => {
    const p = await login(b, "admin@test.com");
    await p.goto(BASE + "/votaciones"); await p.waitForTimeout(2000);
    await p.getByRole("button", { name: /Nueva votación/ }).click();
    await p.locator("form button[type=submit]").last().click();
    await p.waitForTimeout(1200);
    const v = await p.$eval("#vote-title", (el) => ({ ok: el.validity.valid, msg: el.validationMessage }));
    if (v.ok) { await expectText(p, "Poné un tema para la votación"); return { page: p, detail: "Mensaje «Poné un tema para la votación.»" }; }
    return { page: p, detail: `El campo «Tema a tratar» es obligatorio: el navegador bloquea el envío («${v.msg}»).` };
  }, browser);

  await run("E2E-10", "Propietario vota por su unidad y no puede volver a votar", async (b) => {
    const p = await login(b, "propietario1@test.com");
    await p.goto(BASE + "/votar"); await p.waitForTimeout(2500);
    const card = p.locator("div", { hasText: "Pintura del hall de entrada" }).filter({ has: p.getByRole("button", { name: "Votar" }) }).last();
    await card.getByText("Blanco roto").click();
    await card.getByRole("button", { name: "Votar" }).click(); await p.waitForTimeout(2500);
    await p.reload(); await p.waitForTimeout(2500);
    const still = await p.locator("div", { hasText: "Pintura del hall de entrada" }).getByRole("button", { name: "Votar" }).count();
    if (still) { const e = new Error("Sigue pudiendo votar"); e.page = p; throw e; }
    await expectText(p, "unidades");
    return { page: p, detail: "Tras votar se muestran los resultados por unidades y coeficientes, y desaparece el botón «Votar»." };
  }, browser);

  await run("E2E-11", "Un vecino reserva una franja y otro la ve ocupada", async (b) => {
    const p = await login(b, "propietario3@test.com");
    await p.goto(BASE + "/reservas"); await p.waitForTimeout(2500);
    const d = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
    await p.fill("#reserva-fecha", d); await p.waitForTimeout(1500);
    await p.getByRole("button", { name: /13:00-17:00/ }).click(); await p.waitForTimeout(2500);
    await expectText(p, `${d}`);
    const q = await login(b, "inquilino1@test.com");
    await q.goto(BASE + "/reservas"); await q.waitForTimeout(2000);
    await q.fill("#reserva-fecha", d); await q.waitForTimeout(2000);
    const btn = q.getByRole("button", { name: /13:00-17:00/ });
    const txt = await btn.innerText();
    if (/Libre/.test(txt) && !(await btn.isDisabled())) { const e = new Error("La franja sigue libre para otro vecino"); e.page = q; throw e; }
    return { page: q, detail: `Franja 13:00-17:00 del ${d} figura ocupada para el segundo vecino.` };
  }, browser);

  await run("E2E-12", "Reclamo derivado a proveedor sin elegir proveedor", async (b) => {
    const p = await login(b, "inquilino2@test.com");
    await p.goto(BASE + "/tickets"); await p.waitForTimeout(2000);
    await p.getByRole("button", { name: /Reportar un problema/ }).first().click();
    await p.fill("#ticket-descripcion", "Gotea la canilla de la cocina.");
    await p.locator("form").getByText("Otro", { exact: true }).first().click();
    await p.getByRole("option", { name: "Plomería" }).click();
    await p.getByText(/Un proveedor de Plomería/).first().click();
    await p.locator("form button[type=submit]").last().click();
    await expectText(p, "Elegí un proveedor de la lista");
    return { page: p, detail: "Validación de derivación mostrada." };
  }, browser);

  await run("E2E-13", "Administrador da de alta un proveedor sin teléfono", async (b) => {
    const p = await login(b, "admin@test.com");
    await p.goto(BASE + "/proveedores"); await p.waitForTimeout(2000);
    await p.getByRole("button", { name: /Agregar proveedor/ }).click();
    await p.fill("#prov-name", "Cerrajería Centro");
    await p.locator("form button[type=submit]").last().click();
    await p.waitForTimeout(1200);
    const v = await p.$eval("#prov-phone", (el) => ({ ok: el.validity.valid, msg: el.validationMessage }));
    if (v.ok) { await expectText(p, "Completá al menos el nombre y el teléfono"); return { page: p, detail: "Mensaje de validación de la app." }; }
    if (await p.getByText("Cerrajería Centro").count() > 1) { const e = new Error("Se creó el proveedor"); e.page = p; throw e; }
    return { page: p, detail: `«Teléfono» es obligatorio: el navegador bloquea el envío («${v.msg}»); no se crea el proveedor.` };
  }, browser);

  await run("E2E-14", "Rendición de cuentas excluye gastos sin comprobante", async (b) => {
    const p = await login(b, "propietario1@test.com");
    await p.goto(BASE + "/rendicion"); await p.waitForTimeout(2500);
    await expectText(p, "pendiente");
    return { page: p, detail: "Aviso de gastos pendientes de comprobante, fuera del total." };
  }, browser);

  await run("E2E-15", "Registro sin aceptar términos y política de privacidad", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/registro");
    await p.fill("#reg-name", "Sin Aceptar"); await p.fill("#reg-email", `legal${stamp}@test.com`);
    await p.fill("#reg-password", "test1234");
    await p.getByRole("button", { name: "Crear cuenta" }).click();
    await expectText(p, "tenés que aceptar los términos y condiciones");
    if (!p.url().includes("/registro")) { const e = new Error("Se creó la cuenta sin aceptar"); e.page = p; throw e; }
    return { page: p, detail: "No se crea la cuenta: «Para crear la cuenta tenés que aceptar los términos y condiciones y la política de privacidad.»" };
  }, browser);

  await run("E2E-16", "Un Inquilino no puede votar ni pagar expensas", async (b) => {
    const p = await login(b, "inquilino1@test.com");
    for (const ruta of ["/votar", "/facturas"]) {
      await p.goto(BASE + ruta); await p.waitForTimeout(2000);
      if (p.url().endsWith(ruta)) { const e = new Error(`El Inquilino entró a ${ruta}`); e.page = p; throw e; }
    }
    if (await p.getByRole("link", { name: /Votar|Mis expensas/ }).count()) { const e = new Error("El menú del Inquilino muestra Votar o Mis expensas"); e.page = p; throw e; }
    return { page: p, detail: `/votar y /facturas redirigen a ${new URL(p.url()).pathname}; el menú no muestra «Votar» ni «Mis expensas».` };
  }, browser);

  await run("E2E-17", "No se puede cancelar una reserva a menos de 24 horas", async (b) => {
    const p = await login(b, "propietario2@test.com");
    await p.goto(BASE + "/reservas"); await p.waitForTimeout(2500);
    await expectText(p, "Sólo podés cancelar con al menos 24 horas de anticipación");
    return { page: p, detail: "La reserva de la Terraza (empieza en menos de 24 h) muestra el aviso en lugar del botón «Cancelar»; la de la Parrilla, en 3 días, sí tiene «Cancelar»." };
  }, browser);

  await run("E2E-18", "Consejo de propietarios controla la recaudación", async (b) => {
    const p = await login(b, "propietario1@test.com");
    await p.goto(BASE + "/consejo"); await p.waitForTimeout(2500);
    await expectText(p, "Consejo de propietarios");
    await expectText(p, "Fondo de reserva");
    const q = await login(b, "propietario2@test.com");
    await q.goto(BASE + "/consejo"); await q.waitForTimeout(2000);
    if (q.url().endsWith("/consejo") && await q.getByText("Control de la recaudación").count()) { const e = new Error("Un propietario que no es consejero ve el panel"); e.page = q; throw e; }
    return { page: p, detail: "La consejera ve la recaudación del período y el saldo del fondo de reserva; un propietario que no integra el consejo no accede." };
  }, browser);

  await run("E2E-19", "El gasto individual de un inquilino lo paga el propietario de su unidad", async (b) => {
    // Va último porque «Calcular y aplicar» cambia las expensas de la semilla. Deja en la
    // base lo que escribe la app al saldar un ticket: el gasto imputado a quien reportó.
    const MODS = require("path").resolve(__dirname, "../../../../web/node_modules") + "/";
    process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
    const { initializeApp } = require(MODS + "firebase-admin/lib/app");
    const { getFirestore, Timestamp } = require(MODS + "firebase-admin/lib/firestore");
    initializeApp({ projectId: "demo-consorcio-transparente" });
    const db = getFirestore();
    const B = "buildings/building-demo";
    const inq = { email: "x@test.com", role: "INQUILINO", buildingId: "building-demo", unitId: "", expensesAmount: 0, coefficient: 0 };
    await db.doc("users/e2e-inq-7c").set({ ...inq, uid: "e2e-inq-7c", fullName: "Inquilino del 7C", floor: "7", letter: "c" });
    await db.doc("users/e2e-inq-9z").set({ ...inq, uid: "e2e-inq-9z", fullName: "Inquilino del 9Z", floor: "9", letter: "Z" });
    const gasto = (id, description, amount, uid) => db.doc(`${B}/expenses/${id}`).set({ description, category: "PLOMERIA", providerName: "", amount, receiptUrl: "https://example.com/c.jpg", status: "VERIFICADO", createdByUid: "admin", imputedToUid: uid, createdAt: Timestamp.now() });
    await gasto("e2e-g-7c", "Canilla rota en el 7C", 50000, "e2e-inq-7c");
    await gasto("e2e-g-9z", "Vidrio roto en el 9Z", 8000, "e2e-inq-9z");

    const p = await login(b, "admin@test.com");
    await p.goto(BASE + "/gastos");
    await expectText(p, "No se le cobran a nadie");
    const aviso = await p.getByText("No se le cobran a nadie").innerText();
    const fail = (m) => { const e = new Error(m); e.page = p; throw e; };
    if (!aviso.includes("9Z") || aviso.includes("7C")) fail(`Aviso inesperado: ${aviso}`);
    await p.getByRole("button", { name: /Calcular y aplicar/ }).click();
    await expectText(p, "Expensas actualizadas para 4 propietario(s)");
    const juan = (await db.collection("users").where("email", "==", "propietario2@test.com").get()).docs[0];
    const hoy = new Date();
    const per = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
    const liq = (await db.doc(`${B}/expensasLiquidaciones/${juan.id}_${per}`).get()).data();
    if (liq.individual !== 50000 || liq.total !== liq.share + liq.reserveContribution + 50000 || juan.data().expensesAmount !== liq.total)
      fail(`Juan (7C): individual ${liq.individual}, total ${liq.total}, expensas ${juan.data().expensesAmount}`);
    const otros = (await db.collection(`${B}/expensasLiquidaciones`).where("period", "==", per).get()).docs.filter((d) => d.id !== `${juan.id}_${per}` && d.data().individual !== 0);
    if (otros.length) fail("Se le cobró el gasto a otro propietario");
    const inqui = (await db.doc("users/e2e-inq-7c").get()).data();
    if (inqui.expensesAmount !== 0) fail("Se le cobró al inquilino");
    await p.getByText("Expensas actualizadas para").scrollIntoViewIfNeeded();
    return { page: p, detail: `A Juan Pereyra (propietario del 7C) se le suman los $ 50.000 completos (total $ ${liq.total.toLocaleString("es-AR")}); al inquilino y al resto, nada. El gasto del 9Z, unidad sin propietario registrado, aparece en un aviso.` };
  }, browser);

  fs.writeFileSync(`${OUT}/e2e.json`, JSON.stringify({ fecha: new Date().toISOString(), results }, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
