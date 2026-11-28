package com.consorciotransparente.app.ui.common

import android.content.Context
import android.graphics.Matrix
import android.graphics.drawable.Drawable
import android.util.AttributeSet
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import androidx.appcompat.widget.AppCompatImageView

/**
 * ImageView con pinch-zoom, doble tap y paneo a mano con Matrix — no se agrega
 * PhotoView (la librería más común para esto) porque su distribución quedó confusa
 * entre JitPack y Maven Central, con versiones que no coinciden entre sí; mismo
 * criterio que el lightbox de la web (CSS transform a mano, sin librería nueva). El
 * "1x" de referencia es la imagen ya ajustada al view (ver centerImage), no su tamaño
 * real en píxeles.
 */
class ZoomableImageView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
) : AppCompatImageView(context, attrs) {

    private val minScale = 1f
    private val maxScale = 4f
    private var scale = 1f
    private val imgMatrix = Matrix()
    private val matrixValues = FloatArray(9)

    private var lastX = 0f
    private var lastY = 0f

    init {
        scaleType = ScaleType.MATRIX
    }

    private val scaleDetector = ScaleGestureDetector(
        context,
        object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScale(detector: ScaleGestureDetector): Boolean {
                val newScale = (scale * detector.scaleFactor).coerceIn(minScale, maxScale)
                val factor = newScale / scale
                scale = newScale
                imgMatrix.postScale(factor, factor, detector.focusX, detector.focusY)
                applyMatrix()
                return true
            }
        }
    )

    private val gestureDetector = GestureDetector(
        context,
        object : GestureDetector.SimpleOnGestureListener() {
            override fun onDoubleTap(e: MotionEvent): Boolean {
                if (scale > minScale) {
                    centerImage()
                } else {
                    scale = 2.5f
                    imgMatrix.postScale(2.5f, 2.5f, e.x, e.y)
                    applyMatrix()
                }
                return true
            }
        }
    )

    override fun onTouchEvent(event: MotionEvent): Boolean {
        scaleDetector.onTouchEvent(event)
        gestureDetector.onTouchEvent(event)

        if (event.actionMasked == MotionEvent.ACTION_DOWN) {
            lastX = event.x
            lastY = event.y
        } else if (event.actionMasked == MotionEvent.ACTION_MOVE && scale > minScale && event.pointerCount == 1) {
            imgMatrix.postTranslate(event.x - lastX, event.y - lastY)
            applyMatrix()
            lastX = event.x
            lastY = event.y
        }
        return true
    }

    override fun setImageDrawable(drawable: Drawable?) {
        super.setImageDrawable(drawable)
        centerImage()
    }

    /** Ajusta la imagen al view y la vuelve a dejar en escala "1x" — estado inicial y
     * destino del doble tap para des-zoomear. */
    private fun centerImage() {
        val d = drawable ?: return
        if (width == 0 || height == 0) {
            post { centerImage() }
            return
        }
        val fit = minOf(width.toFloat() / d.intrinsicWidth, height.toFloat() / d.intrinsicHeight)
        imgMatrix.reset()
        imgMatrix.postScale(fit, fit)
        imgMatrix.postTranslate(
            (width - d.intrinsicWidth * fit) / 2,
            (height - d.intrinsicHeight * fit) / 2
        )
        scale = 1f
        imageMatrix = imgMatrix
    }

    /** Evita que al hacer zoom/paneo la imagen termine afuera del área visible. */
    private fun applyMatrix() {
        val d = drawable ?: return
        imgMatrix.getValues(matrixValues)
        val imgWidth = d.intrinsicWidth * matrixValues[Matrix.MSCALE_X]
        val imgHeight = d.intrinsicHeight * matrixValues[Matrix.MSCALE_Y]

        val deltaX = when {
            imgWidth <= width -> (width - imgWidth) / 2 - matrixValues[Matrix.MTRANS_X]
            matrixValues[Matrix.MTRANS_X] > 0 -> -matrixValues[Matrix.MTRANS_X]
            matrixValues[Matrix.MTRANS_X] + imgWidth < width -> width - (matrixValues[Matrix.MTRANS_X] + imgWidth)
            else -> 0f
        }
        val deltaY = when {
            imgHeight <= height -> (height - imgHeight) / 2 - matrixValues[Matrix.MTRANS_Y]
            matrixValues[Matrix.MTRANS_Y] > 0 -> -matrixValues[Matrix.MTRANS_Y]
            matrixValues[Matrix.MTRANS_Y] + imgHeight < height -> height - (matrixValues[Matrix.MTRANS_Y] + imgHeight)
            else -> 0f
        }
        imgMatrix.postTranslate(deltaX, deltaY)
        imageMatrix = imgMatrix
    }
}
