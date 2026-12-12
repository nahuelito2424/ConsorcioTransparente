// Graba el video demo de la web contra el emulador local con la semilla de demostración.
// Requisitos: emulador de Firebase + semilla-demo.cjs + web en http://localhost:5199 apuntando al emulador.
// Uso: node docs/entregables/fuentes/pruebas/video-web.cjs <carpeta-de-salida>
const path = require("path");
const fs = require("fs");
const { chromium } = require(path.resolve(__dirname, "../../../../web/node_modules/playwright"));
const BASE = "http://localhost:5199";
const OUT = process.argv[2] || path.join(__dirname, "out");
const W = 1366, H = 768;
const SLOW = 1.6; // estira todas las pausas para que el video dure 3-5 minutos
const wait = (page, ms) => page.waitForTimeout(ms * SLOW);

// Cartel inferior, tarjeta de título y puntero visible (Playwright no graba el cursor del sistema).
const OVERLAY = () => {
  if (window.__ctOverlay) return;
  window.__ctOverlay = true;
  const css = document.createElement("style");
  css.textContent = `
    #ct-cap{position:fixed;right:24px;bottom:24px;pointer-events:none;z-index:2147483646;max-width:760px;background:#0f2a4a;color:#fff;
      font:600 19px/1.35 system-ui,Segoe UI,Arial;padding:12px 18px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.25);
      transition:opacity .35s;opacity:0}
    #ct-cap small{display:block;font-weight:400;font-size:14px;color:#c9d8ee;margin-top:2px}
    #ct-card{position:fixed;inset:0;z-index:2147483647;background:#0f2a4a;color:#fff;display:flex;flex-direction:column;
      align-items:center;justify-content:center;font-family:system-ui,Segoe UI,Arial;transition:opacity .5s;text-align:center}
    #ct-card h1{font-size:44px;margin:0 0 10px} #ct-card p{font-size:22px;margin:0;color:#c9d8ee}
    #ct-mouse{position:fixed;z-index:2147483647;width:22px;height:22px;border-radius:50%;background:rgba(255,196,0,.55);
      border:2px solid #b8860b;pointer-events:none;transform:translate(-50%,-50%);left:-50px;top:-50px;transition:width .1s,height .1s}`;
  document.head.appendChild(css);
  const m = document.createElement("div"); m.id = "ct-mouse"; document.body.appendChild(m);
  document.addEventListener("mousemove", (e) => { m.style.left = e.clientX + "px"; m.style.top = e.clientY + "px"; }, true);
  document.addEventListener("mousedown", () => { m.style.width = m.style.height = "14px"; }, true);
  document.addEventListener("mouseup", () => { m.style.width = m.style.height = "22px"; }, true);
};

async function prep(page) { await page.evaluate(OVERLAY); }
async function caption(page, title, sub = "") {
  await prep(page);
  await page.evaluate(([t, s]) => {
    let c = document.getElementById("ct-cap");
    if (!c) { c = document.createElement("div"); c.id = "ct-cap"; document.body.appendChild(c); }
    c.innerHTML = t + (s ? `<small>${s}</small>` : ""); c.style.opacity = 1;
  }, [title, sub]);
}
async function card(page, title, sub, ms = 3500) {
  await prep(page);
  await page.evaluate(([t, s]) => {
    const d = document.createElement("div"); d.id = "ct-card"; d.innerHTML = `<h1>${t}</h1><p>${s}</p>`; document.body.appendChild(d);
  }, [title, sub]);
  await wait(page, ms);
  await page.evaluate(() => { const d = document.getElementById("ct-card"); d.style.opacity = 0; setTimeout(() => d.remove(), 600); });
  await wait(page, 600);
}
let mx = W / 2, my = H / 2;
async function moveTo(page, loc) {
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y, { steps: 28 }); mx = x; my = y;
  await wait(page, 350);
}
async function click(page, loc, after = 1400) { await moveTo(page, loc); await page.mouse.down(); await page.mouse.up(); await wait(page, after); }
async function hideCaption(page) { await page.evaluate(() => { const c = document.getElementById("ct-cap"); if (c) c.style.opacity = 0; }).catch(() => {}); }
async function go(page, linkName, title, sub, pause = 2600) {
  await prep(page); await hideCaption(page);
  await click(page, page.getByRole("link", { name: linkName }).last(), 900);
  await prep(page);
  await caption(page, title, sub);
  await wait(page, pause);
}
async function scroll(page, dy = 500, times = 2, pause = 1300) {
  for (let i = 0; i < times; i++) { await page.mouse.wheel(0, dy); await wait(page, pause); }
}
async function top(page) { await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" })); await wait(page, 800); }
async function typeSlow(page, sel, text) { await moveTo(page, page.locator(sel)); await page.click(sel); await page.type(sel, text, { delay: 55 }); }

async function login(page, email, quien) {
  await hideCaption(page);
  await page.goto(BASE + "/login", { waitUntil: "load" }); await wait(page, 800);
  await caption(page, `Ingreso como ${quien}`, email);
  await typeSlow(page, "#login-email", email);
  await typeSlow(page, "#login-password", "test1234");
  await click(page, page.locator("button[type=submit]"), 2800);
}
async function logout(page) {
  await hideCaption(page);
  const b = page.getByRole("button", { name: /cerrar sesi[oó]n|salir/i }).first();
  if (await b.count()) await click(page, b, 2000);
  else { await page.evaluate(async () => { const dbs = await indexedDB.databases(); for (const d of dbs) indexedDB.deleteDatabase(d.name); }); }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let browser;
  try { browser = await chromium.launch(); } catch { browser = await chromium.launch({ channel: "msedge" }); }
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: "es-AR", recordVideo: { dir: OUT, size: { width: W, height: H } } });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.accept());

  // --- Presentación y landing pública ---
  await page.goto(BASE + "/", { waitUntil: "load" }); await wait(page, 1200);
  await card(page, "Consorcio Transparente", "Demo de la aplicación web · Administrador, Propietario e Inquilino");
  await caption(page, "Landing pública", "Lo primero que ve un visitante: qué hace el sistema y cómo ingresar");
  await wait(page, 2000); await scroll(page, 450, 3, 1500); await top(page);

  // --- Registro y marco legal ---
  await hideCaption(page);
  await page.goto(BASE + "/registro", { waitUntil: "load" }); await wait(page, 900);
  await caption(page, "Registro con términos y privacidad", "No se crea ninguna cuenta sin aceptar los dos documentos; toda cuenta nace como Inquilino");
  await wait(page, 3000);
  await hideCaption(page);
  await page.goto(BASE + "/privacidad", { waitUntil: "load" }); await wait(page, 900);
  await caption(page, "Política de privacidad (Ley 25.326)", "Qué datos se guardan, para qué y cómo ejercer los derechos de acceso y supresión");
  await wait(page, 1800); await scroll(page, 500, 2);

  // --- Administrador ---
  await card(page, "Rol Administrador", "Marta Gómez gestiona el edificio", 2600);
  await login(page, "admin@test.com", "Administradora");
  await caption(page, "Inicio del Administrador", "Indicadores del mes y estado de pago de cada unidad");
  await wait(page, 3000); await scroll(page, 400, 2);
  await go(page, "Unidades", "Unidades y roles", "Rol, consejo, piso, letra, coeficiente y expensas de cada unidad. El consorcio no cobra alquiler");
  await scroll(page, 450, 2);
  await go(page, "Gastos", "Gastos del mes (HU-01)", "Todo gasto sin comprobante queda «Bloqueado» y no entra en la liquidación");
  await scroll(page, 400, 2);
  const calc = page.getByRole("button", { name: /Calcular y aplicar/ });
  if (await calc.count()) {
    await caption(page, "Cálculo automático de expensas", "Gastos verificados × coeficiente de cada unidad, más lo imputado a cada una");
    await click(page, calc.first(), 2500);
  }
  const fondo = page.getByRole("heading", { name: /Fondo de reserva/i }).first();
  await caption(page, "Fondo de reserva (art. 2050 CCyC)", "Un porcentaje de cada expensa va al fondo; todo retiro exige comprobante");
  await moveTo(page, fondo); await wait(page, 3200);
  await go(page, "Votaciones", "Votaciones (HU-02)", "Un voto por unidad y doble mayoría: unidades y coeficientes (art. 2060 CCyC)");
  await scroll(page, 400, 1);
  await go(page, "Muro", "Moderación del muro (HU-05)", "Los avisos de los vecinos se publican sólo si el Administrador los aprueba");
  const aprobar = page.getByRole("button", { name: "Aprobar" });
  if (await aprobar.count()) { await caption(page, "Aprobar un aviso", "Pasa de «Pendiente» a publicado en el muro de todos"); await click(page, aprobar.first(), 2200); }
  await go(page, "Proveedores", "Directorio de proveedores (HU-08)", "El Administrador da de alta, edita y borra proveedores");
  await go(page, "Reclamos", "Reclamos (HU-10)", "Bandeja con cada reclamo, su estado y a quién se derivó");
  await go(page, "Rendición de cuentas", "Rendición de cuentas", "Gastos verificados por categoría, con su comprobante, descargable en PDF");
  await scroll(page, 450, 2);
  await logout(page);

  // --- Propietario ---
  await card(page, "Rol Propietario", "Inés Robledo, unidad 4B, integra el consejo", 2600);
  await login(page, "propietario1@test.com", "Propietaria");
  await go(page, "Mis expensas", "Mis expensas (HU-03 / HU-04)", "Expensas según el coeficiente más el fondo de reserva; pago con Mercado Pago o transferencia");
  await scroll(page, 450, 2);
  await go(page, "Votar", "Votar desde la web (HU-02)", "Vota la unidad a través de su propietario, con su coeficiente; una sola vez");
  const opcion = page.locator("main label", { has: page.locator("input[type=radio]") }).first();
  if (await opcion.count()) {
    await click(page, opcion, 700);
    const votar = page.getByRole("button", { name: "Votar" }).first();
    if (await votar.count()) { await caption(page, "Emitir el voto", "El resultado se actualiza al instante"); await click(page, votar, 2600); }
  }
  await go(page, /Consejo/, "Consejo de propietarios", "Recaudación del período y saldo del fondo de reserva, sólo para quienes lo integran");
  await scroll(page, 400, 1);
  await logout(page);

  // --- Inquilino ---
  await card(page, "Rol Inquilino", "Lucía Fariña, unidad 2A", 2600);
  await login(page, "inquilino1@test.com", "Inquilina");
  await caption(page, "Menú del Inquilino", "Usa el muro, los reclamos y las reservas; no paga expensas al consorcio ni vota");
  await wait(page, 3200);
  await go(page, "Muro", "Muro de la comunidad (HU-05)", "Avisos aprobados por el Administrador");
  await caption(page, "Proponer un aviso", "Queda pendiente hasta que el Administrador lo apruebe");
  await click(page, page.getByRole("button", { name: "Publicar un aviso" }).first(), 900);
  await typeSlow(page, "#post-titulo", "Bicicleta en la cochera");
  await typeSlow(page, "#post-cuerpo", "Se busca al dueño de una bicicleta azul que quedó en la cochera. ¡Gracias!");
  await click(page, page.getByRole("button", { name: "Enviar a moderación" }), 2600);
  await go(page, "Reclamar un problema", "Reclamar un problema (HU-10)", "Cada reclamo con su estado: Reportado → En presupuesto → A cobrar → Resuelto");
  await scroll(page, 400, 1);
  await go(page, "Reservar espacios", "Reservar espacios comunes (HU-06)", "Franjas por espacio y día; no se puede reservar dos veces la misma");
  const libre = page.getByRole("button", { name: /Libre/ }).nth(1);
  if (await libre.count()) {
    await click(page, libre, 1500);
    const conf = page.getByRole("button", { name: /Confirmar|Reservar/ }).last();
    if (await conf.count()) await click(page, conf, 2000);
  }
  await go(page, "Proveedores", "Directorio de proveedores (HU-08)", "Rubro, teléfono y reseñas con estrellas de los vecinos");
  await go(page, "Cumpleaños", "Cumpleaños de los vecinos", "Sólo día y mes, nunca el año; aviso push el día del cumpleaños");
  await go(page, "Protocolos de emergencia", "Protocolos de emergencia (HU-07)", "Qué hacer ante incendio, sismo, corte de luz o inundación");
  await scroll(page, 400, 1);
  await go(page, "Rendición de cuentas", "Rendición de cuentas, también para el vecino", "Cada gasto con su factura a la vista de todos");
  await scroll(page, 450, 1);
  await card(page, "Consorcio Transparente", "Si un gasto no tiene comprobante, no se cobra.", 4000);

  const video = page.video();
  await ctx.close();
  const src = await video.path();
  const dst = path.join(OUT, "Demo-web-Consorcio-Transparente.webm");
  fs.renameSync(src, dst);
  await browser.close();
  console.log("video", dst);
})().catch((e) => { console.error(e); process.exit(1); });
