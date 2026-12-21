package com.salawat.habib

import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Build
import android.os.Environment
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * التحديث التلقائي: يقرأ version.json من آخر إصدار على GitHub،
 * وإن كان أحدث من المثبّت يعرض التحديث، ثم ينزّل الملف ويفتح شاشة التثبيت.
 */
object Updater {
    // الرابط الجديد (منظمة Salawat2) أولًا، والقديم احتياطًا حتى يكتمل النقل
    private val BASES = listOf(
        "https://github.com/salawat2/salawat/releases/latest/download/",
        "https://github.com/aseelstoreps-spec/salawat/releases/latest/download/")
    @Volatile private var BASE = BASES[0]

    /** يقرأ version.json من أول رابط يعمل، ويحفظه لتنزيل الملف منه */
    private fun fetchVersion(): JSONObject {
        var last: Exception? = null
        for (b in BASES) try {
            val con = URL(b + "version.json").openConnection() as HttpURLConnection
            con.connectTimeout = 10_000; con.readTimeout = 10_000; con.instanceFollowRedirects = true
            val o = JSONObject(con.inputStream.bufferedReader().use { it.readText() })
            BASE = b; return o
        } catch (e: Exception) { last = e }
        throw last ?: Exception("no update source")
    }

    /** عدّاد بلا هوية: مرة في اليوم يجلب ملفًا صغيرًا من GitHub، فيزيد عدد تنزيله واحدًا.
     *  لا يُرسَل اسم ولا رقم جهاز ولا أي بيانات؛ الفرق اليومي في العدد = المستعملون في ذلك اليوم */
    fun dailyPing(c: Context) {
        val p = c.getSharedPreferences("salawat", Context.MODE_PRIVATE)
        val day = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
        if (p.getString("ping_day", "") == day) return
        Thread {
            try {
                val con = URL("https://github.com/salawat2/salawat/releases/download/ping/day.txt").openConnection() as HttpURLConnection
                con.connectTimeout = 10_000; con.readTimeout = 10_000; con.instanceFollowRedirects = true
                con.inputStream.use { it.readBytes() }
                p.edit().putString("ping_day", day).apply()
            } catch (_: Exception) {}
        }.start()
    }

    fun installedCode(c: Context): Long {
        val pi = c.packageManager.getPackageInfo(c.packageName, 0)
        @Suppress("DEPRECATION")
        return if (Build.VERSION.SDK_INT >= 28) pi.longVersionCode else pi.versionCode.toLong()
    }

    fun versionName(c: Context): String = c.packageManager.getPackageInfo(c.packageName, 0).versionName ?: ""

    /** manual: من زر الإعدادات (يُبلغ بالنتيجة دائمًا). التلقائي: مرة كل 3 ساعات على الأكثر */
    fun check(a: Activity, manual: Boolean, report: (String) -> Unit = {}) {
        if (!manual && System.currentTimeMillis() - Store.lastUpdateCheck(a) < 3 * 3600_000L) return
        Thread {
            try {
                val o = fetchVersion()
                Store.setLastUpdateCheck(a)
                val code = o.getLong("code")
                a.runOnUiThread {
                    if (code > installedCode(a)) ask(a, code, o.optString("notes"))
                    else if (manual) report("✓ عندك أحدث إصدار")
                }
            } catch (e: Exception) {
                if (manual) a.runOnUiThread { report("تعذّر التحقق — تأكد من الاتصال بالإنترنت") }
            }
        }.start()
    }

    /** فحص في الخلفية (من المنبّهات، والتطبيق مغلق): إن وُجد إصدار أحدث يصل إشعار مرة واحدة لكل إصدار */
    fun backgroundCheck(c: Context) {
        val p = c.getSharedPreferences("salawat", Context.MODE_PRIVATE)
        if (System.currentTimeMillis() - p.getLong("upd_bg_at", 0) < 3 * 3600_000L) return
        p.edit().putLong("upd_bg_at", System.currentTimeMillis()).apply()
        try {
            val o = fetchVersion()
            val code = o.getLong("code")
            if (code <= installedCode(c) || p.getLong("upd_notified", 0) >= code) return
            p.edit().putLong("upd_notified", code).apply()
            notifyUpdate(c, code, o.optString("notes"))
        } catch (e: Exception) {}
    }

    fun notifyUpdate(c: Context, code: Long, notes: String) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(android.app.NotificationChannel("updates", "تحديثات التطبيق", android.app.NotificationManager.IMPORTANCE_DEFAULT))
        val open = android.app.PendingIntent.getActivity(c, 40,
            Intent(c, MainActivity::class.java).putExtra("update", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE)
        @Suppress("DEPRECATION")
        val b = if (Build.VERSION.SDK_INT >= 26) android.app.Notification.Builder(c, "updates") else android.app.Notification.Builder(c)
        val text = if (notes.isNotBlank()) notes else "اضغط لتحديث التطبيق — بياناتك تبقى كما هي"
        b.setSmallIcon(R.drawable.ic_notif).setColor(0xFFD9B45F.toInt())
            .setContentTitle("🎉 تحديث جديد لتطبيق صلوات (إصدار $code)")
            .setContentText(text).setStyle(android.app.Notification.BigTextStyle().bigText("$text\n\nاضغط هنا للتحديث."))
            .setContentIntent(open).setAutoCancel(true)
        nm.notify(6, b.build())
    }

    private fun ask(a: Activity, code: Long, notes: String) {
        if (a.isFinishing) return
        AlertDialog.Builder(a)
            .setTitle("تحديث جديد — إصدار $code")
            .setMessage((if (notes.isNotBlank()) "$notes\n\n" else "") + "بياناتك تبقى كما هي بعد التحديث.")
            .setPositiveButton("تحديث الآن") { _, _ -> download(a, code) }
            .setNegativeButton("لاحقًا", null)
            .show()
    }

    private fun download(a: Activity, code: Long) {
        val dm = a.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val name = "salawat-$code.apk"
        a.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)?.listFiles()?.forEach { it.delete() }
        val id = try {
            dm.enqueue(DownloadManager.Request(Uri.parse(BASE + "salawat.apk"))
                .setTitle("صلوات — تحديث $code")
                .setMimeType("application/vnd.android.package-archive")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalFilesDir(a, Environment.DIRECTORY_DOWNLOADS, name))
        } catch (e: Exception) { openInBrowser(a); return }

        val app = a.applicationContext
        val r = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                if (i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1) != id) return
                try { app.unregisterReceiver(this) } catch (e: Exception) {}
                val uri = dm.getUriForDownloadedFile(id) ?: run { openInBrowser(app); return }
                val install = Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                try { app.startActivity(install) } catch (e: Exception) { openInBrowser(app) }
            }
        }
        val f = IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
        if (Build.VERSION.SDK_INT >= 33) app.registerReceiver(r, f, Context.RECEIVER_EXPORTED) else app.registerReceiver(r, f)
        android.widget.Toast.makeText(a, "جارٍ تنزيل التحديث… ستظهر شاشة التثبيت عند اكتماله", android.widget.Toast.LENGTH_LONG).show()
    }

    private fun openInBrowser(c: Context) = try {
        c.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(BASE + "salawat.apk")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (e: Exception) {}
}
