package com.consorciotransparente.app.util

import java.util.Calendar
import java.util.Date

/**
 * Lógica pura de "cuántos días faltan hasta el próximo cumpleaños", separada de la UI
 * (CumpleanosActivity/CumpleanosViewModel) para que quede clara y, si algún día se
 * agregan tests automatizados a la app (hoy no hay, ver CLAUDE.md), sea fácil de
 * testear sin Android. El año de nacimiento nunca se usa para el resultado: sólo
 * importan mes y día (ver ResidentProfile.birthDate).
 */

/** true si [birthDate] cae hoy, comparando sólo mes y día (ignora el año). */
fun isBirthdayToday(birthDate: Date, today: Date = Date()): Boolean = daysUntilNextBirthday(birthDate, today) == 0

/**
 * Días que faltan hasta el próximo cumpleaños de [birthDate] a partir de [today]
 * (0 = es hoy). Si el día ya pasó este año, calcula contra la fecha del año que viene.
 */
fun daysUntilNextBirthday(birthDate: Date, today: Date = Date()): Int {
    val todayCal = Calendar.getInstance().apply {
        time = today
        set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
    }
    val birthCal = Calendar.getInstance().apply { time = birthDate }

    var nextBirthday = Calendar.getInstance().apply {
        set(Calendar.YEAR, todayCal.get(Calendar.YEAR))
        set(Calendar.MONTH, birthCal.get(Calendar.MONTH))
        set(Calendar.DAY_OF_MONTH, birthCal.get(Calendar.DAY_OF_MONTH))
        set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
    }
    if (nextBirthday.before(todayCal)) {
        nextBirthday = (nextBirthday.clone() as Calendar).apply { add(Calendar.YEAR, 1) }
    }

    val diffMillis = nextBirthday.timeInMillis - todayCal.timeInMillis
    return (diffMillis / (24L * 60 * 60 * 1000)).toInt()
}
