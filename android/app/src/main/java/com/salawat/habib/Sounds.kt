package com.salawat.habib

import android.content.Context
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri

/**
 * أصوات الإشعار. ملف الصوت يوضع في res/raw باسمه (voice أو chime):
 * إن لم يوجد الملف لا يظهر خياره، فيمكن إضافة صوت جديد دون تعديل الكود.
 */
object Sounds {
    val ALL = listOf("voice", "chime", "default", "silent")

    private fun rawId(c: Context, name: String) = c.resources.getIdentifier(name, "raw", c.packageName)

    fun has(c: Context, id: String) = when (id) {
        "voice", "chime" -> rawId(c, id) != 0
        else -> true
    }

    fun available(c: Context) = ALL.filter { has(c, it) }

    fun uri(c: Context, id: String): Uri? = when (id) {
        "voice", "chime" -> rawId(c, id).takeIf { it != 0 }?.let { Uri.parse("android.resource://${c.packageName}/$it") }
        "default" -> RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        else -> null
    }

    val attrs: AudioAttributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()

    fun play(c: Context, id: String) {
        val u = uri(c, id) ?: return
        try { RingtoneManager.getRingtone(c, u)?.apply { audioAttributes = attrs }?.play() } catch (e: Exception) {}
    }
}
