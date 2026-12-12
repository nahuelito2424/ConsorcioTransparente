# Entregables de la tesis — Consorcio Transparente

Dieciocho documentos en PDF (versión 1.1, 12/12/2026), generados a partir del código de la rama `feature/correcciones-profe`, con las correcciones del docente (Gabriel Ernesto Cavasso) aplicadas.

| # | Documento | Archivo |
|---|---|---|
| 1 | Manual de usuario | `01-Manual-de-usuario.pdf` |
| 2 | Casos de uso | `02-Casos-de-uso.pdf` |
| 3 | Casos de prueba | `03-Casos-de-prueba.pdf` |
| 4 | Requisitos funcionales — Web | `04-Requisitos-funcionales-Web.pdf` |
| 5 | Requisitos funcionales — Mobile (APK) | `05-Requisitos-Mobile-APK.pdf` |
| 6 | DER — Modelo de datos | `06-DER.pdf` |
| 7 | Diagrama de clases | `07-Diagrama-de-clases.pdf` |
| 8 | Diseño de la arquitectura | `08-Diseno-de-la-arquitectura.pdf` |
| 9 | Diagrama de componentes | `09-Diagrama-de-componentes.pdf` |
| 10 | Diagrama de Gantt | `10-Gantt.pdf` |
| 11 | Análisis FODA | `11-FODA.pdf` |
| 12 | Mapa de empatía | `12-Mapa-de-empatia.pdf` |
| 13 | Propuesta de Proyecto (formato PL04) | `13-Propuesta-de-Proyecto.pdf` |
| 14 | Benchmarking y competencia | `14-Benchmarking.pdf` |
| 15 | SCAMPER y exploración de ideas | `15-SCAMPER.pdf` |
| 16 | Análisis de viabilidad | `16-Analisis-de-viabilidad.pdf` |
| 17 | Buyer persona | `17-Buyer-persona.pdf` |
| 18 | Marco legal — términos, privacidad y base de datos | `18-Marco-legal.pdf` |

La Propuesta de Proyecto también está en el formato PL04 de la cátedra (Word editable y su PDF):
`PL04-Propuesta-de-Proyecto-Consorcio-Transparente.docx` / `.pdf`. Se genera desde el mismo texto que el
PDF 13 con `fuentes/pl04.cjs` (paquete npm `docx`) y `fuentes/pl04-word.ps1` (Word actualiza el índice y exporta el PDF).

## Fuentes

`fuentes/` contiene el texto de cada documento en Markdown (`NN-*.md`), las capturas
(`fuentes/capturas/`), la hoja de estilo y los scripts:

- `casos_de_uso.py` y `casos_de_prueba.py` generan `02-*.md` y `03-*.md` (el segundo lee
  los resultados reales de `fuentes/pruebas/vitest.json` y `e2e.json`).
- `build.cjs` convierte cada `.md` en PDF con Chromium (Playwright de `web/node_modules`),
  dibujando los diagramas con Mermaid; `numerar.py` agrega «Página N de M».
- `pruebas/` tiene la semilla de datos de demostración, el script de pruebas de punta a
  punta de la web y el de capturas.

## Regenerar

```bash
# 1. Mermaid y marked en una carpeta aparte (VENDOR)
npm pack mermaid@11.4.1 && tar xzf mermaid-11.4.1.tgz          # -> $VENDOR/package
mkdir m && cd m && npm pack marked@12.0.2 && tar xzf marked-12.0.2.tgz   # -> $VENDOR/m/package
# 2. Documentos generados por script
python docs/entregables/fuentes/casos_de_uso.py
python docs/entregables/fuentes/casos_de_prueba.py
# 3. PDF (todos, o filtrando por número: build.cjs 06)
VENDOR=/ruta/a/vendor node docs/entregables/fuentes/build.cjs
python docs/entregables/fuentes/numerar.py
```
