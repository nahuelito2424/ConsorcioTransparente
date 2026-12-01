"""Numera las páginas de los PDF generados por build.cjs (PyMuPDF).

Uso: python numerar.py [filtro]
La portada no lleva número; el resto lleva "Página N de M" arriba a la derecha y el
nombre del documento abajo a la izquierda, igual criterio que los entregables de ejemplo.
"""
import glob
import os
import sys

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GRAY = (0.42, 0.45, 0.5)
NAVY = (0.10, 0.23, 0.42)

for f in sorted(glob.glob(os.path.join(ROOT, "[0-9][0-9]-*.pdf"))):
    if len(sys.argv) > 1 and sys.argv[1] not in f:
        continue
    doc = pymupdf.open(f)
    n = doc.page_count
    name = os.path.basename(f)[3:-4].replace("-", " ")
    for i, page in enumerate(doc):
        if i == 0:
            continue
        w, h = page.rect.width, page.rect.height
        page.insert_text((w - 45 - pymupdf.get_text_length(f"Página {i + 1} de {n}", fontsize=8), 30),
                         f"Página {i + 1} de {n}", fontsize=8, color=GRAY)
        page.draw_line((45, h - 30), (w - 45, h - 30), color=(0.9, 0.91, 0.92), width=0.6)
        page.insert_text((45, h - 20), "Consorcio Transparente", fontsize=7.5, color=NAVY)
        page.insert_text((45 + pymupdf.get_text_length("Consorcio Transparente ", fontsize=7.5), h - 20),
                         f"· {name}", fontsize=7.5, color=GRAY)
    tmp = f + ".tmp"
    doc.save(tmp, garbage=3, deflate=True)
    doc.close()
    os.replace(tmp, f)
    print("numerado", os.path.basename(f), n, "páginas")
