package com.salawat.habib

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager

/** أيقونة التطبيق تتبع المظهر: نُفعّل اسمًا مستعارًا واحدًا ونعطّل البقية.
 *  تُطبَّق عند الخروج من التطبيق حتى لا يُغلق في يد المستخدم. */
object Icons {
    private val ALIASES = listOf("MainActivity") + (1..8).map { "Icon$it" }
    private fun prefs(c: Context) = c.getSharedPreferences("salawat", Context.MODE_PRIVATE)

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
