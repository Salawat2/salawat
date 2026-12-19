package com.salawat.habib

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.widget.RemoteViews
import kotlin.math.cos
import kotlin.math.sin

/** الويدجت الكبير: حلقة حبّات المسبحة حول عدد اليوم */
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
            vibrate(c, (before + n) / 100 > before / 100)
            updateAll(c)
            Reminder.quick(c)
            MainActivity.current?.pullPending()
        }
    }

    companion object {
        const val ACTION_PLUS = "com.salawat.habib.PLUS"
        private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

        /** يحدّث الويدجتات الثلاثة */
        fun updateAll(c: Context) {
            val mgr = AppWidgetManager.getInstance(c)
            fun up(cls: Class<*>, v: () -> RemoteViews) {
                val ids = mgr.getAppWidgetIds(ComponentName(c, cls))
                if (ids.isNotEmpty()) { val rv = v(); ids.forEach { mgr.updateAppWidget(it, rv) } }
            }
            up(StreakWidget::class.java) { views(c) }
            up(MiniWidget::class.java) { MiniWidget.views(c) }
            up(NiyyaWidget::class.java) { NiyyaWidget.views(c) }
        }

        fun plusIntent(c: Context, n: Int, code: Int): PendingIntent =
            PendingIntent.getBroadcast(c, code, Intent(c, StreakWidget::class.java).setAction(ACTION_PLUS).putExtra("n", n), FLAGS)

        fun openIntent(c: Context, part: String? = null, code: Int = 2): PendingIntent {
            val i = Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            if (part != null) i.putExtra("open", part)
            return PendingIntent.getActivity(c, code, i, FLAGS)
        }

        /** هدف اليوم كما في التطبيق (مضاعف في المواسم) */
        fun goal(c: Context) = Store.goal(c)

        fun views(c: Context): RemoteViews {
            val s = Store.streak(c); val goal = goal(c); val t = Store.theme(c)
            val v = RemoteViews(c.packageName, R.layout.widget)
            v.setInt(R.id.w_root, "setBackgroundResource", t.wbg)
            v.setImageViewBitmap(R.id.w_ring, ring(c, s.today, goal, t))
            v.setTextViewText(R.id.w_today, s.today.toString()); v.setTextColor(R.id.w_today, t.i(t.ink))
            v.setTextViewText(R.id.w_goal, if (s.today >= goal) "أتممت ✓" else "من $goal"); v.setTextColor(R.id.w_goal, t.i(t.gold))
            v.setTextColor(R.id.w_title, t.i(t.gold2))
            val season = Store.season(c)
            v.setTextViewText(R.id.w_streak, buildString {
                append(if (s.current > 0) "سلسلة ${s.current} ${daysWord(s.current)}" else "ابدأ سلسلتك اليوم")
                if (season.isNotEmpty()) append(" · $season") else if (s.today >= goal) append(" · الهدف ✓")
            })
            v.setTextColor(R.id.w_streak, t.i(t.ink2))
            val niyya = Store.niyyaToday(c)
            v.setTextViewText(R.id.w_niyya, if (niyya.isEmpty()) "جدّد نيتك قبل الصلاة عليه ﷺ" else "نية اليوم: $niyya")
            v.setTextColor(R.id.w_niyya, t.i(t.gold2)); v.setInt(R.id.w_niyya, "setBackgroundResource", t.wchip)
            v.setInt(R.id.w_plus, "setBackgroundResource", t.wgold); v.setTextColor(R.id.w_plus, t.i(t.ongold))
            v.setInt(R.id.w_plus100, "setBackgroundResource", t.wout); v.setTextColor(R.id.w_plus100, t.i(t.gold2))
            v.setOnClickPendingIntent(R.id.w_plus, plusIntent(c, 1, 1))
            v.setOnClickPendingIntent(R.id.w_plus100, plusIntent(c, 100, 4))
            v.setOnClickPendingIntent(R.id.w_root, openIntent(c))
            return v
        }

        /** حلقة 33 حبّة تضيء بنسبة ما أتممت من هدف اليوم، ودائرة في الوسط */
        fun ring(c: Context, today: Int, goal: Int, t: Themes.P): Bitmap {
            val size = 300; val b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888); val cv = Canvas(b)
            val p = Paint(Paint.ANTI_ALIAS_FLAG); val cx = size / 2f
            val lit = if (goal <= 0) 0 else minOf(33, Math.round(33f * today / goal))
            p.style = Paint.Style.FILL; p.color = t.i(t.card2); cv.drawCircle(cx, cx, 102f, p)
            p.style = Paint.Style.STROKE; p.strokeWidth = 3f; p.color = (t.i(t.gold) and 0x00FFFFFF) or 0x99000000.toInt(); cv.drawCircle(cx, cx, 102f, p)
            p.style = Paint.Style.FILL
            for (i in 0 until 33) {
                val a = i / 33.0 * 2 * Math.PI - Math.PI / 2
                val x = (cx + 130 * cos(a)).toFloat(); val y = (cx + 130 * sin(a)).toFloat()
                if (i < lit) {
                    p.color = (t.i(t.gold2) and 0x00FFFFFF) or 0x55000000; cv.drawCircle(x, y, 15f, p)
                    p.color = t.i(t.gold2); cv.drawCircle(x, y, 10f, p)
                } else { p.color = t.i(t.track); cv.drawCircle(x, y, 10f, p) }
            }
            return b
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

/** الويدجت الصغير 2×1: عدد اليوم وزر +1 */
class MiniWidget : AppWidgetProvider() {
    override fun onUpdate(c: Context, mgr: AppWidgetManager, ids: IntArray) { ids.forEach { mgr.updateAppWidget(it, views(c)) } }
    companion object {
        fun views(c: Context): RemoteViews {
            val s = Store.streak(c); val t = Store.theme(c); val goal = Store.goal(c)
            val v = RemoteViews(c.packageName, R.layout.widget_mini)
            v.setInt(R.id.m_root, "setBackgroundResource", t.wbg)
            v.setTextViewText(R.id.m_today, s.today.toString()); v.setTextColor(R.id.m_today, t.i(t.ink))
            v.setTextViewText(R.id.m_sub, if (s.today >= goal) "أتممت الهدف ✓" else "من $goal · سلسلة ${s.current}"); v.setTextColor(R.id.m_sub, t.i(t.ink2))
            v.setInt(R.id.m_plus, "setBackgroundResource", t.wgold); v.setTextColor(R.id.m_plus, t.i(t.ongold))
            v.setOnClickPendingIntent(R.id.m_plus, StreakWidget.plusIntent(c, 1, 5))
            v.setOnClickPendingIntent(R.id.m_root, StreakWidget.openIntent(c, null, 6))
            return v
        }
    }
}

/** ويدجت النية: نية اليوم، والضغط يفتح النوايا */
class NiyyaWidget : AppWidgetProvider() {
    override fun onUpdate(c: Context, mgr: AppWidgetManager, ids: IntArray) { ids.forEach { mgr.updateAppWidget(it, views(c)) } }
    companion object {
        fun views(c: Context): RemoteViews {
            val t = Store.theme(c); val list = if (Store.niyyaDaily(c)) listOf(Store.niyyaToday(c)).filter { it.isNotEmpty() } else Store.niyyat(c)
            val v = RemoteViews(c.packageName, R.layout.widget_niyya)
            v.setInt(R.id.n_root, "setBackgroundResource", t.wbg)
            v.setInt(R.id.n_icon, "setBackgroundResource", t.wchip); v.setTextColor(R.id.n_icon, t.i(t.gold2))
            v.setTextViewText(R.id.n_label, if (list.size > 1) "نواياك اليوم (${list.size})" else "نية اليوم"); v.setTextColor(R.id.n_label, t.i(t.mute))
            v.setTextViewText(R.id.n_text, if (list.isEmpty()) "جدّد نيتك قبل الصلاة عليه ﷺ" else list.joinToString(" · ")); v.setTextColor(R.id.n_text, t.i(t.gold2))
            v.setOnClickPendingIntent(R.id.n_root, StreakWidget.openIntent(c, "niyya", 7))
            return v
        }
    }
}
