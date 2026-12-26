package ke.paperglow.simucheck.diagnostics

import android.content.Context
import android.content.Intent
import android.net.Uri

/**
 * Kenya Communications Authority (CA) IMEI verification helper.
 * Opens the user's default SMS app with recipient 1555 and prefilled 15-digit IMEI.
 * Never sends SMS automatically and requires zero SMS permissions.
 */
object ImeiVerificationHelper {

    fun sanitize(input: String): String = input.filter { it.isDigit() }.take(15)

    fun isFormatValid(imei: String): Boolean = imei.length == 15 && imei.all { it.isDigit() }

    fun passesLuhnCheck(imei: String): Boolean {
        if (!isFormatValid(imei)) return false
        var sum = 0
        for (i in imei.indices) {
            var digit = imei[i] - '0'
            if (i % 2 == 1) {
                digit *= 2
                if (digit > 9) digit -= 9
            }
            sum += digit
        }
        return sum % 10 == 0
    }

    fun mask(imei: String): String {
        val clean = sanitize(imei)
        if (clean.length < 8) return "Not provided"
        return "${clean.take(4)} •••••• ${clean.takeLast(4)}"
    }

    /**
     * Launches the default SMS application via ACTION_SENDTO to shortcode 1555.
     * The user reviews and sends the SMS manually.
     */
    fun openCaSmsComposer(context: Context, imei: String): Boolean {
        val clean = sanitize(imei)
        if (!isFormatValid(clean)) return false
        val intent = Intent(Intent.ACTION_SENDTO).apply {
            data = Uri.parse("sms:1555")
            putExtra("sms_body", clean)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        return if (intent.resolveActivity(context.packageManager) != null) {
            context.startActivity(intent)
            true
        } else {
            false
        }
    }
}
