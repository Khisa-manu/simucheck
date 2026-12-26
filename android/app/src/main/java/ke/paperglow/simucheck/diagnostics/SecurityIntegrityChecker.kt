package ke.paperglow.simucheck.diagnostics

import android.app.admin.DevicePolicyManager
import android.content.Context
import android.os.Build
import android.provider.Settings
import ke.paperglow.simucheck.data.model.SecurityFinding
import ke.paperglow.simucheck.data.model.TestStatus
import java.io.File

/**
 * Checks observable security indicators. Never guarantees a device is completely
 * safe, stolen-free, carrier-unlocked, or free from financing locks.
 */
object SecurityIntegrityChecker {

    private val commonSuPaths = listOf(
        "/system/bin/su",
        "/system/xbin/su",
        "/sbin/su",
        "/system/app/Superuser.apk",
        "/data/local/su",
        "/data/local/bin/su"
    )

    fun runChecks(context: Context): List<SecurityFinding> {
        val findings = mutableListOf<SecurityFinding>()

        val suDetected = commonSuPaths.any { File(it).exists() }
        findings += SecurityFinding(
            id = "root",
            title = "Root access indicators",
            status = if (suDetected) TestStatus.WARNING else TestStatus.PASSED,
            value = if (suDetected) "Potential su binary found" else "No common su binaries found",
            explanation = "Indicator check only. Rooted devices may carry altered software; absence of common paths does not prove unrooted firmware."
        )

        val testKeys = Build.TAGS?.contains("test-keys") == true
        findings += SecurityFinding(
            id = "build-tags",
            title = "Custom ROM / system build tag check",
            status = if (testKeys) TestStatus.WARNING else TestStatus.PASSED,
            value = if (testKeys) "test-keys detected" else "release-keys / standard tag",
            explanation = "test-keys can indicate a custom ROM or unofficial build."
        )

        val devEnabled = Settings.Global.getInt(
            context.contentResolver,
            Settings.Global.DEVELOPMENT_SETTINGS_ENABLED,
            0
        ) == 1
        findings += SecurityFinding(
            id = "dev-options",
            title = "Developer options",
            status = if (devEnabled) TestStatus.WARNING else TestStatus.PASSED,
            value = if (devEnabled) "Enabled" else "Off",
            explanation = if (devEnabled) "Developer options are turned on. Confirm why before purchasing." else "Developer options are disabled."
        )

        val adbEnabled = Settings.Global.getInt(
            context.contentResolver,
            Settings.Global.ADB_ENABLED,
            0
        ) == 1
        findings += SecurityFinding(
            id = "usb-debug",
            title = "USB debugging",
            status = if (adbEnabled) TestStatus.WARNING else TestStatus.PASSED,
            value = if (adbEnabled) "Enabled" else "Off",
            explanation = if (adbEnabled) "USB debugging permits computer commands. Turn it off for everyday use." else "USB debugging is off."
        )

        val dpm = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        val activeAdmins = dpm.activeAdmins
        val hasAdmin = !activeAdmins.isNullOrEmpty()
        findings += SecurityFinding(
            id = "mdm",
            title = "Device management / admin policies",
            status = if (hasAdmin) TestStatus.WARNING else TestStatus.PASSED,
            value = if (hasAdmin) "${activeAdmins!!.size} active admin policy app(s)" else "No active device admin apps exposed",
            explanation = "SimuCheck KE cannot detect every financing lock, carrier restriction, or manufacturer-specific lock."
        )

        return findings
    }
}
