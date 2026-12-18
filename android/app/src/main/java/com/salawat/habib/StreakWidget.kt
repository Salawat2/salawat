package com.salawat.habib

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.widget.RemoteViews

class StreakWidget : AppWidgetProvider() {

    override fun onUpdate(c: Context, mgr: AppWidgetManager, ids: IntArray) {
        ids.forEach { mgr.updateAppWidget(it, views(c)) }
    }

    override fun onEnabled(c: Context) = Reminder.schedule(c)

    override fun onReceive(c: Context, intent: Intent) {
        super.onReceive(c, intent)
        if (intent.action == ACTION_PLUS) {
            val n = intent.getIntExtra("n", 1)
            val before = Store.count(c, Store.todayKey())
            Store.addPending(c, n)
            val big = (before + n) / 100 > before / 100
            vibrate(c, big)
            updateAll(c)
            // إن كان التطبيق مفتوحًا يُحدَّث فورًا
            MainActivity.current?.pullPending()
        }
    }

    companion object {
        const val ACTION_PLUS = "com.salawat.habib.PLUS"

        fun updateAll(c: Context) {
            val mgr = AppWidgetManager.getInstance(c)
            val ids = mgr.getAppWidgetIds(ComponentName(c, StreakWidget::class.java))
            if (ids.isNotEmpty()) { val v = views(c); ids.forEach { mgr.updateAppWidget(it, v) } }
        }

        fun views(c: Context): RemoteViews {
            val s = Store.streak(c); val thr = Store.threshold(c); val goal = Store.goal(c)
            val v = RemoteViews(c.packageName, R.layout.widget)
            v.setTextViewText(R.id.w_streak, if (s.current > 0) "🔥 ${s.current} ${daysWord(s.current)}" else "🔥 ابدأ اليوم")
            v.setTextViewText(R.id.w_today, s.today.toString())
            v.setTextViewText(R.id.w_goal, "/ $goal")
            v.setProgressBar(R.id.w_bar, goal, minOf(s.today, goal), false)
            val next = 100 - s.today % 100
            v.setTextViewText(R.id.w_status, when {
                s.today >= goal -> "✓ أتممت هدف اليوم · $next للكنز التالي"
                s.todayOk -> "✓ حافظت على سلسلتك · $next للكنز التالي"
                s.current > 0 -> "باقٍ ${thr - s.today} لتحافظ على السلسلة"
                else -> "صلِّ ${thr - s.today} لتبدأ سلسلتك"
            })
            val niyya = Store.niyyaToday(c)
            v.setTextViewText(R.id.w_niyya, if (niyya.isEmpty()) "🤍 جدّد نيتك قبل الصلاة عليه ﷺ" else "نية اليوم: $niyya")

            val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            for ((id, n, code) in listOf(Triple(R.id.w_plus, 1, 1), Triple(R.id.w_plus100, 100, 4))) {
                val plus = Intent(c, StreakWidget::class.java).setAction(ACTION_PLUS).putExtra("n", n)
                v.setOnClickPendingIntent(id, PendingIntent.getBroadcast(c, code, plus, flags))
            }
            val open = Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(c, 2, open, flags))
            return v
        }

        @Suppress("DEPRECATION")
        fun vibrate(c: Context, big: Boolean) {
            val vib = c.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
            if (Build.VERSION.SDK_INT >= 26) {
                vib.vibrate(if (big) VibrationEffect.createWaveform(longArrayOf(0, 40, 60, 80), -1)
                            else VibrationEffect.createOneShot(15, VibrationEffect.DEFAULT_AMPLITUDE))
            } else vib.vibrate(if (big) 120L else 15L)
        }
    }
}
