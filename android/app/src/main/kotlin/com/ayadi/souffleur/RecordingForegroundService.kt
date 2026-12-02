package com.ayadi.souffleur

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

// Service "coquille" sans logique propre : tout l'enregistrement audio réel
// se fait toujours côté Flutter (package `record`), dans le même process.
// Ce service ne fait que déclarer au système "ce process utilise le micro
// en ce moment, ne le tue pas et ne coupe pas le micro" via un foreground
// service de type microphone — nécessaire depuis Android 14 pour continuer
// à enregistrer quand l'app passe en arrière-plan ou que l'écran s'éteint.
//
// Il porte aussi le texte de la notification persistante, mis à jour en
// direct avec le dernier passage transcrit (ACTION_UPDATE) : visible sur
// l'écran verrouillé sans avoir besoin de déverrouiller le téléphone.
class RecordingForegroundService : Service() {
    companion object {
        const val ACTION_START = "com.ayadi.souffleur.action.START_RECORDING"
        const val ACTION_STOP = "com.ayadi.souffleur.action.STOP_RECORDING"
        const val ACTION_UPDATE = "com.ayadi.souffleur.action.UPDATE_NOTIFICATION"
        private const val CHANNEL_ID = "souffleur_recording"
        private const val NOTIF_ID = 4242
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
            }
            ACTION_UPDATE -> {
                updateNotification(intent.getStringExtra("text"))
            }
            else -> startInForeground(null)
        }
        // On ne redémarre pas tout seul si le système tue le process : c'est
        // Flutter (via _start()) qui relance le service au besoin.
        return START_NOT_STICKY
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(NotificationManager::class.java)
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Enregistrement de réunion",
                NotificationManager.IMPORTANCE_LOW,
            )
            channel.description = "Reste affichée tant que Souffleur enregistre."
            manager?.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(lastLine: String?): Notification {
        val hasLine = !lastLine.isNullOrBlank()
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Souffleur enregistre cette réunion")
            .setContentText(
                if (hasLine) lastLine else
                    "Transcription et audio continuent, même en arrière-plan.",
            )
            .setSmallIcon(android.R.drawable.presence_audio_online)
            .setOngoing(true)
            .setSilent(true)
            // Visible sur l'écran verrouillé sans déverrouiller (comme une
            // notif de musique) : c'est le but de cette mise à jour.
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        if (hasLine) {
            builder.setStyle(NotificationCompat.BigTextStyle().bigText(lastLine))
        }
        return builder.build()
    }

    private fun startInForeground(lastLine: String?) {
        ensureChannel()
        val notification = buildNotification(lastLine)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIF_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE,
            )
        } else {
            startForeground(NOTIF_ID, notification)
        }
    }

    private fun updateNotification(lastLine: String?) {
        ensureChannel()
        val manager = getSystemService(NotificationManager::class.java)
        manager?.notify(NOTIF_ID, buildNotification(lastLine))
    }
}
