# Abre el .docx generado por pl04.cjs con Word, actualiza el índice y los campos,
# lo guarda y exporta el PDF al lado. Requiere Microsoft Word instalado.
# Uso: powershell -File docs/entregables/fuentes/pl04-word.ps1
$ErrorActionPreference = "Stop"
$dir = Resolve-Path (Join-Path $PSScriptRoot "..")
$docx = Join-Path $dir "PL04-Propuesta-de-Proyecto-Consorcio-Transparente.docx"
$pdf = [IO.Path]::ChangeExtension($docx, ".pdf")
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
    $doc = $word.Documents.Open($docx)
    $doc.Repaginate()
    foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
    $doc.Fields.Update() | Out-Null
    foreach ($toc in $doc.TablesOfContents) { $toc.UpdatePageNumbers() }
    $doc.Save()
    $doc.ExportAsFixedFormat($pdf, 17)   # 17 = wdExportFormatPDF
    $doc.Close()
    "ok: $pdf"
} finally {
    $word.Quit()
}
