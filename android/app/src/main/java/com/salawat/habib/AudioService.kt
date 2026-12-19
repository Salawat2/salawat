package com.salawat.habib

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

/** يُبقي تسجيلات السيرة تعمل في الخلفية وحين تنطفئ الشاشة، بإشعار فيه إيقاف وتشغيل */
class AudioService : Service() {
    private var wake: PowerManager.WakeLock? = null

    companion object {
        private const val CH = "sira_audio"
        private const val ID = 4401
        const val TOGGLE = "com.salawat.habib.AUDIO_TOGGLE"
        const val STOP = "com.salawat.habib.AUDIO_STOP"

        fun update(c: Context, title: String, sub: String, playing: Boolean) {
            val i = Intent(c, AudioService::class.java).putExtra("t", title).putExtra("s", sub).putExtra("p", playing)
            try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i) else c.startService(i) } catch (_: Exception) {}
        }
        fun stop(c: Context) { try { c.stopService(Intent(c, AudioService::class.java)) } catch (_: Exception) {} }
    }

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        when (i?.action) {
            TOGGLE -> { MainActivity.live?.js("typeof auToggle==='function' && auToggle()"); return START_NOT_STICKY }
            STOP -> { MainActivity.live?.js("typeof AU!=='undefined' && (window.auNoNative=1, AU.pause())"); stopSelf(); return START_NOT_STICKY }
        }
        val playing = i?.getBooleanExtra("p", true) ?: true
        val n = build(i?.getStringExtra("t") ?: "سيرة النبي ﷺ", i?.getStringExtra("s") ?: "", playing)
        if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK) else startForeground(ID, n)
        if (playing) {
            if (wake == null) wake = (getSystemService(POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "salawat:audio").apply { setReferenceCounted(false) }
            wake?.acquire(4 * 60 * 60 * 1000L)
        } else wake?.let { if (it.isHeld) it.release() }
        return START_NOT_STICKY
    }

    private fun build(title: String, sub: String, playing: Boolean): Notification {
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(NotificationChannel(CH, "تشغيل السيرة", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false); setSound(null, null) })
        val fl = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), fl)
        val tog = PendingIntent.getService(this, 1, Intent(this, AudioService::class.java).setAction(TOGGLE), fl)
        val stp = PendingIntent.getService(this, 2, Intent(this, AudioService::class.java).setAction(STOP), fl)
        val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CH) else @Suppress("DEPRECATION") Notification.Builder(this)
        @Suppress("DEPRECATION")
        return b.setSmallIcon(R.drawable.ic_notif).setColor(0xFFD9B45F.toInt()).setContentTitle(title).setContentText(sub)
            .setContentIntent(open).setOngoing(playing).setShowWhen(false).setOnlyAlertOnce(true)
            .addAction(Notification.Action.Builder(null, if (playing) "⏸ إيقاف مؤقت" else "▶ تشغيل", tog).build())
            .addAction(Notification.Action.Builder(null, "✕ إغلاق", stp).build())
            .build()
    }

    override fun onDestroy() { wake?.let { if (it.isHeld) it.release() }; super.onDestroy() }
}
