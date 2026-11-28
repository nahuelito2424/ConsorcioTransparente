package com.consorciotransparente.app.ui.common

import android.app.Dialog
import android.content.Context
import android.graphics.Color
import android.view.Gravity
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ImageButton
import com.bumptech.glide.Glide
import com.consorciotransparente.app.R

/**
 * Visor a pantalla completa con zoom para comprobantes y fotos — mismo lugar en toda
 * la app (CobrosActivity, RendicionCuentasActivity, HistorialPagosActivity,
 * TicketDetailActivity, PostAdapter/ModerationAdapter). Reemplaza el AlertDialog con
 * una ImageView fija (sin zoom) que antes estaba duplicado igual en las primeras tres
 * pantallas.
 */
fun Context.showImageLightbox(url: String) {
    val density = resources.displayMetrics.density
    fun dp(value: Int) = (value * density).toInt()

    val dialog = Dialog(this, android.R.style.Theme_Black_NoTitleBar_Fullscreen)

    val zoomView = ZoomableImageView(this)
    Glide.with(this).load(url).into(zoomView)

    val closeButton = ImageButton(this).apply {
        setImageResource(R.drawable.ic_close)
        background = null
        setPadding(dp(10), dp(10), dp(10), dp(10))
        setOnClickListener { dialog.dismiss() }
    }

    val root = FrameLayout(this).apply {
        setBackgroundColor(Color.BLACK)
        addView(zoomView, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        addView(
            closeButton,
            FrameLayout.LayoutParams(dp(48), dp(48)).apply {
                gravity = Gravity.TOP or Gravity.END
                topMargin = dp(24)
                marginEnd = dp(12)
            }
        )
    }

    dialog.setContentView(root)
    dialog.window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    dialog.show()
}
