package ke.paperglow.simucheck.data.remote

import ke.paperglow.simucheck.data.model.InspectionReport

/**
 * Clean integration contract for the future PaperGlow PHP/MySQL backend.
 * No URLs or database credentials are hardcoded in this client app.
 */
interface PaperGlowBackendClient {
    suspend fun uploadReport(report: InspectionReport): Result<String>
    suspend fun lookupReportByReference(referenceId: String): Result<InspectionReport?>
    suspend fun submitAnonymousStats(eventName: String): Result<Unit>
}

/**
 * Future Paystack readiness contract.
 * IMPORTANT:
 * - Never place Paystack secret keys inside the Android APK.
 * - Never integrate M-Pesa Daraja.
 * - Never hardcode unapproved prices or subscriptions.
 * - All transaction initialization and verification MUST occur on the PaperGlow server.
 */
interface PaystackPaymentGateway {
    suspend fun requestServerCheckoutReference(featureCode: String): Result<String>
    suspend fun verifyTransactionOnServer(reference: String): Result<Boolean>
}

class UnconfiguredBackendClient : PaperGlowBackendClient {
    override suspend fun uploadReport(report: InspectionReport): Result<String> =
        Result.failure(IllegalStateException("PaperGlow online backend endpoint has not been configured yet."))

    override suspend fun lookupReportByReference(referenceId: String): Result<InspectionReport?> =
        Result.failure(IllegalStateException("PaperGlow reference lookup API is not yet connected."))

    override suspend fun submitAnonymousStats(eventName: String): Result<Unit> =
        Result.success(Unit)
}
