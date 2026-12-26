package ke.paperglow.simucheck.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val PaperGlowPink = Color(0xFFEC4385)
val PaperGlowPinkDark = Color(0xFFD13071)
val PaperGlowPinkSoft = Color(0xFFFDF1F6)
val PaperGlowNavy = Color(0xFF303B4B)
val PaperGlowBackground = Color(0xFFF7F7FA)
val PaperGlowLavender = Color(0xFFF4F1FA)
val PaperGlowYellow = Color(0xFFFEF9E7)

private val LightColors = lightColorScheme(
    primary = PaperGlowPink,
    onPrimary = Color.White,
    secondary = PaperGlowNavy,
    onSecondary = Color.White,
    background = PaperGlowBackground,
    onBackground = PaperGlowNavy,
    surface = Color.White,
    onSurface = PaperGlowNavy,
    surfaceVariant = PaperGlowLavender,
    onSurfaceVariant = PaperGlowNavy
)

private val DarkColors = darkColorScheme(
    primary = PaperGlowPink,
    onPrimary = Color.White,
    secondary = Color.White,
    onSecondary = PaperGlowNavy,
    background = Color(0xFF0F141B),
    onBackground = Color(0xFFEDF1F7),
    surface = Color(0xFF18202B),
    onSurface = Color(0xFFEDF1F7),
    surfaceVariant = Color(0xFF222D3D),
    onSurfaceVariant = Color(0xFFD3DBE6)
)

@Composable
fun SimuCheckTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
