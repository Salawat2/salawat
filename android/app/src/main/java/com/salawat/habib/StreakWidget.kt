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
            val n0 = intent.getIntExtra("n", 1)
            val before = Store.count(c, Store.todayKey())
            val n = if (n0 < 0) -minOf(-n0, before) else n0 // التراجع لا ينزل تحت الصفر
            if (n == 0) return
            Store.addPending(c, n)
            if (n > 0) vibrate(c, (before + n) / 100 > before / 100)
            updateAll(c)
            Reminder.quick(c)
            HomeActivity.current?.pullPending()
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
            val i = Intent(c, HomeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            if (part != null) i.putExtra("open", part)
            return PendingIntent.getActivity(c, code, i, FLAGS)
        }

        /** هدف اليوم كما في التطبيق (مضاعف في المواسم) */
        fun goal(c: Context) = Store.goal(c)

        fun views(c: Context): RemoteViews {
            val s = Store.streak(c); val goal = goal(c); val t = Store.theme(c)
            val v = RemoteViews(c.packageName, R.layout.widget)
            v.setInt(R.id.w_root, "setBackgroundResource", t.wbg)
            v.setImageViewBitmap(R.id.w_ring, shamsa(s.today, goal, t, true))
            v.setTextViewText(R.id.w_today, s.today.toString()); v.setTextColor(R.id.w_today, t.i(t.ink))
            v.setTextViewText(R.id.w_goal, if (s.today >= goal) "أتممت ✓" else "اضغط ﷺ"); v.setTextColor(R.id.w_goal, t.i(t.gold))
            v.setImageViewBitmap(R.id.w_moons, moons(c, t))
            val season = Store.season(c); val thr = Store.threshold(c)
            v.setTextViewText(R.id.w_streak, buildString {
                append(if (s.current > 0) "${s.current} ${if (s.current in 3..10) "ليالٍ مكتملة" else "ليلة مكتملة"}" else "ابدأ سلسلتك اليوم")
                append(" · "); append(if (s.today >= thr) "اكتمل بدر اليوم ✓" else "بقي ${thr - s.today} ليكتمل بدر اليوم")
                if (season.isNotEmpty()) append(" · $season")
            })
            v.setTextColor(R.id.w_streak, t.i(if (s.today >= thr) t.gold2 else t.ink2))
            val niyya = Store.niyyaToday(c)
            v.setTextViewText(R.id.w_niyya, if (niyya.isEmpty()) "جدّد نيتك قبل الصلاة عليه ﷺ" else "نية اليوم: $niyya")
            v.setTextColor(R.id.w_niyya, t.i(t.gold2)); v.setInt(R.id.w_niyya, "setBackgroundResource", t.wchip)
            v.setInt(R.id.w_plus100, "setBackgroundResource", t.wout); v.setTextColor(R.id.w_plus100, t.i(t.gold2))
            v.setOnClickPendingIntent(R.id.w_core, plusIntent(c, 1, 9))
            v.setOnClickPendingIntent(R.id.w_plus100, plusIntent(c, 100, 4))
            v.setInt(R.id.w_undo, "setBackgroundResource", t.wout); v.setTextColor(R.id.w_undo, t.i(t.gold2))
            v.setOnClickPendingIntent(R.id.w_undo, plusIntent(c, -1, 8))
            v.setOnClickPendingIntent(R.id.w_root, openIntent(c))
            val sn = Store.sunnahs(c).firstOrNull()
            v.setTextViewText(R.id.w_sn, if (sn == null) "سنن النبي ﷺ" else "○ سنّة: ${sn.title}")
            v.setTextColor(R.id.w_sn, t.i(t.ink)); v.setInt(R.id.w_sn, "setBackgroundResource", t.wchip)
            v.setOnClickPendingIntent(R.id.w_sn, if (sn == null) openIntent(c, "sunan", 6) else Reminder.sunnahDoneIntent(c, sn.id))
            return v
        }

        /** قوس صلاة اليوم: يمتلئ بنسبة ما أتممت من الهدف */
        fun ring(c: Context, today: Int, goal: Int, t: Themes.P): Bitmap {
            val size = 300; val b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888); val cv = Canvas(b)
            val p = Paint(Paint.ANTI_ALIAS_FLAG); val r = 128f; val o = android.graphics.RectF(150 - r, 150 - r, 150 + r, 150 + r)
            p.style = Paint.Style.FILL; p.color = t.i(t.card2); cv.drawCircle(150f, 150f, 110f, p)
            p.style = Paint.Style.STROKE; p.strokeWidth = 18f; p.strokeCap = Paint.Cap.ROUND
            p.color = t.i(t.track); cv.drawCircle(150f, 150f, r, p)
            val f = if (goal <= 0) 0f else minOf(1f, today.toFloat() / goal)
            if (f > 0f) { p.color = t.i(t.gold2); cv.drawArc(o, -90f, 360f * f, false, p) }
            return b
        }

        /** منازل القمر: آخر سبعة أيام، كل يوم ثبتّ فيه بدرٌ مكتمل، واليوم يمتلئ بقدر صلاتك */
        fun moons(c: Context, t: Themes.P): Bitmap {
            val w = 560; val h = 68; val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val cv = Canvas(b)
            val p = Paint(Paint.ANTI_ALIAS_FLAG); val thr = maxOf(1, Store.threshold(c)); val names = arrayOf("ح", "ن", "ث", "ر", "خ", "ج", "س")
            val cal = java.util.Calendar.getInstance(); cal.add(java.util.Calendar.DAY_OF_YEAR, -6)
            p.textAlign = Paint.Align.CENTER; p.textSize = 17f
            for (i in 0 until 7) {
                val x = w - 40f - i * 78f; val y = 24f; val r = 20f
                val n = Store.count(c, Store.keyOf(cal)); val today = i == 6
                val f = if (n >= thr) 1f else if (today) n.toFloat() / thr else 0f
                p.style = Paint.Style.FILL; p.color = t.i(t.card2); cv.drawCircle(x, y, r, p)
                p.style = Paint.Style.STROKE; p.strokeWidth = 2f; p.color = (t.i(t.gold) and 0x00FFFFFF) or 0x88000000.toInt(); cv.drawCircle(x, y, r, p)
                p.style = Paint.Style.FILL; p.color = t.i(t.gold2)
                if (f >= 1f) cv.drawCircle(x, y, r, p)
                else if (f > 0f) { cv.save(); cv.clipRect(x + r - 2 * r * f, y - r, x + r, y + r); cv.drawCircle(x, y, r, p); cv.restore() }
                else { p.alpha = 45; cv.save(); cv.clipRect(x + r * .72f, y - r, x + r, y + r); cv.drawCircle(x, y, r, p); cv.restore(); p.alpha = 255 }
                p.color = t.i(t.ink2); cv.drawText(names[cal.get(java.util.Calendar.DAY_OF_WEEK) - 1], x, h - 4f, p)
                cal.add(java.util.Calendar.DAY_OF_YEAR, 1)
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
            v.setImageViewBitmap(R.id.m_ring, shamsa(s.today, goal, t))
            v.setTextViewText(R.id.m_today, s.today.toString()); v.setTextColor(R.id.m_today, t.i(t.ink))
            v.setTextViewText(R.id.m_sub, if (s.today >= goal) "أتممت ✓" else "من $goal"); v.setTextColor(R.id.m_sub, t.i(t.gold))
            v.setTextViewText(R.id.m_streak, if (s.current > 0) "سلسلة ${s.current}" else "ابدأ اليوم")
            v.setOnClickPendingIntent(R.id.m_root, StreakWidget.plusIntent(c, 1, 5))
            return v
        }
    }
}

/** شمسة الويدجت الصغير: زخرفة خارجية وقوس الهدف ودائرة في الوسط */
fun shamsa(today: Int, goal: Int, t: Themes.P, beads: Boolean = false): Bitmap {
    val size = 300; val b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888); val cv = Canvas(b)
    val p = Paint(Paint.ANTI_ALIAS_FLAG); val gold = t.i(t.gold2)
    p.style = Paint.Style.FILL; p.color = (gold and 0x00FFFFFF) or 0xCC000000.toInt()
    for (i in 0 until 16) { cv.save(); cv.rotate(i * 22.5f, 150f, 150f); val tri = android.graphics.Path().apply { moveTo(150f, 4f); lineTo(158f, 18f); lineTo(142f, 18f); close() }; cv.drawPath(tri, p); cv.restore() }
    p.style = Paint.Style.STROKE; p.strokeWidth = 2f; p.color = (gold and 0x00FFFFFF) or 0x88000000.toInt(); cv.drawCircle(150f, 150f, 134f, p)
    p.strokeWidth = 14f; p.strokeCap = Paint.Cap.ROUND; p.color = t.i(t.track); cv.drawCircle(150f, 150f, 116f, p)
    val f = if (goal <= 0) 0f else minOf(1f, today.toFloat() / goal)
    if (f > 0f) { p.color = gold; cv.drawArc(android.graphics.RectF(34f, 34f, 266f, 266f), -90f, 360f * f, false, p) }
    if (beads) { // حبّات المسبحة الـ33 تضيء مع كل دورة، كما في شمسة التطبيق
        val lit = if (today <= 0) 0 else (today % 33).let { if (it == 0) 33 else it }
        p.style = Paint.Style.FILL
        for (i in 0 until 33) { val a = i / 33.0 * 2 * Math.PI - Math.PI / 2; val x = (150 + 96 * cos(a)).toFloat(); val y = (150 + 96 * sin(a)).toFloat()
            p.color = if (i < lit) gold else t.i(t.track); cv.drawCircle(x, y, 5.5f, p) }
    }
    p.style = Paint.Style.FILL; p.color = t.i(t.card2); cv.drawCircle(150f, 150f, if (beads) 82f else 98f, p)
    p.style = Paint.Style.STROKE; p.strokeWidth = 2f; p.color = (gold and 0x00FFFFFF) or 0x66000000; cv.drawCircle(150f, 150f, if (beads) 82f else 98f, p)
    return b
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
