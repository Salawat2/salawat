package com.salawat.habib

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject

/** يعرض ملفات الموقع نفسها من داخل التطبيق (دون إنترنت)، ويربطها بالويدجت والتذكير */
class HomeActivity : Activity() {

    private lateinit var web: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingSave: String? = null
    private var pendingFeed = -1
    private var loaded = false

    companion object {
        var current: HomeActivity? = null
        var live: HomeActivity? = null
        private const val PICK_FILE = 7
        private const val SAVE_FILE = 8
        private const val HOST = "https://appassets.androidplatform.net/assets/www/index.html"
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        // شاشة البداية: الشعار بألوان الثيم الذي اختاره المستخدم
        val tid = runCatching { Store.themeId(this) }.getOrDefault("1")
        val pal = Themes.of(tid)
        splashStyle(tid).let { if (it != 0) setTheme(it) }
        super.onCreate(savedInstanceState)
        live = this
        applySplashTheme(tid)
        window.statusBarColor = pal.i(pal.bg)
        window.navigationBarColor = pal.i(pal.bg)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this).apply {
            setBackgroundColor(pal.i(pal.bg))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.textZoom = 100
            settings.mediaPlaybackRequiresUserGesture = false // ليتكرر صوت «استمع وردّد» تلقائيًا
            settings.userAgentString = settings.userAgentString + " SalawatApp"
            addJavascriptInterface(Bridge(), "AndroidBridge")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? =
                    if (r.url.toString().startsWith(SiraFiles.PREFIX)) SiraFiles.serve(this@HomeActivity, r) else loader.shouldInterceptRequest(r.url)

                override fun onPageFinished(v: WebView, url: String) { loaded = true; flushFeed(); flushOpen(); hideSplash() }

                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                    if (r.url.host == "appassets.androidplatform.net") return false
                    startActivity(Intent(Intent.ACTION_VIEW, r.url)); return true
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                    fileCallback?.onReceiveValue(null); fileCallback = cb
                    val i = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                    return try { startActivityForResult(i, PICK_FILE); true } catch (e: Exception) { fileCallback = null; false }
                }
            }
        }
        // فوق الصفحة: الشعار بلون الثيم حتى تكتمل
        splash = android.widget.FrameLayout(this).apply {
            setBackgroundColor(pal.i(pal.bg))
            val d = resources.displayMetrics.density
            addView(android.widget.ImageView(this@HomeActivity).apply {
                setImageResource(R.drawable.ic_fg); setColorFilter(pal.i(pal.gold))
            }, android.widget.FrameLayout.LayoutParams((200 * d).toInt(), (200 * d).toInt(), android.view.Gravity.CENTER))
        }
        setContentView(android.widget.FrameLayout(this).apply {
            addView(web); addView(splash)
        })
        splash?.postDelayed({ hideSplash() }, 6000)
        pendingFeed = intent?.getIntExtra("feed", -1) ?: -1
        if (savedInstanceState == null) web.loadUrl(HOST) else web.restoreState(savedInstanceState)

        Reminder.schedule(this)
        askNotificationPermission()
        Updater.check(this, manual = intent?.getBooleanExtra("update", false) == true)
        pendingOpen = intent?.getStringExtra("open")
    }

    private var splash: android.view.View? = null
    private fun hideSplash() {
        val v = splash ?: return; splash = null
        v.postDelayed({ v.animate().alpha(0f).setDuration(350).withEndAction { (v.parent as? android.view.ViewGroup)?.removeView(v) }.start() }, 250)
    }
    private fun splashStyle(id: String) = resources.getIdentifier("Splash$id", "style", packageName)
    /** على أندرويد 13 فأحدث: يتذكر النظام شاشة البداية بلون الثيم للمرة القادمة */
    fun applySplashTheme(id: String) {
        if (Build.VERSION.SDK_INT >= 33) runCatching { val st = splashStyle(id); if (st != 0) splashScreen.setSplashScreenTheme(st) }
    }

    private fun askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && !Store.askedNotif(this) &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            Store.setAskedNotif(this)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        }
    }

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i); setIntent(i)
        pendingFeed = i.getIntExtra("feed", -1); if (loaded) flushFeed()
        if (i.getBooleanExtra("update", false)) Updater.check(this, manual = true)
        pendingOpen = i.getStringExtra("open"); if (loaded) flushOpen()
    }

    /** فتح قسم معيّن من الويدجت (مثل النوايا) */
    private var pendingOpen: String? = null
    private fun flushOpen() {
        val o = pendingOpen ?: return; pendingOpen = null
        web.evaluateJavascript("window.openPart && openPart(${JSONObject.quote(o)})", null)
    }

    /** فتح النفحة التي ضغطها من الإشعار */
    private fun flushFeed() {
        if (pendingFeed < 0) return
        val i = pendingFeed; pendingFeed = -1
        web.evaluateJavascript("window.openFeedItem && openFeedItem($i)", null)
    }

    fun pullPending() = runOnUiThread { web.evaluateJavascript("window.pullPending && pullPending()", null) }

    fun js(code: String) = runOnUiThread { web.evaluateJavascript(code, null) }
    override fun onDestroy() { if (live === this) live = null; AudioService.stop(this); super.onDestroy() }
    override fun onResume() { super.onResume(); current = this; pullPending() }
    override fun onPause() { super.onPause(); if (current === this) current = null; StreakWidget.updateAll(this) }
    override fun onStop() { super.onStop(); if (!isChangingConfigurations) Icons.apply(this) }
    override fun onSaveInstanceState(out: Bundle) { super.onSaveInstanceState(out); web.saveState(out) }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // الصفحة تغلق النافذة المفتوحة أو تعود للرئيسية؛ وإلا يُغلق التطبيق
        web.evaluateJavascript("window.onNativeBack ? onNativeBack() : false") { handled ->
            @Suppress("DEPRECATION")
            if (handled != "true") super.onBackPressed()
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        @Suppress("DEPRECATION")
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == SAVE_FILE) {
            val uri = data?.data; val text = pendingSave; pendingSave = null
            val ok = resultCode == RESULT_OK && uri != null && text != null && try {
                contentResolver.openOutputStream(uri, "wt")?.use { it.write(text.toByteArray()) }; true
            } catch (e: Exception) { false }
            web.evaluateJavascript("window.onBackupSaved && onBackupSaved($ok)", null)
        }
        if (requestCode == PICK_FILE) {
            val uri = data?.data
            fileCallback?.onReceiveValue(if (resultCode == RESULT_OK && uri != null) arrayOf(uri) else null)
            fileCallback = null
        }
    }

    /** ما تستطيع الصفحة طلبه من أندرويد */
    inner class Bridge {
        private val ctx get() = this@HomeActivity

        @JavascriptInterface
        fun sync(json: String) {
            Store.sync(ctx, json); StreakWidget.updateAll(ctx); Reminder.quick(ctx); Reminder.scheduleSunnah(ctx)
            val id = Store.themeId(ctx)
            runOnUiThread { applySplashTheme(id); val p = Themes.of(id); window.statusBarColor = p.i(p.bg); window.navigationBarColor = p.i(p.bg) }
        }

        @JavascriptInterface
        fun getExtras(): String = JSONObject().put("quick", Store.quickOn(ctx)).put("friday", Store.fridayOn(ctx)).toString()

        @JavascriptInterface
        fun dlList(): String = SiraFiles.list(ctx)

        @JavascriptInterface
        fun dlKey(url: String): String = SiraFiles.key(url)

        @JavascriptInterface
        fun dlStart(url: String) = SiraFiles.start(ctx, url) { st, got, total ->
            web.evaluateJavascript("window.dlNativeEv && dlNativeEv(${JSONObject.quote(url)},${JSONObject.quote(st)},$got,$total)", null)
        }

        @JavascriptInterface
        fun dlStart2(url: String, alts: String) = SiraFiles.start(ctx, url, alts.split("\n").filter { it.isNotBlank() }) { st, got, total ->
            web.evaluateJavascript("window.dlNativeEv && dlNativeEv(${JSONObject.quote(url)},${JSONObject.quote(st)},$got,$total)", null)
        }

        @JavascriptInterface
        fun dlStop() = SiraFiles.stop()

        @JavascriptInterface
        fun dlCancel(url: String) { SiraFiles.stop(); Thread { Thread.sleep(600); SiraFiles.deletePart(ctx, url) }.start() }

        @JavascriptInterface
        fun dlDeleteAll() { SiraFiles.stop(); SiraFiles.deleteAll(ctx) }

        @JavascriptInterface
        fun audioState(title: String, sub: String, playing: Boolean, active: Boolean) {
            if (active) AudioService.update(ctx, title, sub, playing) else AudioService.stop(ctx)
        }

        @JavascriptInterface
        fun keepScreen(on: Boolean) = runOnUiThread {
            if (on) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            else window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }

        @JavascriptInterface
        fun setQuick(on: Boolean) { Store.setQuick(ctx, on); Reminder.quick(ctx) }

        @JavascriptInterface
        fun setFriday(on: Boolean) { Store.setFriday(ctx, on); Reminder.scheduleFriday(ctx) }

        @JavascriptInterface
        fun takePending(): String = Store.takePending(ctx)

        @JavascriptInterface
        fun takeSunnah(): String = Store.takeSunnah(ctx)

        @JavascriptInterface
        fun setIcon(theme: String) = Icons.request(ctx, theme)

        @JavascriptInterface
        fun getReminder(): String = JSONObject()
            .put("on", Store.reminderOn(ctx)).put("h", Store.reminderH(ctx)).put("m", Store.reminderM(ctx)).toString()

        @JavascriptInterface
        fun setReminder(on: Boolean, h: Int, m: Int) {
            Store.setReminder(ctx, on, h, m)
            Reminder.schedule(ctx)
            if (on && Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread { requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1) }
            }
        }

        @JavascriptInterface
        fun share(text: String) = runOnUiThread {
            val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
            startActivity(Intent.createChooser(i, "مشاركة"))
        }

        @JavascriptInterface
        fun shareImage(b64: String, text: String) = runOnUiThread {
            try {
                val dir = java.io.File(cacheDir, "share").apply { mkdirs() }
                val f = java.io.File(dir, "faida.png")
                f.writeBytes(android.util.Base64.decode(b64, android.util.Base64.DEFAULT))
                val uri = androidx.core.content.FileProvider.getUriForFile(ctx, "com.salawat.habib.share", f)
                val i = Intent(Intent.ACTION_SEND).setType("image/png")
                    .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                startActivity(Intent.createChooser(i, "مشاركة"))
            } catch (e: Exception) { share(text) }
        }

        // مقطع الفيديو يصل على دفعات (base64) ثم يُشارَك أو يُحفظ في المعرض
        private var vid: java.io.File? = null

        @JavascriptInterface
        fun vidBegin(name: String) {
            val dir = java.io.File(cacheDir, "share").apply { mkdirs() }
            dir.listFiles()?.filter { it.name.startsWith("salawat-sira-") }?.forEach { it.delete() }
            vid = java.io.File(dir, name.replace(Regex("[^A-Za-z0-9._-]"), "_")).apply { writeBytes(ByteArray(0)) }
        }

        @JavascriptInterface
        fun vidChunk(b64: String) { vid?.appendBytes(android.util.Base64.decode(b64, android.util.Base64.DEFAULT)) }

        @JavascriptInterface
        fun vidDone(mime: String, action: String, text: String): String {
            val f = vid ?: return "no"
            val type = if (mime.isBlank()) "video/mp4" else mime
            if (action == "save") return try {
                if (android.os.Build.VERSION.SDK_INT >= 29) {
                    val cv = android.content.ContentValues().apply {
                        put(android.provider.MediaStore.Video.Media.DISPLAY_NAME, f.name)
                        put(android.provider.MediaStore.Video.Media.MIME_TYPE, type)
                        put(android.provider.MediaStore.Video.Media.RELATIVE_PATH, "Movies/صلوات")
                    }
                    val uri = contentResolver.insert(android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI, cv) ?: return "no"
                    contentResolver.openOutputStream(uri)?.use { o -> f.inputStream().use { it.copyTo(o) } }
                    "ok"
                } else {
                    val dir = java.io.File(getExternalFilesDir(android.os.Environment.DIRECTORY_MOVIES), "صلوات").apply { mkdirs() }
                    f.copyTo(java.io.File(dir, f.name), true); "ok"
                }
            } catch (e: Exception) { "no" }
            runOnUiThread {
                try {
                    val uri = androidx.core.content.FileProvider.getUriForFile(ctx, "com.salawat.habib.share", f)
                    val i = Intent(Intent.ACTION_SEND).setType(type)
                        .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    startActivity(Intent.createChooser(i, "مشاركة المقطع"))
                } catch (_: Exception) {}
            }
            return "ok"
        }

        @JavascriptInterface
        fun getSounds(): String = JSONObject()
            .put("available", org.json.JSONArray(Sounds.available(ctx)))
            .put("current", Store.sound(ctx)).toString()

        @JavascriptInterface
        fun setSound(id: String) { if (id in Sounds.ALL) { Store.setSound(ctx, id); Sounds.play(ctx, id) } }

        @JavascriptInterface
        fun testSound() = Sounds.play(ctx, Store.sound(ctx))

        @JavascriptInterface
        fun getNudge(): String = JSONObject().put("on", Store.nudgeOn(ctx)).put("every", Store.nudgeEvery(ctx))
            .put("fh", Store.nudgeFrom(ctx) / 60).put("fm", Store.nudgeFrom(ctx) % 60)
            .put("th", Store.nudgeTo(ctx) / 60).put("tm", Store.nudgeTo(ctx) % 60).toString()

        @JavascriptInterface
        fun setNudge(on: Boolean, every: Int, fh: Int, fm: Int, th: Int, tm: Int) {
            Store.setNudge(ctx, on, every, fh * 60 + fm, th * 60 + tm)
            Reminder.scheduleNudge(ctx)
        }

        @JavascriptInterface
        fun getFeed(): String = JSONObject().put("on", Store.feedOn(ctx)).put("per", Store.feedPer(ctx)).toString()

        @JavascriptInterface
        fun setFeed(on: Boolean, per: Int) { Store.setFeed(ctx, on, per); Reminder.scheduleFeed(ctx) }

        @JavascriptInterface
        fun setFeedItems(json: String) { Store.setFeedItems(ctx, json) }

        @JavascriptInterface
        fun appVersion(): String = Updater.versionName(ctx)

        @JavascriptInterface
        fun checkUpdate() = runOnUiThread {
            Updater.check(ctx, manual = true) { msg ->
                web.evaluateJavascript("window.onUpdateStatus && onUpdateStatus(${JSONObject.quote(msg)})", null)
            }
        }

        @JavascriptInterface
        fun getState(): String = Store.fullState(ctx)

        @JavascriptInterface
        fun saveFile(name: String, text: String) = runOnUiThread {
            pendingSave = text
            val i = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/json").putExtra(Intent.EXTRA_TITLE, name)
            @Suppress("DEPRECATION")
            startActivityForResult(i, SAVE_FILE)
        }

        @JavascriptInterface
        fun vibrate(big: Boolean) = StreakWidget.vibrate(ctx, big)

        // إشعار هادئ في شريط الجوال: الأوسمة والمحطات، بلا صوت ولا اهتزاز
        @JavascriptInterface
        fun notify(title: String, text: String) {
            if (Build.VERSION.SDK_INT >= 33 && ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
            val nm = ctx.getSystemService(android.content.Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
            if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(android.app.NotificationChannel("notes", "الأوسمة والمحطات", android.app.NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(true) })
            val open = android.app.PendingIntent.getActivity(ctx, 41,
                Intent(ctx, HomeActivity::class.java).putExtra("notes", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
                android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE)
            @Suppress("DEPRECATION")
            val b = if (Build.VERSION.SDK_INT >= 26) android.app.Notification.Builder(ctx, "notes") else android.app.Notification.Builder(ctx)
            b.setSmallIcon(R.drawable.ic_notif).setLargeIcon(Icons.logo(ctx)).setColor(0xFFD9B45F.toInt()).setContentTitle(title).setContentText(text)
                .setContentIntent(open).setAutoCancel(true).setOnlyAlertOnce(true)
                .setStyle(android.app.Notification.BigTextStyle().bigText(text))
            @Suppress("DEPRECATION")
            b.addAction(android.app.Notification.Action.Builder(R.drawable.ic_notif, "افتح", open).build())
            nm.notify(7000 + (System.currentTimeMillis() % 1000).toInt(), b.build())
        }
    }
}
