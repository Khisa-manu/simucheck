package ke.paperglow.simucheck.diagnostics

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import android.os.Environment
import android.os.StatFs
import ke.paperglow.simucheck.data.model.DeviceSnapshot

/**
 * Collects only information legitimately exposed by Android APIs.
 * Never fabricates battery health percentages, cycle counts, or genuine-hardware claims.
 */
object DeviceInfoCollector {

    fun collect(context: Context): DeviceSnapshot {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        am.getMemoryInfo(memInfo)

        val stat = StatFs(Environment.getDataDirectory().path)
        val totalStorageBytes = stat.blockCountLong * stat.blockSizeLong
        val availStorageBytes = stat.availableBlocksLong * stat.blockSizeLong

        val metrics = context.resources.displayMetrics
        val batteryIntent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))

        val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
        val batteryPct = if (level >= 0 && scale > 0) "${(level * 100) / scale}%" else "Not available on this device"

        val tempTenths = batteryIntent?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Int.MIN_VALUE) ?: Int.MIN_VALUE
        val tempStr = if (tempTenths != Int.MIN_VALUE) "${tempTenths / 10.0} °C" else "Not available on this device"

        val voltageMv = batteryIntent?.getIntExtra(BatteryManager.EXTRA_VOLTAGE, -1) ?: -1
        val voltageStr = if (voltageMv > 0) "$voltageMv mV" else "Not available on this device"

        val tech = batteryIntent?.getStringExtra(BatteryManager.EXTRA_TECHNOLOGY)
            ?.takeIf { it.isNotBlank() } ?: "Not available on this device"

        val healthCode = batteryIntent?.getIntExtra(BatteryManager.EXTRA_HEALTH, BatteryManager.BATTERY_HEALTH_UNKNOWN)
            ?: BatteryManager.BATTERY_HEALTH_UNKNOWN
        val healthStr = when (healthCode) {
            BatteryManager.BATTERY_HEALTH_GOOD -> "Good (system-reported)"
            BatteryManager.BATTERY_HEALTH_OVERHEAT -> "Overheat warning"
            BatteryManager.BATTERY_HEALTH_DEAD -> "Dead / replace battery"
            BatteryManager.BATTERY_HEALTH_OVER_VOLTAGE -> "Over-voltage warning"
            BatteryManager.BATTERY_HEALTH_COLD -> "Cold warning"
            else -> "Not available on this device"
        }

        val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val chargingStr = when (status) {
            BatteryManager.BATTERY_STATUS_CHARGING -> "Charging"
            BatteryManager.BATTERY_STATUS_FULL -> "Full"
            BatteryManager.BATTERY_STATUS_DISCHARGING -> "Discharging"
            BatteryManager.BATTERY_STATUS_NOT_CHARGING -> "Not charging"
            else -> "Not available on this device"
        }

        val secPatch = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Build.VERSION.SECURITY_PATCH
        } else {
            "Not available on this Android version"
        }

        return DeviceSnapshot(
            manufacturer = Build.MANUFACTURER ?: "Unknown",
            brand = Build.BRAND ?: "Unknown",
            model = Build.MODEL ?: "Unknown",
            androidVersion = "Android ${Build.VERSION.RELEASE}",
            apiLevel = Build.VERSION.SDK_INT,
            securityPatch = secPatch,
            processor = Build.HARDWARE ?: "Not available",
            totalRam = formatBytes(memInfo.totalMem) + " (system-reported)",
            availableRam = formatBytes(memInfo.availMem),
            totalStorage = formatBytes(totalStorageBytes) + " (system-reported)",
            availableStorage = formatBytes(availStorageBytes),
            screenResolution = "${metrics.widthPixels} x ${metrics.heightPixels} px",
            screenDensity = "${metrics.densityDpi} dpi",
            architecture = Build.SUPPORTED_ABIS.joinToString(", "),
            batteryLevel = batteryPct,
            batteryTemp = tempStr,
            batteryVoltage = voltageStr,
            batteryTech = tech,
            batteryHealth = healthStr,
            chargingStatus = chargingStr
        )
    }

    private fun formatBytes(bytes: Long): String {
        val gb = bytes.toDouble() / (1024.0 * 1024.0 * 1024.0)
        return String.format("%.1f GB", gb)
    }
}
