package ke.paperglow.simucheck

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import ke.paperglow.simucheck.diagnostics.DeviceInfoCollector
import ke.paperglow.simucheck.diagnostics.ImeiVerificationHelper
import ke.paperglow.simucheck.diagnostics.SecurityIntegrityChecker
import ke.paperglow.simucheck.ui.theme.PaperGlowPink
import ke.paperglow.simucheck.ui.theme.SimuCheckTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            SimuCheckTheme {
                SimuCheckRootScaffold()
            }
        }
    }
}

@Composable
private fun SimuCheckRootScaffold() {
    var selectedTab by remember { mutableIntStateOf(0) }
    val context = LocalContext.current
    val device = remember { DeviceInfoCollector.collect(context) }
    val securityFindings = remember { SecurityIntegrityChecker.runChecks(context) }
    var imeiInput by remember { mutableStateOf("") }
    var imeiStatusMsg by remember { mutableStateOf("") }

    val items = listOf(
        "Home" to Icons.Default.Home,
        "Inspect" to Icons.Default.PhoneAndroid,
        "Compare" to Icons.Default.CompareArrows,
        "History" to Icons.Default.History,
        "Settings" to Icons.Default.Settings
    )

    Scaffold(
        bottomBar = {
            NavigationBar {
                items.forEachIndexed { index, pair ->
                    NavigationBarItem(
                        selected = selectedTab == index,
                        onClick = { selectedTab = index },
                        icon = { Icon(pair.second, contentDescription = pair.first) },
                        label = { Text(pair.first) }
                    )
                }
            }
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            when (selectedTab) {
                0 -> {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(64.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(Color.White)
                                .padding(4.dp)
                        ) {
                            Image(
                                painter = painterResource(id = R.drawable.paperglow_logo),
                                contentDescription = "PaperGlow Enterprise logo",
                                contentScale = ContentScale.Fit,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                        Column {
                            Text(
                                text = "SimuCheck KE",
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "by PaperGlow · Know the phone before you pay.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = PaperGlowPink
                            )
                        }
                    }
                    Button(
                        onClick = { selectedTab = 1 },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text("Start Phone Inspection")
                    }
                    OutlinedButton(
                        onClick = { selectedTab = 2 },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text("Compare Phones")
                    }
                    Card(
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text("Current Device Summary", fontWeight = FontWeight.Bold)
                            Text("${device.manufacturer} ${device.model}")
                            Text("${device.androidVersion} (API ${device.apiLevel})")
                            Text("Battery: ${device.batteryLevel} · ${device.chargingStatus}")
                            Text("Health: ${device.batteryHealth}")
                        }
                    }
                }
                1 -> {
                    Text("Inspect Phone", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text("Device specifications (system-reported)")
                    Card(shape = RoundedCornerShape(16.dp)) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("Model: ${device.brand} ${device.model}")
                            Text("Security patch: ${device.securityPatch}")
                            Text("RAM: ${device.totalRam} (free: ${device.availableRam})")
                            Text("Storage: ${device.totalStorage} (free: ${device.availableStorage})")
                            Text("Screen: ${device.screenResolution} @ ${device.screenDensity}")
                            Text("Battery temp: ${device.batteryTemp} · Voltage: ${device.batteryVoltage}")
                        }
                    }
                    Text("Security Indicators", fontWeight = FontWeight.Bold)
                    securityFindings.forEach { finding ->
                        Card(shape = RoundedCornerShape(14.dp)) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Text("${finding.title} — ${finding.status}", fontWeight = FontWeight.SemiBold)
                                Text(finding.value)
                                Text(finding.explanation, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                    Text("IMEI Verification (Kenya CA 1555)", fontWeight = FontWeight.Bold)
                    Text("Dial *#06# to view the phone's 15-digit IMEI.", style = MaterialTheme.typography.bodySmall)
                    OutlinedTextField(
                        value = imeiInput,
                        onValueChange = { imeiInput = ImeiVerificationHelper.sanitize(it) },
                        label = { Text("Enter 15-digit IMEI") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Button(
                        enabled = ImeiVerificationHelper.isFormatValid(imeiInput),
                        onClick = {
                            val opened = ImeiVerificationHelper.openCaSmsComposer(context, imeiInput)
                            imeiStatusMsg = if (opened) {
                                "Opened SMS app with recipient 1555. Review and send manually."
                            } else {
                                "No SMS application was found on this device."
                            }
                        },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text("CONFIRM IMEI")
                    }
                    if (imeiStatusMsg.isNotEmpty()) {
                        Text(imeiStatusMsg, style = MaterialTheme.typography.bodySmall)
                    }
                }
                2 -> {
                    Text("Compare Phones", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text("Save two local inspection reports to compare specifications, failed tests, warnings, and IMEI results side by side.")
                }
                3 -> {
                    Text("Inspection History", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text("Local EncryptedSharedPreferences repository ready. Online PaperGlow PHP/MySQL sync connects once backend URLs are supplied.")
                }
                4 -> {
                    Text("Settings & About", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Box(
                        modifier = Modifier
                            .size(112.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(Color.White)
                            .padding(8.dp)
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.paperglow_logo),
                            contentDescription = "PaperGlow Enterprise logo",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                    Text("SimuCheck KE · v1.0.0")
                    Text("Know the phone before you pay.")
                    Text("A PaperGlow Enterprise Product", fontWeight = FontWeight.Bold)
                    Text("Developed by Emmanuel Khisa")
                    OutlinedButton(
                        onClick = {
                            context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:0745553072")))
                        },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Support Phone: 0745553072")
                    }
                    OutlinedButton(
                        onClick = {
                            context.startActivity(Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:manaubome6656@gmail.com")))
                        },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Email: manaubome6656@gmail.com")
                    }
                    OutlinedButton(
                        onClick = {
                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://paperglow.co.ke")))
                        },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Website: https://paperglow.co.ke")
                    }
                    Text(
                        text = "© 2026 PaperGlow Enterprise. All Rights Reserved.",
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = "SimuCheck KE is proprietary software owned by PaperGlow Enterprise. Unauthorised copying, redistribution, modification or commercial exploitation without permission from the owner is prohibited.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    Text("Paystack server-side verification interface ready (no secret keys inside the APK, no M-Pesa Daraja).")
                }
            }
        }
    }
}
