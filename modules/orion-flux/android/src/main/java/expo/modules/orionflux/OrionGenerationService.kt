package expo.modules.orionflux

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager

/** Keeps the app process and CPU awake while a user-requested local generation is active. */
class OrionGenerationService : Service() {
  private val activeKinds = mutableMapOf<String, Int>()
  private var wakeLock: PowerManager.WakeLock? = null

  override fun onCreate() {
    super.onCreate()
    instance = this
    createNotificationChannels(this)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action != ACTION_START) {
      stopSelf(startId)
      return START_NOT_STICKY
    }

    val kind = intent.getStringExtra(EXTRA_KIND)?.takeIf(::isSupportedKind)
      ?: run {
        stopSelf(startId)
        return START_NOT_STICKY
      }
    activeKinds[kind] = (activeKinds[kind] ?: 0) + 1
    acquireWakeLock()
    val notification = buildOngoingNotification(this, activeKinds.keys)
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(
        ONGOING_NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE,
      )
    } else {
      startForeground(ONGOING_NOTIFICATION_ID, notification)
    }
    return START_NOT_STICKY
  }

  private fun acquireWakeLock() {
    val lock = wakeLock ?: (getSystemService(POWER_SERVICE) as PowerManager)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "$packageName:orion-local-generation")
      .also { wakeLock = it }
    if (!lock.isHeld) {
      // A cap prevents a wedged inference from holding the CPU awake indefinitely.
      lock.acquire(MAX_WAKE_LOCK_MILLIS)
    }
  }

  private fun finish(kind: String, succeeded: Boolean) {
    Handler(Looper.getMainLooper()).post {
      if (succeeded) showCompletionNotification(this, kind)
      val count = activeKinds[kind] ?: 0
      if (count <= 1) activeKinds.remove(kind) else activeKinds[kind] = count - 1
      if (activeKinds.isEmpty()) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
          stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
          @Suppress("DEPRECATION")
          stopForeground(true)
        }
        stopSelf()
      } else {
        val updated = buildOngoingNotification(this, activeKinds.keys)
        if (Build.VERSION.SDK_INT >= 34) {
          startForeground(
            ONGOING_NOTIFICATION_ID,
            updated,
            ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE,
          )
        } else {
          startForeground(ONGOING_NOTIFICATION_ID, updated)
        }
      }
    }
  }

  override fun onDestroy() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
    activeKinds.clear()
    if (instance === this) instance = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  companion object {
    private const val ACTION_START = "expo.modules.orionflux.action.START_GENERATION"
    private const val EXTRA_KIND = "generation_kind"
    private const val CHANNEL_ONGOING = "orionort_generation_active"
    private const val CHANNEL_COMPLETE = "orionort_generation_complete"
    private const val ONGOING_NOTIFICATION_ID = 7401
    private const val MAX_WAKE_LOCK_MILLIS = 2L * 60L * 60L * 1000L

    @Volatile
    private var instance: OrionGenerationService? = null

    fun isRunning(): Boolean = instance != null

    fun start(context: Context, kind: String) {
      require(isSupportedKind(kind)) { "Tipo di generazione non supportato." }
      val intent = Intent(context, OrionGenerationService::class.java)
        .setAction(ACTION_START)
        .putExtra(EXTRA_KIND, kind)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }

    fun finish(context: Context, kind: String, succeeded: Boolean) {
      if (!isSupportedKind(kind)) return
      val current = instance
      if (current != null) {
        current.finish(kind, succeeded)
      } else if (succeeded) {
        // The process can still deliver completion if the service was stopped independently.
        showCompletionNotification(context, kind)
      }
      if (current == null) context.stopService(Intent(context, OrionGenerationService::class.java))
    }

    private fun isSupportedKind(kind: String): Boolean = kind == "chat" || kind == "image"

    private fun createNotificationChannels(context: Context) {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      manager.createNotificationChannel(
        NotificationChannel(
          CHANNEL_ONGOING,
          "Generazioni locali in corso",
          NotificationManager.IMPORTANCE_LOW,
        ).apply { description = "Mostra quando OrionORT sta generando contenuti sul dispositivo." },
      )
      manager.createNotificationChannel(
        NotificationChannel(
          CHANNEL_COMPLETE,
          "Generazioni completate",
          NotificationManager.IMPORTANCE_DEFAULT,
        ).apply { description = "Avvisa quando una generazione locale è terminata." },
      )
    }

    private fun notificationBuilder(context: Context, channel: String): Notification.Builder =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Notification.Builder(context, channel)
      } else {
        @Suppress("DEPRECATION")
        Notification.Builder(context)
      }

    private fun buildOngoingNotification(
      context: Context,
      activeKinds: Set<String>,
    ): Notification {
      val text = when {
        activeKinds.contains("chat") && activeKinds.contains("image") ->
          "Generazioni locali di chat e immagini in corso."
        activeKinds.contains("image") -> "Generazione locale dell’immagine in corso."
        else -> "Generazione locale del messaggio in corso."
      }
      return notificationBuilder(context, CHANNEL_ONGOING)
        .setSmallIcon(android.R.drawable.stat_sys_download)
        .setContentTitle("ORIONORT · attività locale")
        .setContentText(text)
        .setCategory(Notification.CATEGORY_PROGRESS)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setShowWhen(false)
        .setContentIntent(appPendingIntent(context, ONGOING_NOTIFICATION_ID))
        .build()
    }

    private fun showCompletionNotification(context: Context, kind: String) {
      createNotificationChannels(context)
      val message = if (kind == "image") "immagine generata!🔔" else "messaggio generato!🔔"
      val notificationId = (System.currentTimeMillis() % Int.MAX_VALUE).toInt()
      val notification = notificationBuilder(context, CHANNEL_COMPLETE)
        .setSmallIcon(android.R.drawable.stat_sys_download_done)
        .setContentTitle("ORIONORT")
        .setContentText(message)
        .setAutoCancel(true)
        .setCategory(Notification.CATEGORY_STATUS)
        .setContentIntent(appPendingIntent(context, notificationId))
        .build()
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      manager.notify(notificationId, notification)
    }

    private fun appPendingIntent(context: Context, requestCode: Int): PendingIntent? {
      val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
        ?: return null
      val flags = PendingIntent.FLAG_UPDATE_CURRENT or
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
      return PendingIntent.getActivity(context, requestCode, launchIntent, flags)
    }
  }
}
