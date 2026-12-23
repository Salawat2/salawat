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
    // في أندرويد 8+ الصوت جزء من القناة ولا يتغير بعد إنشائها، فلكل صوت قناته (انظر channel)
    const val ACTION_REMIND = "com.salawat.habib.REMIND"
    const val ACTION_MIDNIGHT = "com.salawat.habib.MIDNIGHT"
    const val ACTION_NUDGE = "com.salawat.habib.NUDGE"
    const val ACTION_ADD = "com.salawat.habib.ADD"
    const val NUDGE_ID = 2
    const val ACTION_FEED = "com.salawat.habib.FEED"
    const val ACTION_FRIDAY = "com.salawat.habib.FRIDAY"
    const val ACTION_SUNNAH = "com.salawat.habib.SUNNAH"
    const val ACTION_SN_DONE = "com.salawat.habib.SN_DONE"
    const val SUNNAH_ID = 8
    const val QUICK_ID = 5

    /** إشعار ثابت للتسجيل السريع دون فتح التطبيق: عدد اليوم وأزرار 1 / 10 / 15 / 100 */
    fun quick(c: Context) {
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (!Store.quickOn(c) || !canNotify(c)) { nm.cancel(QUICK_ID); return }
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(NotificationChannel("quick", "التسجيل السريع (ثابت)", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
        val s = Store.streak(c); val goal = Store.goal(c)
        val title = "صلّيت اليوم ${s.today} من $goal" + if (s.today >= goal) " ✓" else ""
        val text = (if (s.current > 0) "سلسلة ${s.current} ${daysWord(s.current)}" else "اضغط زرًّا لتسجّل صلواتك") +
            (Store.niyyaToday(c).takeIf { it.isNotEmpty() }?.let { " · نيتك: $it" } ?: "")
        @Suppress("DEPRECATION")
        val b = if (Build.VERSION.SDK_INT >= 26) android.app.Notification.Builder(c, "quick") else android.app.Notification.Builder(c).setPriority(android.app.Notification.PRIORITY_LOW)
        val open = PendingIntent.getActivity(c, 31, Intent(c, HomeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        b.setSmallIcon(R.drawable.ic_notif).setLargeIcon(Icons.logo(c)).setColor(0xFFD9B45F.toInt()).setContentIntent(open)
            .setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false).setAutoCancel(false)
        nm.notify(QUICK_ID, withButtons(c, b, title, text, QUICK_ID).build())
    }

    /** تذكير الجمعة: ليلة الجمعة (الخميس 8:30 مساءً) ويوم الجمعة (10 صباحًا) */
    fun scheduleFriday(c: Context) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val p = pi(c, ACTION_FRIDAY, 14)
        if (!Store.fridayOn(c)) { am.cancel(p); return }
        val now = Calendar.getInstance()
        for (d in 0..7) for ((dow, m) in listOf(Calendar.THURSDAY to 20 * 60 + 30, Calendar.FRIDAY to 10 * 60)) {
            val t = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, d); set(Calendar.HOUR_OF_DAY, m / 60); set(Calendar.MINUTE, m % 60); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
            if (t.get(Calendar.DAY_OF_WEEK) == dow && t.timeInMillis > now.timeInMillis + 30_000) { at(am, t.timeInMillis, p); return }
        }
    }

    fun friday(c: Context) {
        if (!canNotify(c)) return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val ch = channel(c, nm, "friday", "تذكير الجمعة")
        val night = Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.THURSDAY
        val title = if (night) "ليلة الجمعة — أكثِروا من الصلاة على النبي ﷺ" else "يوم الجمعة — هدفك اليوم مضاعف"
        val text = "«إنّ من أفضل أيامكم يوم الجمعة… فأكثِروا عليّ من الصلاة فيه، فإن صلاتكم معروضةٌ عليّ» رواه أبو داود"
        nm.notify(4, withButtons(c, builder(c, ch), title, text, 4).build())
    }
    /** مواعيد النفحات حسب عددها في اليوم (بالدقائق) */
    private fun feedTimes(per: Int) = when (per) {
        1 -> listOf(13 * 60)
        2 -> listOf(10 * 60, 20 * 60 + 30)
        5 -> listOf(8 * 60, 11 * 60, 14 * 60, 17 * 60 + 30, 21 * 60)
        else -> listOf(9 * 60 + 30, 14 * 60 + 30, 21 * 60)
    }

    fun scheduleFeed(c: Context) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val p = pi(c, ACTION_FEED, 13)
        if (!Store.feedOn(c)) { am.cancel(p); return }
        val now = Calendar.getInstance()
        for (day in 0..1) for (m in feedTimes(Store.feedPer(c))) {
            val t = (now.clone() as Calendar).apply {
                add(Calendar.DAY_OF_YEAR, day); set(Calendar.HOUR_OF_DAY, m / 60); set(Calendar.MINUTE, m % 60)
                set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
            }
            if (t.timeInMillis > now.timeInMillis + 30_000) { at(am, t.timeInMillis, p); return }
        }
    }

    /** نفحة: فضيلة أو نية أو قصة أو حديث — تختلف عن التذكير في شكلها وقناتها، وتُفتح كاملة في التطبيق */
    fun feed(c: Context) {
        if (!canNotify(c)) return
        val (i, o) = Store.nextFeed(c) ?: return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val ch = channel(c, nm, "feed", "نفحات وفوائد")
        val body = o.optString("t") + (o.optString("s").takeIf { it.isNotBlank() }?.let { "\n— $it" } ?: "")
        val open = PendingIntent.getActivity(c, 30,
            Intent(c, HomeActivity::class.java).putExtra("feed", i).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val b = builder(c, ch).setContentTitle("✨ " + o.optString("h")).setContentText(o.optString("t"))
            .setSubText(o.optString("c"))
            .setStyle(android.app.Notification.BigTextStyle().bigText(body).setSummaryText(o.optString("c")))
            .setContentIntent(open)
            .setColor(0xFF7A6CD9.toInt())
            .addAction(android.app.Notification.Action.Builder(R.drawable.ic_notif, "اقرأها كاملة", open).build())
        nm.notify(3, b.build())
    }

    private val NUDGE_LINES = listOf(
        "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ",
        "صلِّ على الحبيب ﷺ — صلاةٌ واحدة يصلّي الله عليك بها عشرًا",
        "«أكثِروا عليَّ من الصلاة» — هل صلّيت عليه ﷺ الآن؟",
        "دقيقة للحبيب ﷺ: عشر صلوات وأنت مكانك",
        "«صلّوا عليَّ فإن صلاتكم تبلغني حيث كنتم»",
        "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ"
    )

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
        scheduleNudge(c)
        scheduleFeed(c)
        scheduleFriday(c)
        scheduleSunnah(c)
        quick(c)
    }

    /** التذكير المتكرر: الموعد القادم على رأس كل فترة، داخل الساعات التي اختارها فقط */
    fun scheduleNudge(c: Context) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val p = pi(c, ACTION_NUDGE, 12)
        if (!Store.nudgeOn(c)) { am.cancel(p); return }
        val every = Store.nudgeEvery(c); val from = Store.nudgeFrom(c); val to = Store.nudgeTo(c)
        val now = Calendar.getInstance()
        val t = (now.clone() as Calendar).apply { set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
        for (i in 0 until 3 * 24 * 60 / 5) { // نبحث خطوة خطوة (5 دقائق) عن أقرب موعد مناسب
            t.add(Calendar.MINUTE, 5 - t.get(Calendar.MINUTE) % 5)
            val m = t.get(Calendar.HOUR_OF_DAY) * 60 + t.get(Calendar.MINUTE)
            val inside = if (from <= to) m in from..to else (m >= from || m <= to)
            val start = if (from <= to || m >= from) m - from else m + 24 * 60 - from
            if (inside && start % every == 0 && t.timeInMillis > now.timeInMillis + 30_000) { at(am, t.timeInMillis, p); return }
        }
    }

    private fun channel(c: Context, nm: NotificationManager, kind: String, label: String): String {
        val sound = Store.sound(c).let { if (Sounds.has(c, it)) it else "default" }
        val id = "${kind}_$sound"
        if (Build.VERSION.SDK_INT >= 26) {
            val names = mapOf("voice" to "بصوت الصلاة على النبي ﷺ", "chime" to "بنغمة هادئة", "default" to "بصوت الجهاز", "silent" to "بلا صوت")
            nm.createNotificationChannel(NotificationChannel(id, "$label (${names[sound]})",
                if (sound == "silent") NotificationManager.IMPORTANCE_LOW else NotificationManager.IMPORTANCE_DEFAULT).apply {
                setSound(Sounds.uri(c, sound), Sounds.attrs)
            })
        }
        return id
    }

    private fun builder(c: Context, ch: String): android.app.Notification.Builder {
        @Suppress("DEPRECATION")
        val b = if (Build.VERSION.SDK_INT >= 26) android.app.Notification.Builder(c, ch)
                else android.app.Notification.Builder(c).apply { setSound(Sounds.uri(c, Store.sound(c))) }
        val open = PendingIntent.getActivity(c, 3,
            Intent(c, HomeActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return b.setSmallIcon(R.drawable.ic_notif).setLargeIcon(Icons.logo(c)).setColor(0xFFD9B45F.toInt()).setContentIntent(open).setAutoCancel(true)
    }

    private fun canNotify(c: Context) = Build.VERSION.SDK_INT < 33 ||
        c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    /** أزرار التسجيل السريع «صلّيت 1 / 10 / 15 / 100» — أندرويد يسمح بثلاثة أزرار عادية فقط، فنستعمل تخطيطًا مخصصًا */
    private fun withButtons(c: Context, b: android.app.Notification.Builder, title: String, text: String, id: Int): android.app.Notification.Builder {
        fun views(layout: Int) = android.widget.RemoteViews(c.packageName, layout).apply {
            setTextViewText(R.id.n_title, title)
            if (layout == R.layout.notif_big) setTextViewText(R.id.n_text, text)
            listOf(R.id.b1 to 1, R.id.b10 to 10, R.id.b15 to 15, R.id.b100 to 100).forEach { (v, n) ->
                setOnClickPendingIntent(v, PendingIntent.getBroadcast(c, id * 1000 + n,
                    Intent(c, AlarmReceiver::class.java).setAction(ACTION_ADD).putExtra("n", n).putExtra("id", id)
                        .setData(android.net.Uri.parse("salawat://add/$id/$n")),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            }
        }
        return b.setContentTitle(title).setContentText(text)
            .setStyle(android.app.Notification.DecoratedCustomViewStyle())
            .setCustomContentView(views(R.layout.notif_small))
            .setCustomBigContentView(views(R.layout.notif_big))
    }

    fun scheduleSunnah(c: Context) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val p = pi(c, ACTION_SUNNAH, 18)
        val m = Store.sunnahAt(c)
        if (m < 0) { am.cancel(p); return }
        val t = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, m / 60); set(Calendar.MINUTE, m % 60)
            set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
            if (timeInMillis <= System.currentTimeMillis() + 1000) add(Calendar.DAY_OF_YEAR, 1)
        }
        at(am, t.timeInMillis, p)
    }

    fun sunnahDoneIntent(c: Context, id: String): PendingIntent = PendingIntent.getBroadcast(
        c, 19, Intent(c, AlarmReceiver::class.java).setAction(ACTION_SN_DONE).putExtra("sid", id)
            .setData(android.net.Uri.parse("salawat://sunnah/$id")),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    /** تذكير بسنن اليوم، وزر «عملتُ بها» للأولى منها */
    fun sunnah(c: Context) {
        if (!canNotify(c)) return
        val list = Store.sunnahs(c).take(Store.sunnahPer(c))
        if (list.isEmpty()) return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val ch = channel(c, nm, "sunnah", "تذكير سنّة اليوم")
        val open = PendingIntent.getActivity(c, 32,
            Intent(c, HomeActivity::class.java).putExtra("open", "sunan").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val big = list.joinToString("\n\n") { "• ${it.title}\n${it.how}" }
        @Suppress("DEPRECATION")
        val done = android.app.Notification.Action.Builder(R.drawable.ic_notif, "عملتُ بالأولى ✓", sunnahDoneIntent(c, list[0].id)).build()
        val b = builder(c, ch).setContentTitle("🌿 سنّة اليوم").setContentText(list.joinToString(" · ") { it.title })
            .setStyle(android.app.Notification.BigTextStyle().bigText(big))
            .setContentIntent(open).addAction(done)
        nm.notify(SUNNAH_ID, b.build())
    }

    fun nudge(c: Context) {
        if (!canNotify(c)) return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val ch = channel(c, nm, "nudge", "التذكير المتكرر")
        val s = Store.streak(c)
        val title = NUDGE_LINES.random()
        val text = buildString {
            append("صلّيت اليوم ${s.today} مرة")
            Store.niyyaToday(c).takeIf { it.isNotEmpty() }?.let { append(" · نيتك: ").append(it) }
        }
        val b = withButtons(c, builder(c, ch), title, text, NUDGE_ID)
        nm.notify(NUDGE_ID, b.build())
    }

    fun notify(c: Context) {
        if (!canNotify(c)) return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) nm.deleteNotificationChannel("daily") // قناة الإصدارات السابقة
        val ch = channel(c, nm, "reminder", "التذكير اليومي")
        val s = Store.streak(c); val thr = Store.threshold(c)
        val friday = Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY
        val hadith = HADITH.random()
        val (title, body) = when {
            s.todayOk -> "ما شاء الله! صلّيت اليوم ${s.today} مرة ✓" to "زِد من الصلاة على الحبيب ﷺ — $hadith"
            s.current > 0 -> "🔥 سلسلتك ${s.current} ${daysWord(s.current)} بانتظارك" to
                "باقٍ ${thr - s.today} صلاة لتحافظ عليها اليوم. $hadith"
            friday -> "🌙 يوم الجمعة — أكثِروا من الصلاة عليه ﷺ" to hadith
            else -> "صلِّ على الحبيب ﷺ" to "$hadith — ابدأ سلسلتك اليوم"
        }
        val niyya = if (Store.niyyaDaily(c)) listOf(Store.niyyaToday(c)).filter { it.isNotEmpty() } else Store.niyyat(c)
        val text = if (niyya.isEmpty()) body else "$body\nنيتك: ${niyya.joinToString(" · ")}"
        nm.notify(1, withButtons(c, builder(c, ch), title, text, 1).build())
    }
}

class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, intent: Intent) {
        when (intent.action) {
            Reminder.ACTION_REMIND -> Reminder.notify(c)
            Reminder.ACTION_MIDNIGHT -> {}
            Reminder.ACTION_NUDGE -> { Reminder.nudge(c) }
            Reminder.ACTION_FEED -> { Reminder.feed(c) }
            Reminder.ACTION_FRIDAY -> { Reminder.friday(c) }
            Reminder.ACTION_SUNNAH -> { Reminder.sunnah(c) }
            Reminder.ACTION_SN_DONE -> {
                Store.addSunnahDone(c, intent.getStringExtra("sid") ?: "")
                (c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(Reminder.SUNNAH_ID)
                HomeActivity.current?.pullPending()
                android.widget.Toast.makeText(c, "تقبّل الله ✓ حُسبت السنّة", android.widget.Toast.LENGTH_SHORT).show()
            }
            Reminder.ACTION_ADD -> {
                val n = intent.getIntExtra("n", 0)
                if (n > 0) Store.addPending(c, n)
                val nid = intent.getIntExtra("id", Reminder.NUDGE_ID)
                if (nid != Reminder.QUICK_ID) (c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(nid)
                HomeActivity.current?.pullPending()
                android.widget.Toast.makeText(c, "تقبّل الله ✓ أُضيف $n", android.widget.Toast.LENGTH_SHORT).show()
            }
        }
        StreakWidget.updateAll(c)
        Reminder.schedule(c)
        // فحص التحديث في الخلفية (مرة كل 6 ساعات على الأكثر)
        val pr = goAsync()
        Thread { try { Updater.backgroundCheck(c) } finally { pr.finish() } }.start()
    }
}
