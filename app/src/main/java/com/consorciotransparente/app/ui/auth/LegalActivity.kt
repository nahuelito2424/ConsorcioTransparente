package com.consorciotransparente.app.ui.auth

import android.content.Context
import android.content.Intent
import android.graphics.Typeface
import android.os.Bundle
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.RelativeSizeSpan
import android.text.style.StyleSpan
import android.widget.ScrollView
import android.widget.TextView
import com.consorciotransparente.app.R
import com.consorciotransparente.app.ui.BaseActivity

/**
 * Términos y condiciones / Política de privacidad (Ley 25.326, art. 6: informar al
 * titular antes de recolectar sus datos). El texto es el mismo .md que muestra la web
 * (web/src/legal/, empaquetado como asset en app/build.gradle.kts): una sola fuente.
 * Render mínimo a mano (títulos y viñetas), sin librería de markdown nueva.
 */
class LegalActivity : BaseActivity() {

    companion object {
        private const val EXTRA_DOC = "doc"
        const val TERMS = "terminos.md"
        const val PRIVACY = "privacidad.md"

        fun intent(context: Context, doc: String) =
            Intent(context, LegalActivity::class.java).putExtra(EXTRA_DOC, doc)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val doc = intent.getStringExtra(EXTRA_DOC) ?: TERMS
        val source = assets.open(doc).bufferedReader(Charsets.UTF_8).use { it.readText() }.replace("\r", "")

        val text = TextView(this).apply {
            setPadding(48, 48, 48, 48)
            textSize = 14f
            setLineSpacing(0f, 1.2f)
            setTextColor(getColor(R.color.text_primary))
            this.text = render(source)
        }
        // fitsSystemWindows: que el título no quede debajo de la barra de estado.
        setContentView(ScrollView(this).apply {
            fitsSystemWindows = true
            addView(text)
        })
    }

    private fun render(source: String): CharSequence {
        val out = SpannableStringBuilder()
        for (block in source.trim().split(Regex("\\n\\s*\\n"))) {
            val start = out.length
            when {
                block.startsWith("# ") -> {
                    out.append(block.removePrefix("# ")).append("\n\n")
                    out.setSpan(RelativeSizeSpan(1.5f), start, out.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                    out.setSpan(StyleSpan(Typeface.BOLD), start, out.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                }
                block.startsWith("## ") -> {
                    out.append(block.removePrefix("## ")).append("\n\n")
                    out.setSpan(StyleSpan(Typeface.BOLD), start, out.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                }
                block.startsWith("- ") -> block.lines().forEach { line ->
                    out.append("•  ").append(line.removePrefix("- ").replace("**", "")).append("\n")
                }.also { out.append("\n") }
                else -> out.append(block.replace("**", "")).append("\n\n")
            }
        }
        return out
    }
}
