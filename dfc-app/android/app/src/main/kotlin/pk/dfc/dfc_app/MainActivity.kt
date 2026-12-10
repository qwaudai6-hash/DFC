package pk.dfc.dfc_app

import android.os.Build
import android.os.Bundle
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/**
 * Native DFC Android host activity with built-in 90/120/144 Hz high-refresh-rate lock.
 * Uses Android SDK Display.Mode directly (zero legacy third-party plugin dependencies,
 * fully compatible with AGP 9+ and Android 6 through Android 16+).
 */
class MainActivity : FlutterActivity() {
    private val displayChannel = "pk.dfc/display"
    private var activeRefreshHz: Int = 60

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        activeRefreshHz = enableHighestRefreshRate()
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, displayChannel)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "setHighRefreshRate" -> {
                        activeRefreshHz = enableHighestRefreshRate()
                        result.success(activeRefreshHz)
                    }
                    "getRefreshRate" -> result.success(activeRefreshHz)
                    else -> result.notImplemented()
                }
            }
    }

    private fun enableHighestRefreshRate(): Int {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return 60
        return try {
            val currentDisplay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                display
            } else {
                @Suppress("DEPRECATION")
                windowManager.defaultDisplay
            } ?: return 60

            val currentMode = currentDisplay.mode
            val supported = currentDisplay.supportedModes
            val sameRes = supported.filter {
                it.physicalWidth == currentMode.physicalWidth &&
                    it.physicalHeight == currentMode.physicalHeight
            }
            val candidates = if (sameRes.isNotEmpty()) sameRes else supported.toList()
            val best = candidates.maxByOrNull { it.refreshRate } ?: currentMode

            if (best.modeId != currentMode.modeId) {
                val params = window.attributes
                params.preferredDisplayModeId = best.modeId
                window.attributes = params
            }
            best.refreshRate.toInt()
        } catch (_: Throwable) {
            60
        }
    }
}
