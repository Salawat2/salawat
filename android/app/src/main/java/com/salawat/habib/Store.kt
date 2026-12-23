package com.salawat.habib

import android.content.Context
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/**
 * ما يحتاجه الويدجت والتذكير من بيانات الصفحة.
 * الصفحة هي المرجع: ترسل الأيام بعد كل حفظ (sync).
 * ضغطات الويدجت تُحفظ في pending حتى تأخذها الصفحة عند فتحها (takePending).
 */
object Store {
    private fun prefs(c: Context) = c.getSharedPreferences("salawat", Context.MODE_PRIVATE)
    private val fmt get() = SimpleDateFormat("yyyy-MM-dd", Locale.US)

    fun keyOf(cal: Calendar): String = fmt.format(cal.time)
    fun todayKey(): String = fmt.format(Date())

    private fun obj(c: Context, name: String) =
        try { JSONObject(prefs(c).getString(name, "{}") ?: "{}") } catch (e: Exception) { JSONObject() }

    fun threshold(c: Context) = prefs(c).getInt("thr", 100)
    fun goal(c: Context) = prefs(c).getInt("goal", 300)

    @Synchronized
    fun sync(c: Context, json: String) {
        val o = JSONObject(json)
        prefs(c).edit()
            .putString("days", o.optJSONObject("days")?.toString() ?: "{}")
            .putInt("thr", o.optInt("thr", 100))
            .putInt("goal", o.optInt("goal", 300))
            .putString("emerg", o.optJSONArray("emerg")?.toString() ?: prefs(c).getString("emerg", "[]"))
            .putString("full", o.optString("full", prefs(c).getString("full", "") ?: ""))
            .putString("niyya", o.optJSONArray("niyya")?.toString() ?: prefs(c).getString("niyya", "[]"))
            .putString("niyya_all", o.optJSONArray("niyyaAll")?.toString() ?: prefs(c).getString("niyya_all", "[]"))
            .putString("niyya_mode", o.optString("niyyaMode", prefs(c).getString("niyya_mode", "daily") ?: "daily"))
            .putString("theme", o.optString("theme", prefs(c).getString("theme", "1") ?: "1"))
            .putString("season", o.optString("season", ""))
            .putString("sn", o.optJSONObject("sn")?.toString() ?: prefs(c).getString("sn", "{}"))
            .commit()
    }

    /** نسخة كاملة من بيانات التطبيق، تُستعاد إن مُسحت ذاكرة الصفحة */
    fun fullState(c: Context): String = prefs(c).getString("full", "") ?: ""

    @Synchronized
    fun addPending(c: Context, n: Int) {
        val p = obj(c, "pending"); val k = todayKey()
        p.put(k, p.optInt(k) + n)
        prefs(c).edit().putString("pending", p.toString()).apply()
    }

    /** يُسلَّم ما في الانتظار للصفحة ويُدمج في الأيام، فلا يُحسب مرتين */
    @Synchronized
    fun takePending(c: Context): String {
        val p = obj(c, "pending"); val days = obj(c, "days")
        p.keys().forEach { k -> days.put(k, days.optInt(k) + p.optInt(k)) }
        prefs(c).edit().putString("pending", "{}").putString("days", days.toString()).commit()
        return p.toString()
    }

    // ---------- سنّة اليوم: للتذكير والويدجت ----------
    data class Sunnah(val id: String, val title: String, val how: String)

    /** وقت التذكير بالدقائق من منتصف الليل، أو -1 إن كان موقوفًا */
    fun sunnahAt(c: Context): Int {
        val p = obj(c, "sn").optString("at").split(":")
        val h = p.getOrNull(0)?.toIntOrNull() ?: return -1
        val m = p.getOrNull(1)?.toIntOrNull() ?: return -1
        return h * 60 + m
    }

    fun sunnahPer(c: Context) = obj(c, "sn").optInt("per", 2).coerceIn(1, 3)

    /** السنن الباقية بترتيب المسار */
    fun sunnahs(c: Context): List<Sunnah> {
        val a = obj(c, "sn").optJSONArray("list") ?: return emptyList()
        return (0 until a.length()).mapNotNull { i ->
            a.optJSONArray(i)?.let { Sunnah(it.optString(0), it.optString(1), it.optString(2)) }
        }
    }

    /** «عملتُ بها» من الإشعار أو الويدجت: تُحفظ حتى تأخذها الصفحة، وتخرج من القائمة */
    @Synchronized
    fun addSunnahDone(c: Context, id: String) {
        val o = obj(c, "sn"); val a = o.optJSONArray("list") ?: return
        val rest = org.json.JSONArray(); var found = false
        for (i in 0 until a.length()) {
            val x = a.optJSONArray(i) ?: continue
            if (x.optString(0) == id) found = true else rest.put(x)
        }
        if (!found) return
        o.put("list", rest)
        val done = org.json.JSONArray(prefs(c).getString("sn_done", "[]")).put(id)
        prefs(c).edit().putString("sn", o.toString()).putString("sn_done", done.toString()).commit()
    }

    @Synchronized
    fun takeSunnah(c: Context): String {
        val d = prefs(c).getString("sn_done", "[]") ?: "[]"
        prefs(c).edit().putString("sn_done", "[]").commit()
        return d
    }

    fun count(c: Context, key: String) = obj(c, "days").optInt(key) + obj(c, "pending").optInt(key)

    data class Streak(val current: Int, val todayOk: Boolean, val today: Int)

    fun streak(c: Context): Streak {
        val days = obj(c, "days"); val pend = obj(c, "pending"); val thr = threshold(c)
        val em = try { org.json.JSONArray(prefs(c).getString("emerg", "[]")).let { a -> (0 until a.length()).map { a.getString(it) }.toSet() } } catch (e: Exception) { emptySet() }
        fun n(k: String) = days.optInt(k) + pend.optInt(k)
        fun okDay(k: String) = n(k) >= (if (k in em) minOf(thr, 33) else thr) // يوم الحالة الطارئة شرطه 33
        val cal = Calendar.getInstance()
        val today = n(keyOf(cal)); val ok = okDay(keyOf(cal))
        if (!ok) cal.add(Calendar.DAY_OF_YEAR, -1)
        var cur = 0
        while (okDay(keyOf(cal))) { cur++; cal.add(Calendar.DAY_OF_YEAR, -1) }
        return Streak(cur, ok, today)
    }

    // التذكير
    fun reminderOn(c: Context) = prefs(c).getBoolean("rem_on", true)
    fun reminderH(c: Context) = prefs(c).getInt("rem_h", 20)
    fun reminderM(c: Context) = prefs(c).getInt("rem_m", 0)
    fun setReminder(c: Context, on: Boolean, h: Int, m: Int) =
        prefs(c).edit().putBoolean("rem_on", on).putInt("rem_h", h).putInt("rem_m", m).apply()

    // صوت الإشعار: voice أو chime أو default أو silent
    fun sound(c: Context): String {
        val p = prefs(c)
        // عند وصول الصوت البشري أول مرة يصبح هو صوت الإشعارات (ويمكن تغييره من الإعدادات)
        if (!p.getBoolean("voice_set", false) && Sounds.has(c, "voice")) {
            p.edit().putString("sound", "voice").putBoolean("voice_set", true).apply(); return "voice"
        }
        return p.getString("sound", null) ?: "chime"
    }
    fun setSound(c: Context, s: String) = prefs(c).edit().putString("sound", s).apply()

    /** نوايا اليوم كما اختارها في الصفحة */
    fun niyyat(c: Context): List<String> = try {
        val a = org.json.JSONArray(prefs(c).getString("niyya", "[]")); List(a.length()) { a.getString(it) }
    } catch (e: Exception) { emptyList() }

    /** نية تظهر في الويدجت: نية اليوم المتجددة (تُحسب هنا فتتغير بعد منتصف الليل دون فتح التطبيق)، أو إحدى نواياه المختارة */
    fun niyyaDaily(c: Context) = prefs(c).getString("niyya_mode", "daily") == "daily"

    fun niyyaToday(c: Context): String {
        val all = try { org.json.JSONArray(prefs(c).getString("niyya_all", "[]")) } catch (e: Exception) { org.json.JSONArray() }
        val cal = Calendar.getInstance()
        if (prefs(c).getString("niyya_mode", "daily") == "daily" && all.length() > 0) {
            val utc = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC")).apply {
                clear(); set(cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH))
            }
            return all.getString(((utc.timeInMillis / 86_400_000L) % all.length()).toInt())
        }
        val sel = niyyat(c); if (sel.isEmpty()) return ""
        return sel[cal.get(Calendar.HOUR_OF_DAY) % sel.size]
    }

    // التذكير المتكرر خلال اليوم
    fun nudgeOn(c: Context) = prefs(c).getBoolean("nu_on", true)
    fun nudgeEvery(c: Context) = prefs(c).getInt("nu_every", 30)
    fun nudgeFrom(c: Context) = prefs(c).getInt("nu_from", 8 * 60)
    fun nudgeTo(c: Context) = prefs(c).getInt("nu_to", 23 * 60)
    fun setNudge(c: Context, on: Boolean, every: Int, from: Int, to: Int) = prefs(c).edit()
        .putBoolean("nu_on", on).putInt("nu_every", every.coerceIn(15, 240))
        .putInt("nu_from", from).putInt("nu_to", to).apply()

    // النفحات: محتوى التطبيق يُرسل من الصفحة ويُحفظ في ملف
    fun feedOn(c: Context) = prefs(c).getBoolean("feed_on", true)
    fun feedPer(c: Context) = prefs(c).getInt("feed_per", 3)
    fun setFeed(c: Context, on: Boolean, per: Int) = prefs(c).edit().putBoolean("feed_on", on).putInt("feed_per", per.coerceIn(1, 5)).apply()
    fun setFeedItems(c: Context, json: String) { java.io.File(c.filesDir, "feed.json").writeText(json) }
    /** النفحة التالية بالترتيب (يبدأ من موضع عشوائي أول مرة) مع رقمها */
    fun nextFeed(c: Context): Pair<Int, org.json.JSONObject>? {
        val a = try { org.json.JSONArray(java.io.File(c.filesDir, "feed.json").readText()) } catch (e: Exception) { return null }
        if (a.length() == 0) return null
        val p = prefs(c); val i = (if (p.contains("feed_i")) p.getInt("feed_i", 0) + 7 else (0 until a.length()).random()) % a.length()
        p.edit().putInt("feed_i", i).apply()
        return i to a.getJSONObject(i)
    }

    fun theme(c: Context) = Themes.of(prefs(c).getString("theme", "1") ?: "1")
    fun themeId(c: Context) = prefs(c).getString("theme", "1") ?: "1"
    fun season(c: Context) = prefs(c).getString("season", "") ?: ""

    // الإشعار الثابت للتسجيل السريع، وتذكير الجمعة
    fun quickOn(c: Context) = prefs(c).getBoolean("quick_on", false)
    fun setQuick(c: Context, on: Boolean) = prefs(c).edit().putBoolean("quick_on", on).apply()
    fun fridayOn(c: Context) = prefs(c).getBoolean("fri_on", true)
    fun setFriday(c: Context, on: Boolean) = prefs(c).edit().putBoolean("fri_on", on).apply()

    fun lastUpdateCheck(c: Context) = prefs(c).getLong("upd_at", 0)
    fun setLastUpdateCheck(c: Context) = prefs(c).edit().putLong("upd_at", System.currentTimeMillis()).apply()

    fun askedNotif(c: Context) = prefs(c).getBoolean("asked_notif", false)
    fun setAskedNotif(c: Context) = prefs(c).edit().putBoolean("asked_notif", true).apply()
}

/** صيغة الجمع العربية لكلمة «يوم» */
fun daysWord(n: Int) = when {
    n == 1 -> "يوم"
    n == 2 -> "يومان"
    n in 3..10 -> "أيام"
    else -> "يومًا"
}
