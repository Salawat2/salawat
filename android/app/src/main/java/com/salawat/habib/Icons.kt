package com.salawat.habib

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager

/** أيقونة التطبيق تتبع المظهر: نُفعّل اسمًا مستعارًا واحدًا ونعطّل البقية.
 *  تُطبَّق عند الخروج من التطبيق حتى لا يُغلق في يد المستخدم. */
object Icons {
    private val ALIASES = listOf("MainActivity") + (1..8).map { "Icon$it" }
    private fun prefs(c: Context) = c.getSharedPreferences("salawat", Context.MODE_PRIVATE)

    /** شعار التطبيق بألوان المظهر، صورةً على الإشعارات */
    fun logo(c: Context): android.graphics.Bitmap {
        val t = Store.theme(c); val size = 192
        val b = android.graphics.Bitmap.createBitmap(size, size, android.graphics.Bitmap.Config.ARGB_8888)
        val cv = android.graphics.Canvas(b); val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG or android.graphics.Paint.FILTER_BITMAP_FLAG)
        p.color = t.i(t.bg); cv.drawCircle(96f, 96f, 96f, p)
        val fg = android.graphics.BitmapFactory.decodeResource(c.resources, R.drawable.ic_fg) ?: return b
        // الصورة الأصلية فيها هامش الأيقونة المتكيفة: نأخذ وسطها فقط
        val m = fg.width * 99 / 432
        p.colorFilter = android.graphics.PorterDuffColorFilter(t.i(t.gold2), android.graphics.PorterDuff.Mode.SRC_IN)
        cv.drawBitmap(fg, android.graphics.Rect(m, m, fg.width - m, fg.height - m), android.graphics.Rect(6, 6, size - 6, size - 6), p)
        return b
    }

    fun request(c: Context, theme: String) {
        if (theme.toIntOrNull() in 1..8) prefs(c).edit().putString("icon_want", "Icon$theme").apply()
    }

    fun apply(c: Context) {
        val p = prefs(c)
        val want = p.getString("icon_want", null) ?: return
        if (want == p.getString("icon_now", "MainActivity")) return
        try {
            val pm = c.packageManager
            fun set(n: String, on: Boolean) = pm.setComponentEnabledSetting(
                ComponentName(c.packageName, "com.salawat.habib.$n"),
                if (on) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                PackageManager.DONT_KILL_APP)
            set(want, true) // الجديدة أولًا حتى لا يبقى التطبيق بلا أيقونة
            ALIASES.filter { it != want }.forEach { set(it, false) }
            p.edit().putString("icon_now", want).apply()
        } catch (e: Exception) {}
    }
}
