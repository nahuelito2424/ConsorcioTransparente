// Une los tramos grabados por video-app.py en un solo video horizontal con el cartel de cada
// paso a la izquierda y el celular a la derecha. Reproduce cada tramo en una página y la graba
// con Playwright (mismo formato .webm que el video de la web).
// Uso: node docs/entregables/fuentes/pruebas/video-app-montaje.cjs <carpeta-de-tramos> [velocidad]
const path = require("path");
const fs = require("fs");
const { chromium } = require(path.resolve(__dirname, "../../../../web/node_modules/playwright"));
const DIR = path.resolve(process.argv[2] || path.join(__dirname, "out-video-app"));
const RATE = Number(process.argv[3] || 1.5);
const W = 1366, H = 768;
const tramos = JSON.parse(fs.readFileSync(path.join(DIR, "tramos.json"), "utf8"));

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;height:100%;background:#0f2a4a;font-family:system-ui,"Segoe UI",Arial;color:#fff;overflow:hidden}
  #left{position:absolute;left:80px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center}
  #brand{position:absolute;top:44px;left:80px;font-size:18px;color:#9fb6d6;letter-spacing:.04em}
  #step{font-size:16px;color:#9fb6d6;margin-bottom:14px}
  #title{font-size:40px;font-weight:700;line-height:1.15;margin:0 0 16px}
  #sub{font-size:22px;line-height:1.4;color:#d5e1f2;margin:0}
  #role{display:inline-block;margin-bottom:18px;padding:6px 14px;border-radius:999px;font-size:15px;font-weight:600;background:#cfe0ff;color:#0f2a4a}
  #phone{position:absolute;right:120px;top:24px;height:720px;width:330px;border-radius:34px;background:#000;padding:0;
    box-shadow:0 20px 60px rgba(0,0,0,.45);overflow:hidden;border:8px solid #1b1b1f}
  video{width:100%;height:100%;object-fit:cover;display:block}
  #card{position:absolute;inset:0;background:#0f2a4a;display:flex;flex-direction:column;align-items:center;justify-content:center;
    text-align:center;transition:opacity .6s;z-index:5}
  #card h1{font-size:46px;margin:0 0 12px} #card p{font-size:22px;color:#c9d8ee;margin:0}
  .fade{transition:opacity .4s}
</style></head><body>
<div id="brand">CONSORCIO TRANSPARENTE · APP ANDROID</div>
<div id="left" class="fade"><div><span id="role"></span></div><div id="step"></div><h2 id="title"></h2><p id="sub"></p></div>
<div id="phone"><video id="v" muted playsinline></video></div>
<div id="card"><h1 id="ct"></h1><p id="cs"></p></div>
</body></html>`;

(async () => {
  const pageFile = path.join(DIR, "montaje.html");
  fs.writeFileSync(pageFile, html);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: DIR, size: { width: W, height: H } } });
  const page = await ctx.newPage();
  await page.goto("file:///" + pageFile.replace(/\\/g, "/"));

  const card = async (t, s, ms) => {
    await page.evaluate(([t, s]) => { ct.textContent = t; cs.textContent = s; card.style.opacity = 1; }, [t, s]);
    await page.waitForTimeout(ms);
  };
  const hideCard = () => page.evaluate(() => { card.style.opacity = 0; });

  await card("Consorcio Transparente", "Demo de la app Android · conectada a Firebase", 3500);
  let rol = "Administradora";
  for (let i = 0; i < tramos.length; i++) {
    const t = tramos[i];
    if (/como Propietaria/.test(t.titulo)) {
      rol = "Propietaria";
      await card("Rol Propietario", "Inés Robledo, unidad 4B, integra el consejo", 2600);
    } else if (/como Inquilina/.test(t.titulo)) {
      rol = "Inquilina";
      await card("Rol Inquilino", "Lucía Fariña, unidad 2A", 2600);
    }
    const src = "file:///" + path.join(DIR, t.file).replace(/\\/g, "/");
    await page.evaluate(async ([src, t, i, n, rol, rate]) => {
      left.style.opacity = 0;
      role.textContent = rol; step.textContent = `Paso ${i + 1} de ${n}`; title.textContent = t.titulo; sub.textContent = t.bajada;
      v.src = src; v.playbackRate = rate;
      await new Promise((r) => { v.onloadeddata = r; });
      v.currentTime = 0.6; v.playbackRate = rate;
      left.style.opacity = 1;
    }, [src, t, i, tramos.length, rol, RATE]);
    await hideCard();
    await page.waitForTimeout(900); // leer el cartel antes de que arranque el tramo
    await page.evaluate(() => v.play());
    await page.waitForFunction(() => v.ended || v.currentTime >= v.duration - 0.8, null, { timeout: 300000, polling: 100 });
    await page.evaluate(() => v.pause());
    await page.waitForTimeout(400);
  }
  await card("Consorcio Transparente", "Si un gasto no tiene comprobante, no se cobra.", 4000);

  const video = page.video();
  await ctx.close();
  const dst = path.join(DIR, "Demo-app-Consorcio-Transparente.webm");
  fs.renameSync(await video.path(), dst);
  await browser.close();
  console.log("video", dst);
})().catch((e) => { console.error(e); process.exit(1); });
