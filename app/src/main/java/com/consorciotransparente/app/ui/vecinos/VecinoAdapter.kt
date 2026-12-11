package com.consorciotransparente.app.ui.vecinos

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.consorciotransparente.app.R
import com.consorciotransparente.app.data.model.Role
import com.consorciotransparente.app.databinding.ItemVecinoBinding

class VecinoAdapter(
    private val onSaveExpenses: (uid: String, expensesAmount: Double) -> Unit,
    private val onChangeRole: (uid: String, role: Role) -> Unit
) : ListAdapter<VecinoRow, VecinoAdapter.ViewHolder>(DIFF) {

    companion object {
        private val DIFF = object : DiffUtil.ItemCallback<VecinoRow>() {
            override fun areItemsTheSame(oldItem: VecinoRow, newItem: VecinoRow) = oldItem.user.uid == newItem.user.uid
            override fun areContentsTheSame(oldItem: VecinoRow, newItem: VecinoRow) = oldItem == newItem
        }
    }

    inner class ViewHolder(val binding: ItemVecinoBinding) : RecyclerView.ViewHolder(binding.root)

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val binding = ItemVecinoBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        val row = getItem(position)
        val binding = holder.binding
        val context = binding.root.context
        val isOwner = row.user.roleEnum() == Role.PROPIETARIO

        binding.textName.text = row.user.fullName
        binding.textEmail.text = when {
            isOwner && row.user.councilMember -> context.getString(R.string.vecinos_role_owner_council, row.user.email)
            isOwner -> context.getString(R.string.vecinos_role_owner, row.user.email)
            else -> context.getString(R.string.vecinos_role_tenant, row.user.email)
        }

        // Expensas sólo para el propietario: el inquilino no debe expensas al consorcio
        // (art. 2048 CCyC).
        val showExpenses = row.showExpenses && isOwner
        binding.layoutExpenses.visibility = if (showExpenses) View.VISIBLE else View.GONE
        binding.buttonSave.visibility = if (showExpenses) View.VISIBLE else View.GONE
        binding.inputExpenses.setText(formatAmountInput(row.user.expensesAmount))

        if (row.liquidacionPeriod != null && isOwner) {
            binding.textLiquidacionHint.visibility = View.VISIBLE
            binding.textLiquidacionHint.text = context.getString(R.string.vecinos_liquidacion_hint, row.liquidacionPeriod)
        } else {
            binding.textLiquidacionHint.visibility = View.GONE
        }

        // Pasar a propietario lo hace el Administrador después de verificar la
        // titularidad de la unidad (escritura) — ver firestore.rules.
        binding.buttonToggleRole.text = context.getString(
            if (isOwner) R.string.vecinos_make_tenant else R.string.vecinos_make_owner
        )
        binding.buttonToggleRole.setOnClickListener {
            onChangeRole(row.user.uid, if (isOwner) Role.INQUILINO else Role.PROPIETARIO)
        }

        binding.buttonSave.setOnClickListener {
            // Mismo criterio que AddExpenseActivity/TicketDetailActivity: acepta "," como
            // separador decimal (es-AR) antes de parsear.
            val expensesAmount = binding.inputExpenses.text?.toString()?.replace(",", ".")?.toDoubleOrNull() ?: 0.0
            onSaveExpenses(row.user.uid, expensesAmount)
        }
    }

    // Evita notación científica ("1.5E7") y el ".0" final que deja Double.toString().
    private fun formatAmountInput(amount: Double): String {
        if (amount <= 0.0) return ""
        return java.math.BigDecimal(amount.toString()).stripTrailingZeros().toPlainString()
    }
}
