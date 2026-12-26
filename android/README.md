# SimuCheck KE — Native Android Project (Kotlin & Jetpack Compose)

A PaperGlow Enterprise product. **Tagline:** Know the phone before you pay.

This `/android/` directory contains the modular native Android Kotlin + Jetpack Compose project architecture for **SimuCheck KE**. It can be opened directly in **Android Studio (Ladybug or newer)** and built onto physical Android smartphones (API 24+).

> **Important Note:** The live preview inside the web IDE runs the interactive React/Vite preview app at the repository root. Native Kotlin/Compose APK compilation and physical hardware sensor testing must be run in Android Studio or via Gradle on a real Android device.

## Project Structure

```
android/
├── settings.gradle.kts
├── build.gradle.kts
└── app/
    ├── build.gradle.kts
    └── src/main/
        ├── AndroidManifest.xml
        ├── res/drawable/paperglow_logo.png
        └── java/ke/paperglow/simucheck/
            ├── MainActivity.kt
            ├── data/
            │   ├── model/InspectionModels.kt
            │   └── remote/BackendAndPaystackContracts.kt
            ├── diagnostics/
            │   ├── DeviceInfoCollector.kt
            │   ├── SecurityIntegrityChecker.kt
            │   └── ImeiVerificationHelper.kt
            └── ui/theme/Theme.kt
```

## Permissions Used (Minimal & Privacy-Safe)

- `CAMERA` — requested at runtime only when running rear/front camera or flashlight tests.
- `RECORD_AUDIO` — requested at runtime only when running the microphone recording/playback test.
- `VIBRATE` — triggers vibration motor check.
- `USE_BIOMETRIC` — checks fingerprint hardware availability via `BiometricManager`.
- **NO `SEND_SMS`**, **NO `READ_SMS`**, **NO `READ_CONTACTS`**. IMEI verification uses `Intent.ACTION_SENDTO` with `sms:1555` so the user manually reviews and sends the SMS.

## Features Requiring Physical Device Testing

- `BatteryManager` live temperature, voltage, technology, and manufacturer-specific battery health (if unsupported, reports `"Not available on this device"`).
- `Build.VERSION.SECURITY_PATCH`, `Build.SUPPORTED_ABIS`, `ActivityManager.MemoryInfo`, and `StatFs`.
- `SensorManager` proximity sensor, accelerometer, gyroscope, and compass magnetometer.
- `CameraX` rear/front preview, photo capture, and LED torch.
- `AudioManager.MODE_IN_COMMUNICATION` earpiece routing.
- `BiometricManager` fingerprint sensor availability.
- Root / `test-keys` / Developer Options / USB Debugging / `DevicePolicyManager` checks.
- Native `Intent.ACTION_SENDTO` handoff to the default SMS app for Kenya CA shortcode `1555`.

## Future PaperGlow Backend & Paystack Integration

- No backend URLs, MySQL credentials, or Paystack secret keys are stored in this app.
- Implement `PaperGlowBackendClient` against your hosted PHP/MySQL HTTPS API once provisioned.
- Implement `PaystackPaymentGateway` so payment initialization and transaction verification happen exclusively on the PaperGlow server before unlocking premium features.
- M-Pesa Daraja is intentionally excluded. Basic inspections remain free without payment or registration.
