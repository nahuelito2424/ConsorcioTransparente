package com.consorciotransparente.app.ui.cumpleanos

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide
import com.consorciotransparente.app.R
import com.consorciotransparente.app.data.model.ResidentProfile
import com.consorciotransparente.app.databinding.ItemCumpleanosBinding
import com.consorciotransparente.app.databinding.ItemCumpleanosHeaderBinding
import java.text.SimpleDateFormat
import java.util.Locale

/** Item de la lista: o un encabezado de sección ("Hoy"/"Próximos") o un vecino con su cumpleaños. */
sealed class CumpleanosListItem {
    enum class Section { TODAY, UPCOMING }
    data class Header(val section: Section) : CumpleanosListItem()
    data class ProfileItem(val profile: ResidentProfile, val daysUntil: Int) : CumpleanosListItem()
}

class CumpleanosAdapter : RecyclerView.Adapter<RecyclerView.ViewHolder>() {

    companion object {
        private const val VIEW_TYPE_HEADER = 0
        private const val VIEW_TYPE_PROFILE = 1
    }

    private var items: List<CumpleanosListItem> = emptyList()

    fun submitList(newItems: List<CumpleanosListItem>) {
        items = newItems
        notifyDataSetChanged()
    }

    override fun getItemViewType(position: Int): Int = when (items[position]) {
        is CumpleanosListItem.Header -> VIEW_TYPE_HEADER
        is CumpleanosListItem.ProfileItem -> VIEW_TYPE_PROFILE
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): RecyclerView.ViewHolder {
        val inflater = LayoutInflater.from(parent.context)
        return if (viewType == VIEW_TYPE_HEADER) {
            HeaderViewHolder(ItemCumpleanosHeaderBinding.inflate(inflater, parent, false))
        } else {
            ProfileViewHolder(ItemCumpleanosBinding.inflate(inflater, parent, false))
        }
    }

    override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) {
        when (val item = items[position]) {
            is CumpleanosListItem.Header -> (holder as HeaderViewHolder).bind(item)
            is CumpleanosListItem.ProfileItem -> (holder as ProfileViewHolder).bind(item)
        }
    }

    override fun getItemCount() = items.size

    class HeaderViewHolder(private val binding: ItemCumpleanosHeaderBinding) :
        RecyclerView.ViewHolder(binding.root) {
        fun bind(header: CumpleanosListItem.Header) {
            val textRes = when (header.section) {
                CumpleanosListItem.Section.TODAY -> R.string.cumpleanos_section_today
                CumpleanosListItem.Section.UPCOMING -> R.string.cumpleanos_section_upcoming
            }
            binding.root.setText(textRes)
        }
    }

    class ProfileViewHolder(private val binding: ItemCumpleanosBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(item: CumpleanosListItem.ProfileItem) {
            val context = binding.root.context
            val profile = item.profile

            binding.textName.text = profile.fullName
            binding.textInitial.text = profile.fullName.trim().firstOrNull()?.uppercase() ?: "?"

            if (profile.photoUrl.isNotBlank()) {
                binding.imagePhoto.visibility = View.VISIBLE
                Glide.with(binding.imagePhoto).load(profile.photoUrl).circleCrop().into(binding.imagePhoto)
            } else {
                binding.imagePhoto.visibility = View.GONE
            }

            profile.birthDate?.let {
                val locale = Locale.Builder().setLanguage("es").setRegion("AR").build()
                val format = SimpleDateFormat("d 'de' MMMM", locale)
                binding.textDate.text = format.format(it)
            }

            val (label, bg, fg) = when (item.daysUntil) {
                0 -> Triple(context.getString(R.string.cumpleanos_today), R.color.tag_green_bg, R.color.tag_green_fg)
                1 -> Triple(context.getString(R.string.cumpleanos_tomorrow), R.color.tag_blue_bg, R.color.tag_blue_fg)
                else -> Triple(context.getString(R.string.cumpleanos_in_days, item.daysUntil), R.color.tag_blue_bg, R.color.tag_blue_fg)
            }
            binding.textWhen.text = label
            binding.textWhen.background.setTint(context.getColor(bg))
            binding.textWhen.setTextColor(context.getColor(fg))
        }
    }
}
