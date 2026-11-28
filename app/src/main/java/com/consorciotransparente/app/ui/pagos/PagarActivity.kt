package com.consorciotransparente.app.ui.pagos

import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.browser.customtabs.CustomTabsIntent
import androidx.lifecycle.ViewModelProvider
import com.consorciotransparente.app.R
import com.consorciotransparente.app.data.model.PaymentMethod
import com.consorciotransparente.app.data.model.PaymentStatus
import com.consorciotransparente.app.data.repository.RepositoryProvider
import com.consorciotransparente.app.databinding.ActivityPagarBinding
import com.consorciotransparente.app.ui.BaseActivity
import com.consorciotransparente.app.ui.rendicion.RendicionCuentasActivity
import com.consorciotransparente.app.util.Resource
import com.consorciotransparente.app.util.currentPeriod
import java.text.DateFormat
import java.text.NumberFormat
import java.util.Locale

/** HU-03: lo que debo pagar este mes, por transferencia (comprobante) o — más adelante — Mercado Pago. */
class PagarActivity : BaseActivity() {
    private lateinit var binding: ActivityPagarBinding
    private val viewModel: PagarViewModel by lazy { ViewModelProvider(this)[PagarViewModel::class.java] }
    private val spanishArgentina = Locale.Builder().setLanguage("es").setRegion("AR").build()
    private val currencyFormat = NumberFormat.getCurrencyInstance(spanishArgentina)

    private val pickReceipt = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) viewModel.uploadReceipt(uri)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityPagarBinding.inflate(layoutInflater)
        setContentView(binding.root)

        binding.buttonBack.setOnClickListener { finish() }
        binding.buttonAttachReceipt.setOnClickListener { pickReceipt.launch("image/*") }
        binding.buttonPayMercadoPago.setOnClickListener { viewModel.payWithMercadoPago() }
        binding.buttonCopyCbu.setOnClickListener { copyToClipboard(binding.textCbu.text.toString().substringAfter(": ")) }
        binding.buttonCopyAlias.setOnClickListener { copyToClipboard(binding.textAlias.text.toString().substringAfter(": ")) }
        binding.buttonHistory.setOnClickListener {
            startActivity(Intent(this, HistorialPagosActivity::class.java).putExtra("uid", RepositoryProvider.auth.currentUid))
        }
        binding.textVerRendicion.paintFlags = binding.textVerRendicion.paintFlags or android.graphics.Paint.UNDERLINE_TEXT_FLAG
        binding.textVerRendicion.setOnClickListener {
            startActivity(Intent(this, RendicionCuentasActivity::class.java).putExtra("period", currentPeriod()))
        }

        viewModel.state.observe(this) { state ->
            binding.progressBar.visibility = if (state is Resource.Loading) View.VISIBLE else View.GONE
            when (state) {
                is Resource.Success -> render(state.data)
                is Resource.Error -> {
                    binding.textError.text = state.message
                    binding.textError.visibility = View.VISIBLE
                }
                else -> Unit
            }
        }
        viewModel.uploadState.observe(this) { state ->
            binding.buttonAttachReceipt.isEnabled = state !is Resource.Loading
            if (state is Resource.Error) {
                binding.textError.text = state.message
                binding.textError.visibility = View.VISIBLE
            }
        }
        viewModel.mercadoPagoUrl.observe(this) { state ->
            binding.buttonPayMercadoPago.isEnabled = state !is Resource.Loading
            when (state) {
                is Resource.Success -> if (state.data.isNotBlank()) {
                    CustomTabsIntent.Builder().build().launchUrl(this, Uri.parse(state.data))
                }
                is Resource.Error -> {
                    binding.textError.text = state.message
                    binding.textError.visibility = View.VISIBLE
                }
                else -> Unit
            }
        }
    }

    override fun onResume() {
        super.onResume()
        // Al volver del checkout web de Mercado Pago (Custom Tab), la Activity nunca se
        // destruye, sólo pasa a segundo plano — hay que recargar acá para reflejar si el
        // webhook ya confirmó el pago.
        viewModel.load()
    }

    private fun render(data: PagoUiState) {
        binding.textError.visibility = View.GONE

        val payment = data.payment
        // Mientras hay un pago A_VERIFICAR o PAGADO, el desglose mostrado es el que quedó
        // congelado en el pago (HU-03), no el monto asignado hoy, que puede haber cambiado.
        val showFrozenAmount = payment != null && payment.status != PaymentStatus.RECHAZADO.name
        val displayBreakdown = if (showFrozenAmount) payment!!.breakdown else data.breakdown
        val displayTotal = if (showFrozenAmount) payment!!.amount else data.total

        binding.breakdownContainer.removeAllViews()
        val conceptLabels = mapOf("alquiler" to R.string.pagar_concept_rent, "expensas" to R.string.pagar_concept_expenses)
        for ((concept, amount) in displayBreakdown) {
            val row = TextView(this).apply {
                val label = conceptLabels[concept]?.let { getString(it) } ?: concept
                text = "$label: ${currencyFormat.format(amount)}"
                textSize = 13f
                setTextColor(getColor(R.color.text_primary))
            }
            binding.breakdownContainer.addView(row)

            // "De dónde sale el monto" de cada concepto, por separado (pedido explícito
            // del usuario) — el pago sigue siendo uno solo combinado más abajo, esto es
            // sólo informativo. Sobre el monto congelado de un pago ya existente no tiene
            // sentido: ese número ya quedó fijo, no hace falta explicarlo de nuevo.
            if (!showFrozenAmount) {
                val detail = TextView(this).apply {
                    textSize = 11f
                    setTextColor(getColor(R.color.text_secondary))
                    setPadding(0, 2, 0, 8)
                }
                when (concept) {
                    "alquiler" -> {
                        val adjustment = data.rentAdjustment
                        detail.text = if (adjustment != null) {
                            val sourceLabel = if (adjustment.source == "AUTO") "IPC INDEC" else "IPC carga manual"
                            "${currencyFormat.format(adjustment.previousAmount)} + " +
                                "${String.format(spanishArgentina, "%.2f", adjustment.ipcPercent * 100)}% $sourceLabel = " +
                                currencyFormat.format(adjustment.newAmount)
                        } else {
                            "Monto base — todavía sin actualización por IPC este mes."
                        }
                    }
                    "expensas" -> detail.text = "Cargado por el Administrador."
                }
                binding.breakdownContainer.addView(detail)
            }
        }
        val totalRow = TextView(this).apply {
            text = "${getString(R.string.pagar_total)}: ${currencyFormat.format(displayTotal)}"
            textSize = 14f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setTextColor(getColor(R.color.navy))
            setPadding(0, 12, 0, 0)
        }
        binding.breakdownContainer.addView(totalRow)

        binding.textNoAmount.visibility = View.GONE
        binding.sectionPending.visibility = View.GONE
        binding.textReviewing.visibility = View.GONE
        binding.buttonPayMercadoPago.visibility = View.GONE
        binding.sectionPaid.visibility = View.GONE
        binding.textRejected.visibility = View.GONE

        // El monto vigente hoy (data.total) sólo bloquea un pago nuevo: un pago que ya
        // existe (A_VERIFICAR/PAGADO) se sigue mostrando aunque el Admin haya bajado el
        // monto asignado después.
        if (payment == null && data.total <= 0.0) {
            binding.textNoAmount.visibility = View.VISIBLE
            return
        }

        when (payment?.status) {
            PaymentStatus.A_VERIFICAR.name -> {
                binding.textReviewing.visibility = View.VISIBLE
                if (payment.method == PaymentMethod.MERCADO_PAGO.name) {
                    binding.textReviewing.text = getString(R.string.pagar_reviewing_mercado_pago)
                    // A diferencia de transferencia, acá sí se puede reintentar: si el
                    // inquilino cerró el checkout sin pagar, nunca llega un webhook que
                    // lo saque de A_VERIFICAR (ver revisión final del plan de HU-04) —
                    // sin este botón quedaría sin poder pagar ese período por ningún medio.
                    binding.buttonPayMercadoPago.visibility = View.VISIBLE
                } else {
                    binding.textReviewing.text = getString(R.string.pagar_pending_review)
                }
            }
            PaymentStatus.PAGADO.name -> {
                binding.sectionPaid.visibility = View.VISIBLE
                val date = payment.verifiedAt ?: payment.createdAt
                binding.textPaid.text = getString(
                    R.string.pagar_paid_on,
                    date?.let { DateFormat.getDateInstance(DateFormat.MEDIUM, spanishArgentina).format(it) } ?: payment.period,
                    currencyFormat.format(payment.amount),
                    methodLabel(payment.method)
                )
            }
            else -> {
                // null o RECHAZADO
                if (data.total <= 0.0) {
                    binding.textNoAmount.visibility = View.VISIBLE
                    return
                }
                binding.sectionPending.visibility = View.VISIBLE
                binding.buttonPayMercadoPago.visibility = View.VISIBLE
                binding.textCbu.text = getString(R.string.pagar_cbu, data.cbu)
                binding.textAlias.text = getString(R.string.pagar_alias, data.alias)
                if (payment?.status == PaymentStatus.RECHAZADO.name) {
                    binding.textRejected.visibility = View.VISIBLE
                    binding.textRejected.text = getString(R.string.pagar_rejected, payment.rejectionReason)
                }
            }
        }
    }

    private fun methodLabel(method: String): String = when (method) {
        PaymentMethod.MERCADO_PAGO.name -> getString(R.string.pagar_method_mercado_pago)
        else -> getString(R.string.pagar_method_transferencia)
    }

    private fun copyToClipboard(text: String) {
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("CBU/alias", text))
        Toast.makeText(this, R.string.pagar_copied, Toast.LENGTH_SHORT).show()
    }
}
