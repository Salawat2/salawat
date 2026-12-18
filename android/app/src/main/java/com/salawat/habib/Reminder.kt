package com.salawat.habib

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import java.util.Calendar

object Reminder {
    /** في أندرويد 8+ الصوت جزء من القناة ولا يتغير بعد إنشائها، فلكل صوت قناته */
    private fun channelFor(sound: String) = "reminder_$sound"

    const val ACTION_REMIND = "com.salawat.habib.REMIND"
    const val ACTION_MIDNIGHT = "com.salawat.habib.MIDNIGHT"

    private val HADITH = listOf(
        "«مَن صلّى عليَّ صلاةً واحدة، صلّى الله عليه بها عشرًا» رواه مسلم",
        "«أولى الناس بي يوم القيامة أكثرهم عليَّ صلاة» رواه الترمذي",
        "«إذًا تُكفى همّك، ويُغفر لك ذنبك» رواه الترمذي",
        "«صلّوا عليَّ فإن صلاتكم تبلغني حيث كنتم» رواه أبو داود",
        "«البخيل الذي مَن ذُكرتُ عنده فلم يصلّ عليَّ» رواه الترمذي"
    )

    private fun pi(c: Context, action: String, code: Int) = PendingIntent.getBroadcast(
        c, code, Intent(c, AlarmReceiver::class.java).setAction(action),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    private fun at(am: AlarmManager, time: Long, p: PendingIntent) {
        val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, p)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, p)
    }

    /** يجدول التذكير القادم وتحديث الويدجت عند منتصف الليل */
    fun schedule(c: Context) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val rem = pi(c, ACTION_REMIND, 10)
        if (Store.reminderOn(c)) {
            val t = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, Store.reminderH(c)); set(Calendar.MINUTE, Store.reminderM(c))
                set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= System.currentTimeMillis() + 1000) add(Calendar.DAY_OF_YEAR, 1)
            }
            at(am, t.timeInMillis, rem)
        } else am.cancel(rem)

        val mid = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, 1)
            set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 5); set(Calendar.MILLISECOND, 0)
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC, mid.timeInMillis, pi(c, ACTION_MIDNIGHT, 11))
    }

    fun notify(c: Context) {
        if (Build.VERSION.SDK_INT >= 33 &&
            c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val sound = Store.sound(c).let { if (Sounds.has(c, it)) it else "default" }
        val channel = channelFor(sound)
        if (Build.VERSION.SDK_INT >= 26) {
            nm.deleteNotificationChannel("daily") // قناة الإصدارات السابقة
            val names = mapOf("voice" to "بصوت الصلاة على النبي ﷺ", "chime" to "بنغمة هادئة", "default" to "بصوت الجهاز", "silent" to "بلا صوت")
            nm.createNotificationChannel(NotificationChannel(channel, "التذكير اليومي (${names[sound]})",
                if (sound == "silent") NotificationManager.IMPORTANCE_LOW else NotificationManager.IMPORTANCE_DEFAULT).apply {
                setSound(Sounds.uri(c, sound), Sounds.attrs)
            })
        }

        val s = Store.streak(c); val thr = Store.threshold(c)
        val friday = Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY
        val hadith = HADITH.random()
        val (title, text) = when {
            s.todayOk -> "ما شاء الله! صلّيت اليوم ${s.today} مرة ✓" to "زِد من الصلاة على الحبيب ﷺ — $hadith"
            s.current > 0 -> "🔥 سلسلتك ${s.current} ${daysWord(s.current)} بانتظارك" to
                "باقٍ ${thr - s.today} صلاة لتحافظ عليها اليوم. $hadith"
            friday -> "🌙 يوم الجمعة — أكثِروا من الصلاة عليه ﷺ" to hadith
            else -> "صلِّ على الحبيب ﷺ" to "$hadith — ابدأ سلسلتك اليوم"
        }
        val open = PendingIntent.getActivity(c, 3,
            Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        @Suppress("DEPRECATION")
        val b = if (Build.VERSION.SDK_INT >= 26) android.app.Notification.Builder(c, channel)
                else android.app.Notification.Builder(c).apply { setSound(Sounds.uri(c, sound)) }
        b.setSmallIcon(R.drawable.ic_notif)
            .setColor(0xFFD9B45F.toInt())
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(android.app.Notification.BigTextStyle().bigText(text))
            .setContentIntent(open)
            .setAutoCancel(true)
        nm.notify(1, b.build())
    }
}

class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, intent: Intent) {
        when (intent.action) {
            Reminder.ACTION_REMIND -> Reminder.notify(c)
            Reminder.ACTION_MIDNIGHT -> {}
        }
        StreakWidget.updateAll(c)
        Reminder.schedule(c)
    }
}
