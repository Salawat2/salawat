package com.salawat.habib

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import java.io.File
import java.io.FileInputStream
import java.io.RandomAccessFile
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** تنزيل تسجيلات السيرة إلى ذاكرة التطبيق للاستماع دون إنترنت: إيقاف مؤقت واستئناف من حيث توقف وإلغاء */
object SiraFiles {
    const val PREFIX = "https://appassets.androidplatform.net/sira/"
    @Volatile private var stopFlag = false
    @Volatile private var running = false

    private fun dir(c: Context) = File(c.filesDir, "sira").apply { mkdirs() }
    fun key(url: String): String = MessageDigest.getInstance("MD5").digest(url.toByteArray()).joinToString("") { "%02x".format(it) }
    fun has(c: Context, url: String) = File(dir(c), key(url) + ".mp3").exists()

    fun list(c: Context): String = org.json.JSONArray(dir(c).listFiles()?.filter { it.name.endsWith(".mp3") }?.map { it.name.removeSuffix(".mp3") } ?: emptyList<String>()).toString()

    fun deleteAll(c: Context) { dir(c).listFiles()?.forEach { it.delete() } }
    fun deletePart(c: Context, url: String) { File(dir(c), key(url) + ".part").delete() }

    /** يُنزّل ملفًا واحدًا في خيط مستقل، ويُبلغ الصفحة بالتقدّم عبر cb(state, got, total) */
    fun start(c: Context, url: String, alts: List<String> = emptyList(), cb: (String, Long, Long) -> Unit) {
        if (running) return
        running = true; stopFlag = false
        val main = Handler(Looper.getMainLooper())
        Thread {
            val part = File(dir(c), key(url) + ".part"); val done = File(dir(c), key(url) + ".mp3")
            var state = "error"; var got = part.length(); var total = -1L; var err = ""
            val urls = alts.ifEmpty { listOf(url) }; var lastIdx = -1  // alts: كل الروابط بالترتيب المفضّل
            val tag = File(dir(c), key(url) + ".src")
            for (attempt in 0 until 6) {
            if (stopFlag) { state = "paused"; break }
            // جرّب الروابط بالتناوب؛ الجزء المنزّل يُكمَل فقط من نفس الرابط
            val idx = if (attempt == 0) (tag.takeIf { it.exists() }?.readText()?.toIntOrNull()?.coerceIn(0, urls.size - 1) ?: 0) else (lastIdx + 1) % urls.size
            if (idx != lastIdx && lastIdx >= 0) { part.delete() }
            lastIdx = idx; try { tag.writeText(idx.toString()) } catch (_: Exception) {}
            got = part.length()
            try {
                val conn = open(URL(urls[idx]), got)
                val code = conn.responseCode
                if (code != 200 && code != 206) throw Exception("HTTP $code")
                if (code == 200) got = 0
                val len = conn.getHeaderField("Content-Length")?.toLongOrNull() ?: -1
                total = if (len > 0) len + got else -1
                RandomAccessFile(part, "rw").use { out ->
                    out.setLength(got); out.seek(got)
                    conn.inputStream.use { inp ->
                        val buf = ByteArray(64 * 1024); var last = 0L
                        while (true) {
                            if (stopFlag) { state = "paused"; break }
                            val n = inp.read(buf); if (n < 0) { state = "done"; break }
                            out.write(buf, 0, n); got += n
                            val now = System.currentTimeMillis()
                            if (now - last > 400) { last = now; val g = got; val t = total; main.post { cb("progress", g, t) } }
                        }
                    }
                }
                conn.disconnect()
                if (state == "done" && total > 0 && got < total) { state = "error"; throw Exception("انقطع عند ${got * 100 / total}%") }
                if (state == "done") { done.delete(); part.renameTo(done); tag.delete() }
            } catch (e: Exception) { state = if (stopFlag) "paused" else "error"; err = (e.javaClass.simpleName + " " + (e.message ?: "")).take(80) }
            if (state != "error") break
            // انقطع؟ أعد المحاولة تلقائيًّا وأكمل من حيث توقف
            val g0 = got; main.post { cb("retry", g0, total) }
            try { Thread.sleep(longArrayOf(2000, 4000, 8000, 15000, 25000, 30000)[attempt]) } catch (_: Exception) {}
            }
            if (state == "error") state = "error:$err"
            running = false
            val g = got; val t = total; val s = state
            main.post { cb(s, g, t) }
        }.start()
    }

    private fun open(start: URL, got: Long): HttpURLConnection {
        var u = start
        repeat(8) {
            val c = u.openConnection() as HttpURLConnection
            c.instanceFollowRedirects = false; c.connectTimeout = 30000; c.readTimeout = 90000
            c.setRequestProperty("User-Agent", "SalawatApp")
            if (got > 0) c.setRequestProperty("Range", "bytes=$got-")
            val code = c.responseCode
            if (code !in 300..399) return c
            u = URL(u, c.getHeaderField("Location")); c.disconnect()
        }
        throw Exception("too many redirects")
    }

    fun stop() { stopFlag = true }

    /** يخدم الملف المنزّل للمشغّل مع دعم التقديم والتأخير (Range) */
    fun serve(c: Context, r: WebResourceRequest): WebResourceResponse? {
        val name = r.url.lastPathSegment?.removeSuffix(".mp3") ?: return null
        val f = File(dir(c), "$name.mp3"); if (!f.exists()) return WebResourceResponse("text/plain", "utf-8", 404, "Not Found", mapOf("Access-Control-Allow-Origin" to "*"), null)
        val size = f.length()
        val head = ByteArray(12); try { FileInputStream(f).use { it.read(head) } } catch (_: Exception) {}
        val mime = if (String(head, 4, 4, Charsets.ISO_8859_1) == "ftyp") "audio/mp4" else "audio/mpeg"
        val range = r.requestHeaders.entries.firstOrNull { it.key.equals("Range", true) }?.value
        val h = mutableMapOf("Accept-Ranges" to "bytes", "Access-Control-Allow-Origin" to "*", "Content-Type" to mime)
        if (range != null && range.startsWith("bytes=")) {
            val (a, b) = range.removePrefix("bytes=").split("-").let { (it[0].toLongOrNull() ?: 0L) to (it.getOrNull(1)?.toLongOrNull() ?: (size - 1)) }
            val end = minOf(b, size - 1); val start = minOf(a, end)
            val ins = FileInputStream(f); ins.skip(start)
            val limited = object : java.io.InputStream() {
                var left = end - start + 1
                override fun read(): Int { if (left <= 0) return -1; val x = ins.read(); if (x >= 0) left--; return x }
                override fun read(bb: ByteArray, off: Int, len: Int): Int { if (left <= 0) return -1; val n = ins.read(bb, off, minOf(len.toLong(), left).toInt()); if (n > 0) left -= n; return n }
                override fun close() = ins.close()
            }
            h["Content-Range"] = "bytes $start-$end/$size"; h["Content-Length"] = (end - start + 1).toString()
            return WebResourceResponse(mime, null, 206, "Partial Content", h, limited)
        }
        h["Content-Length"] = size.toString()
        return WebResourceResponse(mime, null, 200, "OK", h, FileInputStream(f))
    }
}
