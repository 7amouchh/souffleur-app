package com.ayadi.souffleur

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

class MainActivity : FlutterActivity() {
    private val channelName = "com.ayadi.souffleur/recording_service"
    private val notifPermissionRequestCode = 4243

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Sans ça, sur Android 13+, la notification persistante (et donc
        // tout ce qu'elle affiche sur l'écran verrouillé) reste invisible
        // même si le service tourne bien en arrière-plan.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                notifPermissionRequestCode,
            )
        }
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName)
            .setMethodCallHandler { call, result ->
                try {
                    when (call.method) {
                        "start" -> {
                            val intent = Intent(this, RecordingForegroundService::class.java)
                                .setAction(RecordingForegroundService.ACTION_START)
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                                startForegroundService(intent)
                            } else {
                                startService(intent)
                            }
                            result.success(null)
                        }
                        "stop" -> {
                            val intent = Intent(this, RecordingForegroundService::class.java)
                                .setAction(RecordingForegroundService.ACTION_STOP)
                            startService(intent)
                            result.success(null)
                        }
                        "updateNotification" -> {
                            val text = call.argument<String>("text")
                            val intent = Intent(this, RecordingForegroundService::class.java)
                                .setAction(RecordingForegroundService.ACTION_UPDATE)
                                .putExtra("text", text)
                            startService(intent)
                            result.success(null)
                        }
                        "setShowOnLockScreen" -> {
                            val enabled = call.argument<Boolean>("enabled") ?: false
                            applyLockScreenVisibility(enabled)
                            result.success(null)
                        }
                        "moveToBack" -> {
                            // Envoie l'app en arrière-plan SANS finir l'Activity (donc
                            // sans tuer le moteur Flutter ni l'enregistrement en cours) —
                            // appelé quand l'utilisateur appuie sur "retour" pendant
                            // qu'une réunion est active.
                            moveTaskToBack(true)
                            result.success(null)
                        }
                        "openFile" -> {
                            val path = call.argument<String>("path")
                            if (path == null) {
                                result.error("bad_args", "path manquant", null)
                            } else {
                                val file = File(path)
                                val uri = FileProvider.getUriForFile(
                                    this,
                                    "$packageName.fileprovider",
                                    file,
                                )
                                val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                                    setDataAndType(uri, "audio/*")
                                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                }
                                startActivity(Intent.createChooser(viewIntent, "Ouvrir avec"))
                                result.success(null)
                            }
                        }
                        else -> result.notImplemented()
                    }
                } catch (e: Exception) {
                    // Ne jamais bloquer la réunion pour ça : la capture audio
                    // Flutter continue de son côté quoi qu'il arrive ici.
                    result.error("recording_service_error", e.message, null)
                }
            }
    }

    // Affiche (ou non) l'Activity par-dessus l'écran verrouillé, sans jamais
    // déverrouiller le téléphone (comme un écran d'appel entrant) — pilotable
    // en direct depuis Dart via le réglage "Afficher sur l'écran verrouillé".
    private fun applyLockScreenVisibility(enabled: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(enabled)
            setTurnScreenOn(enabled)
        } else {
            val flags = (
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                )
            if (enabled) {
                window.addFlags(flags)
            } else {
                window.clearFlags(flags)
            }
        }
    }
}
