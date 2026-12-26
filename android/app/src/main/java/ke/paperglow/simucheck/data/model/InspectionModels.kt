package ke.paperglow.simucheck.data.model

enum class TestStatus {
    PASSED, FAILED, WARNING, NOT_TESTED
}

enum class InspectionClassification {
    GREEN, AMBER, RED
}

enum class ImeiResponseOption(val label: String) {
    VALID_MATCH("Valid IMEI – model matches"),
    VALID_MISMATCH("Valid IMEI – model does not match"),
    INVALID("Invalid IMEI"),
    NO_RESPONSE("No response received"),
    NOT_CHECKED("Not yet checked")
}

data class InfoField(
    val label: String,
    val value: String,
    val source: String
)

data class DeviceSnapshot(
    val manufacturer: String,
    val brand: String,
    val model: String,
    val androidVersion: String,
    val apiLevel: Int,
    val securityPatch: String,
    val processor: String,
    val totalRam: String,
    val availableRam: String,
    val totalStorage: String,
    val availableStorage: String,
    val screenResolution: String,
    val screenDensity: String,
    val architecture: String,
    val batteryLevel: String,
    val batteryTemp: String,
    val batteryVoltage: String,
    val batteryTech: String,
    val batteryHealth: String,
    val chargingStatus: String
)

data class HardwareTestResult(
    val id: String,
    val category: String,
    val title: String,
    val status: TestStatus,
    val detail: String
)

data class SecurityFinding(
    val id: String,
    val title: String,
    val status: TestStatus,
    val value: String,
    val explanation: String
)

data class ImeiVerificationRecord(
    val maskedImei: String,
    val validFormat: Boolean,
    val luhnValid: Boolean,
    val caResponse: ImeiResponseOption,
    val returnedModel: String,
    val sourceLabel: String = if (caResponse == ImeiResponseOption.NOT_CHECKED) {
        "Not yet checked"
    } else {
        "User-reported CA response"
    }
)

data class InspectionReport(
    val referenceId: String,
    val createdAtIso: String,
    val storedLocally: Boolean,
    val device: DeviceSnapshot,
    val hardwareResults: List<HardwareTestResult>,
    val securityFindings: List<SecurityFinding>,
    val imei: ImeiVerificationRecord,
    val classification: InspectionClassification,
    val summaryHeadline: String,
    val summaryExplanation: String
)
