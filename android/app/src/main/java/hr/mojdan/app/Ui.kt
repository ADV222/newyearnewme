package hr.mojdan.app

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset

/* ---- boje i slova, isto kao na stranici ---- */
class Pal(val dark: Boolean) {
    private fun p(l: Long, d: Long) = Color(if (dark) d else l)
    val bg = p(0xFFF4F4F6, 0xFF0B0B0C); val card = p(0xFFFFFFFF, 0xFF19191C); val ink = p(0xFF111114, 0xFFF5F5F6); val mute = p(0xFF686871, 0xFF9D9DA6)
    val line = p(0xFFE3E3E8, 0xFF2A2A2F); val acc = Color(0xFF0B63F6); val link = p(0xFF0B5BE0, 0xFF72A8FF); val warn = p(0xFFA33A00, 0xFFFFB37A); val soft = p(0xFFEDEDF1, 0xFF2A2A2F)
    val cat = mapOf("tr" to p(0xFF0F9D6B, 0xFF2CC98F), "ed" to p(0xFF7A4BE8, 0xFFA98BFF), "ob" to p(0xFF0B63F6, 0xFF5C9BFF), "ps" to p(0xFFC0307C, 0xFFFF7DBA))
    fun c(k: String) = cat[k] ?: mute
}
val LocalPal = staticCompositionLocalOf { Pal(false) }
val C: Pal @Composable get() = LocalPal.current
val Geist = FontFamily(Font(R.font.geist_regular, FontWeight.Normal), Font(R.font.geist_medium, FontWeight.Medium), Font(R.font.geist_semibold, FontWeight.SemiBold), Font(R.font.geist_semibold, FontWeight.Bold))

@Composable fun Tema(content: @Composable () -> Unit) {
    val p = Pal(isSystemInDarkTheme())
    val s = (if (p.dark) darkColorScheme() else lightColorScheme()).copy(primary = p.acc, onPrimary = Color.White, background = p.bg, onBackground = p.ink, surface = p.bg, onSurface = p.ink, onSurfaceVariant = p.mute, surfaceContainer = p.card, surfaceContainerLow = p.bg, surfaceContainerHigh = p.card, surfaceContainerHighest = p.soft, primaryContainer = p.acc, onPrimaryContainer = Color.White, secondaryContainer = p.soft, onSecondaryContainer = p.ink, tertiaryContainer = p.soft, onTertiaryContainer = p.ink, outline = p.line, outlineVariant = p.line)
    val t = Typography().let { d -> fun f(x: TextStyle) = x.copy(fontFamily = Geist)
        Typography(f(d.displayLarge), f(d.displayMedium), f(d.displaySmall), f(d.headlineLarge), f(d.headlineMedium), f(d.headlineSmall), f(d.titleLarge), f(d.titleMedium), f(d.titleSmall), f(d.bodyLarge), f(d.bodyMedium), f(d.bodySmall), f(d.labelLarge), f(d.labelMedium), f(d.labelSmall)) }
    MaterialTheme(s, typography = t) { CompositionLocalProvider(LocalPal provides p, LocalContentColor provides p.ink) { content() } }
}

/* ---- ikone, isti crteži kao na stranici ---- */
private val PATHS = mapOf("home" to "M4 11l8-7 8 7v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z", "tr" to "M3 10v4M6.5 7v10M17.5 7v10M21 10v4M6.5 12h11", "ed" to "M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14",
    "arr" to "M8 16l8-8M9 8h7v7", "ps" to "M6.5 7h11a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-3.5 3.5h-11a3.5 3.5 0 0 1-3.5-3.5v-6a3.5 3.5 0 0 1 3.5-3.5zM9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18M12 11.5v2",
    "ob" to "M4 6.5l1.5 1.5L8 5M4 12.5l1.5 1.5L8 11M4 18.5l1.5 1.5L8 17M12 6.500h8M12 12.5h8M12 18.5h8", "plus" to "M12 5v14M5 12h14", "cl" to "M7 5h10a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4zM8 3v4M16 3v4M3 10.5h18",
    "l" to "M15 5l-7 7 7 7", "r" to "M9 5l7 7-7 7", "ok" to "M5 12.5l4.5 4.5L19 7.5", "x" to "M6 6l12 12M18 6L6 18", "up" to "M6 14l6-6 6 6", "down" to "M6 10l6 6 6-6", "list" to "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01", "goal" to "M12 3.5a8.5 8.5 0 1 0 0 17 8.500 8.500 0 1 0 0-17zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 1 0 0-7z", "clk" to "M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 1 0 0-17zM12 7.500V12l3 2", "cal" to "M7 5h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM8 3v4M16 3v4M4 10h16",
    "flag" to "M6 21V4M6 4.500h11l-2.500 4 2.500 4H6", "rep" to "M4 11a7 7 0 0 1 12.500-3.500L19 10M19 5v5h-5M20 13a7 7 0 0 1-12.500 3.500L5 14M5 19v-5h5", "bell" to "M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20h4", "gear" to "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5")
private val cache = HashMap<String, ImageVector>()
fun icon(n: String): ImageVector = cache.getOrPut(n) { ImageVector.Builder(n, 24.dp, 24.dp, 24f, 24f).addPath(PathParser().parsePathString(PATHS[n]!!).toNodes(), stroke = SolidColor(Color.Black), strokeLineWidth = 1.7f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round).build() }
@Composable fun Ic(n: String, tint: Color = LocalContentColor.current, size: Dp = 22.dp, label: String? = null) = Icon(icon(n), label, Modifier.size(size), tint)

/* ---- sitni dijelovi ---- */
@Composable fun T(t: String, m: Modifier = Modifier, size: TextUnit = 16.sp, w: FontWeight = FontWeight.Normal, color: Color = LocalContentColor.current, lines: Int = Int.MAX_VALUE, align: TextAlign? = null) =
    Text(t, m, color, size, fontWeight = w, fontFamily = Geist, lineHeight = size * 1.32f, letterSpacing = if (size.value >= 20) (-0.02 * size.value).sp else 0.sp, maxLines = lines, overflow = TextOverflow.Ellipsis, textAlign = align)
@Composable fun H1(t: String, m: Modifier = Modifier) = Text(t, m, fontSize = 34.sp, lineHeight = 38.sp, fontWeight = FontWeight.Medium, letterSpacing = (-1.2).sp, fontFamily = Geist)
@Composable fun H2(t: String, m: Modifier = Modifier) = T(t, m, 20.sp, FontWeight.SemiBold)
@Composable fun Mute(t: String, m: Modifier = Modifier) = T(t, m, 14.sp, color = C.mute)
@Composable fun Warn(t: String, m: Modifier = Modifier) = T(t, m, 15.sp, color = C.warn)

@Composable fun Btn(t: String, primary: Boolean = false, m: Modifier = Modifier, on: Boolean = true, bg: Color? = null, go: () -> Unit) =
    Box(m.heightIn(min = 46.dp).clip(RoundedCornerShape(23.dp)).background(if (primary) C.acc.copy(if (on) 1f else .5f) else bg ?: C.card).clickable(on, role = Role.Button, onClick = go).padding(horizontal = 18.dp, vertical = 11.dp), Alignment.Center) { T(t, size = 15.sp, w = FontWeight.Medium, color = if (primary) Color.White else C.ink, align = TextAlign.Center) }
@Composable fun IBtn(n: String, label: String, bg: Color = C.card, tint: Color = C.ink, go: () -> Unit) =
    Box(Modifier.size(46.dp).clip(CircleShape).background(bg).clickable(role = Role.Button, onClick = go).semantics { contentDescription = label }, Alignment.Center) { Ic(n, tint, 20.dp) }
@Composable fun Card(m: Modifier = Modifier, gap: Dp = 12.dp, content: @Composable ColumnScope.() -> Unit) = Column(m.fillMaxWidth().clip(RoundedCornerShape(28.dp)).background(C.card).padding(20.dp), Arrangement.spacedBy(gap), content = content)
@Composable fun Sec(title: String, action: (@Composable () -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) = Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp)) {
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) { H2(title, Modifier.weight(1f)); action?.invoke() }; content() }
@OptIn(ExperimentalLayoutApi::class) @Composable fun Wrap(gap: Dp = 8.dp, content: @Composable FlowRowScope.() -> Unit) = FlowRow(horizontalArrangement = Arrangement.spacedBy(gap), verticalArrangement = Arrangement.spacedBy(gap), content = content)
@Composable fun Dot(c: Color, s: Dp = 9.dp) = Box(Modifier.size(s).clip(CircleShape).background(c))
@Composable fun Pill(t: String, sel: Boolean, bg: Color = C.card, dot: Color? = null, go: () -> Unit) = Row(Modifier.heightIn(min = 44.dp).clip(RoundedCornerShape(22.dp)).background(if (sel) C.acc else bg).clickable(role = Role.Tab, onClick = go).semantics { selected = sel }.padding(horizontal = 16.dp, vertical = 10.dp), Arrangement.spacedBy(7.dp), Alignment.CenterVertically) {
    if (dot != null) Dot(if (sel) Color.White else dot); T(t, size = 15.sp, w = FontWeight.Medium, color = if (sel) Color.White else C.ink) }
@Composable fun Seg(opts: List<Pair<String, String>>, v: String, bg: Color = C.card, set: (String) -> Unit) = Wrap(6.dp) { for ((k, l) in opts) Pill(l, k == v, bg) { set(k) } }
@Composable fun Check(done: Boolean, label: String, go: () -> Unit) = Box(Modifier.size(48.dp).clip(CircleShape).clickable(role = Role.Checkbox, onClick = go).semantics { contentDescription = (if (done) "Vrati: " else "Obavljeno: ") + label }, Alignment.Center) {
    Box(Modifier.size(28.dp).clip(CircleShape).background(if (done) C.acc else Color.Transparent).border(BorderStroke(2.dp, if (done) C.acc else C.mute.copy(.6f)), CircleShape), Alignment.Center) { if (done) Ic("ok", Color.White, 18.dp) } }
@Composable fun Meter(v: Float, c: Color) = Box(Modifier.fillMaxWidth().height(8.dp).clip(CircleShape).background(C.soft)) { Box(Modifier.fillMaxWidth(v.coerceIn(0f, 1f)).fillMaxHeight().clip(CircleShape).background(c)) }
@Composable fun tint(k: String, a: Float) = C.c(k).copy(a).compositeOver(C.card)

/* ---- polja za unos ---- */
@Composable fun Field(label: String, v: String, m: Modifier = Modifier, kb: KeyboardType = KeyboardType.Text, ph: String = "", vt: VisualTransformation = VisualTransformation.None, trail: (@Composable () -> Unit)? = null, set: (String) -> Unit) = Column(m, Arrangement.spacedBy(6.dp)) {
    Mute(label)
    TextField(v, set, Modifier.fillMaxWidth().semantics { contentDescription = label }, singleLine = true, visualTransformation = vt, trailingIcon = trail, placeholder = if (ph.isEmpty()) null else ({ T(ph, color = C.mute) }), textStyle = TextStyle(fontFamily = Geist, fontSize = 16.sp, color = C.ink), keyboardOptions = KeyboardOptions(keyboardType = kb, imeAction = ImeAction.Next), shape = RoundedCornerShape(16.dp),
        colors = TextFieldDefaults.colors(focusedContainerColor = C.card, unfocusedContainerColor = C.card, focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent, cursorColor = C.acc))
}
@Composable private fun Tapper(label: String, text: String, m: Modifier, go: () -> Unit) = Column(m, Arrangement.spacedBy(6.dp)) { Mute(label)
    Box(Modifier.fillMaxWidth().heightIn(min = 54.dp).clip(RoundedCornerShape(16.dp)).background(C.card).clickable(onClick = go).semantics { contentDescription = label }.padding(16.dp), Alignment.CenterStart) { T(text.ifEmpty { "Odaberi" }, color = if (text.isEmpty()) C.mute else C.ink) } }
@OptIn(ExperimentalMaterial3Api::class) @Composable fun DateField(label: String, v: String, m: Modifier = Modifier, clear: Boolean = false, set: (String) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Tapper(label, if (v.isEmpty()) "" else DAYS[dow(v)] + ", " + short(v), m) { open = true }
    if (open) { val st = rememberDatePickerState((if (v.isEmpty()) LocalDate.now() else LocalDate.parse(v)).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli())
        DatePickerDialog({ open = false }, { TextButton({ st.selectedDateMillis?.let { set(Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate().toString()) }; open = false }) { Text("U redu", color = C.link) } },
            dismissButton = { if (clear && v.isNotEmpty()) TextButton({ set(""); open = false }) { Text("Bez datuma", color = C.link) } else TextButton({ open = false }) { Text("Odustani", color = C.link) } }) { DatePicker(st, showModeToggle = false) } }
}
@OptIn(ExperimentalMaterial3Api::class) @Composable fun TimeField(label: String, v: String, m: Modifier = Modifier, clear: Boolean = false, set: (String) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Tapper(label, v, m) { open = true }
    if (open) { val h = if (v.isEmpty()) java.time.LocalTime.now().let { it.hour * 60 + it.minute / 5 * 5 } else hm(v); val st = rememberTimePickerState(h / 60, h % 60, true)
        AlertDialog({ open = false }, { TextButton({ set("%02d:%02d".format(st.hour, st.minute)); open = false }) { Text("U redu", color = C.link) } },
            dismissButton = { if (clear && v.isNotEmpty()) TextButton({ set(""); open = false }) { Text("Bez vremena", color = C.link) } else TextButton({ open = false }) { Text("Odustani", color = C.link) } }, text = { TimePicker(st) }) }
}
@Composable fun DaysField(v: List<Int>, set: (List<Int>) -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(6.dp)) { Mute("Dani")
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(4.dp)) { for (d in WEEK) Box(Modifier.weight(1f).height(46.dp).clip(RoundedCornerShape(16.dp)).background(if (d in v) C.acc else C.card).clickable { set(if (d in v) v - d else v + d) }.semantics { selected = d in v; contentDescription = DAYL[d] }, Alignment.Center) { T(DAYS[d], size = 14.sp, w = FontWeight.Medium, color = if (d in v) Color.White else C.ink) } } }
@Composable fun Pick(label: String, opts: List<Pair<String, String>>, v: String, set: (String) -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(6.dp)) { Mute(label); Seg(opts, v, set = set) }
@Composable fun Two(a: @Composable (Modifier) -> Unit, b: @Composable (Modifier) -> Unit) = Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(10.dp)) { a(Modifier.weight(1f)); b(Modifier.weight(1f)) }
