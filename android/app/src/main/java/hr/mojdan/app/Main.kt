package hr.mojdan.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.YearMonth
import java.util.Locale

sealed interface Sheet {
    data object Add : Sheet
    data object Work : Sheet
    data object Sched : Sheet
    class Item(val it: JSONObject) : Sheet
    class Daily(val it: JSONObject?, val key: String) : Sheet
    class Wake(val key: String) : Sheet
    class Info(val id: String, val key: String, val s: Int?, val e: Int?) : Sheet
    class Move(val i: Inst) : Sheet
    class Log(val i: Inst) : Sheet
    class Skip(val i: Inst) : Sheet
    class Form(val body: @Composable (() -> Unit) -> Unit) : Sheet
}
class Ui {
    var tab by mutableStateOf("home"); var view by mutableStateOf("dan"); var cview by mutableStateOf("mjesec"); var cf by mutableStateOf("sve"); var hf by mutableStateOf("sve")
    var offset by mutableIntStateOf(0); var month by mutableStateOf<YearMonth?>(null); var sheet by mutableStateOf<Sheet?>(null); var deal by mutableStateOf<Deal?>(null)
    var sub by mutableStateOf("danas"); var log by mutableStateOf<String?>(null); var kday by mutableIntStateOf(0); var sched by mutableStateOf("")
    var wv by mutableStateOf("pregled"); var wp by mutableStateOf<String?>(null); var wt by mutableStateOf<String?>(null); var wm by mutableStateOf<String?>(null); var wg by mutableStateOf("st"); var wd by mutableStateOf(false); var wx by mutableIntStateOf(0); var wo by mutableIntStateOf(0)
    var topic by mutableStateOf<String?>(null); var lesson by mutableStateOf<String?>(null); var ef by mutableStateOf("sve"); var sort by mutableStateOf(false)
    val drafts = HashMap<String, Draft>()
    fun startDeal(x: Deal?) { if (x == null) Store.toast.tryEmit("Sve i dalje stane, raspored je u redu.") else deal = x }
    fun toggle(i: Inst) { if (i.cat == "tr" && !i.done) sheet = Sheet.Log(i) else Store.apply(Store.data.value.toggle(i.id, i.key)) }
    fun edit(x: JSONObject) { if (x.s("kind") == "daily") sheet = Sheet.Daily(x, Store.data.value.today()) else if (x.s("kind") == "routine" && catOf(x) == "tr") form { c -> PlanForm(this, Store.data.collectAsState().value, x, c) } else if (x.s("kind") == "task" && x.s("cat") == "ps") form { c -> WTaskForm(this, Store.data.collectAsState().value, x, c) } else sheet = Sheet.Item(x) }
    fun back(): Boolean { when { deal != null -> deal = null; tab == "tr" && log != null -> log = null; tab == "ps" && wt != null -> wt = null; tab == "ed" && lesson != null -> lesson = null; tab == "ed" && topic != null -> { topic = null; sort = false }; tab == "live" -> tab = "tr"; else -> tab = "home" }; return true }
}

class MainActivity : ComponentActivity() {
    private val ui = Ui()
    override fun attachBaseContext(c: Context) { super.attachBaseContext(c.createConfigurationContext(Configuration(c.resources.configuration).apply { setLocale(Locale("hr", "HR")) })) }
    override fun onCreate(b: Bundle?) { super.onCreate(b); enableEdgeToEdge(); setContent { Tema { Root(ui) } } }
}

@Composable fun Page(bottom: Int = 120, key: Any? = Unit, content: @Composable ColumnScope.() -> Unit) { key(key) { Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).statusBarsPadding().navigationBarsPadding().imePadding(), horizontalAlignment = Alignment.CenterHorizontally) {
    Column(Modifier.widthIn(max = 640.dp).fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 18.dp, bottom = bottom.dp), Arrangement.spacedBy(22.dp), content = content) } } }

@Composable fun Root(ui: Ui) {
    val acc by Store.account.collectAsState(); val first by Store.firstPull.collectAsState(); val data by Store.data.collectAsState()
    /* svaku minutu ponovno izračunaj dan, a dok je aplikacija otvorena i sinkroniziraj */
    var tick by remember { mutableIntStateOf(0) }; val life = LocalLifecycleOwner.current
    LaunchedEffect(acc?.id) { life.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) { while (true) { tick++; if (acc != null) Store.sync(); delay(60_000) } } }
    val snack = remember { SnackbarHostState() }; LaunchedEffect(Unit) { Store.toast.collect { snack.currentSnackbarData?.dismiss(); launch { snack.showSnackbar(it) } } }
    Box(Modifier.fillMaxSize().background(C.bg)) {
        val a = acc
        if (a == null || a.expired) Login(a) else if (first) Loading() else if (data.settings.s("name").isEmpty()) Hello(data) else Shell(ui, remember(data, tick) { Data(data.items, data.settings) })
        /* sadržaj ne smije prolaziti ispod sata i baterije */
        Spacer(Modifier.fillMaxWidth().windowInsetsTopHeight(WindowInsets.statusBars).background(C.bg.copy(.94f)))
        SnackbarHost(snack, Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 90.dp)) { Snackbar(it, shape = RoundedCornerShape(20.dp), containerColor = C.ink, contentColor = C.bg) }
    }
}

@Composable private fun BoxScope.Shell(ui: Ui, d: Data) {
    val lock = d.locked(); val deal = ui.deal
    if (ui.tab == "live" && d.items["live"] == null) ui.tab = "tr"; if (lock && ui.tab !in listOf("home", "rac", "live")) ui.tab = "home"
    BackHandler(deal != null || ui.tab != "home") { ui.back() }
    if (deal != null) Page(40, "deal") { DealScreen(ui, d, deal) }
    else {
        when (ui.tab) { "ob" -> Page(key = "ob") { Obaveze(ui, d) }; "cl" -> Page(key = "cl") { Kalendar(ui, d) }; "tr" -> Page(190, "tr" + ui.sub + ui.log) { Trening(ui, d) }; "ps" -> Page(190, "ps" + ui.wv + ui.wt) { Posao(ui, d) }; "ed" -> Page(190, "ed" + ui.topic + ui.lesson) { Edukacija(ui, d) }; "live" -> Page(330, "live") { LiveScreen(ui, d) }; "rac" -> Page(key = "rac") { Racun(ui, d) }; else -> Page(key = "home") { Home(ui, d) } }
        Column(Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 12.dp), Arrangement.spacedBy(10.dp), Alignment.CenterHorizontally) {
            if (!lock && ui.tab in listOf("ob", "cl", "ps")) Box(Modifier.align(Alignment.End).padding(end = 16.dp).shadow(10.dp, CircleShape).size(58.dp).clip(CircleShape).background(C.acc).clickable { if (ui.tab == "ps") ui.form { c -> WTaskForm(ui, d, obj("project" to (ui.wp?.takeIf { it != "none" } ?: "")), c) } else ui.sheet = Sheet.Add }.semantics { contentDescription = "Dodaj" }, Alignment.Center) { Ic("plus", Color.White, 26.dp) }
            LiveBar(ui, d)
            Row(Modifier.padding(horizontal = 14.dp).widthIn(max = 480.dp).fillMaxWidth().shadow(12.dp, CircleShape).clip(CircleShape).background(C.card).padding(6.dp), Arrangement.SpaceBetween) {
                for ((k, n) in listOf("home" to "Početna", "tr" to "Trening", "ed" to "Edukacija", "ps" to "Posao", "ob" to "Obaveze", "cl" to "Kalendar")) { val on = ui.tab == k || k == "tr" && ui.tab == "live"; val off = lock && k != "home"
                    Box(Modifier.size(50.dp).alpha(if (off) .4f else 1f).clip(CircleShape).background(if (on) C.acc else C.soft).clickable { if (off) Store.toast.tryEmit("Prvo pročitaj današnji pregled i klikni „Pročitao sam“.") else { ui.offset = 0; ui.month = null; ui.log = null; ui.wt = null; ui.topic = null; ui.lesson = null; ui.sort = false; ui.tab = k } }.semantics { contentDescription = n; selected = on }, Alignment.Center) { Ic(k, if (on) Color.White else C.ink, 23.dp) } }
            }
        }
    }
    Sheets(ui, d)
}

/* ---- prijava ---- */
private val ERR = mapOf("bad" to "E-mail ili lozinka nisu točni.", "exists" to "Račun s ovim e-mailom već postoji. Prijavi se.", "limit" to "Previše pokušaja. Pričekaj 15 minuta pa probaj ponovno.", "input" to "Provjeri upisane podatke.")
fun errText(e: Throwable): String = if (e is ApiError) ERR[e.code] ?: "Nešto nije u redu na poslužitelju. Probaj malo kasnije." else if (e is java.io.IOException) "Nema veze s internetom." else "Nešto nije uspjelo. Probaj ponovno."
fun openWeb(c: Context) { runCatching { c.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.WEB))) } }
@Composable private fun Login(a: Account?) {
    val c = LocalContext.current; val sc = rememberCoroutineScope(); val clip = LocalClipboardManager.current
    var new by remember { mutableStateOf(false) }; var mail by remember { mutableStateOf(a?.email ?: "") }; var pass by remember { mutableStateOf("") }; var show by remember { mutableStateOf(false) }; var err by remember { mutableStateOf("") }; var busy by remember { mutableStateOf(false) }; var code by remember { mutableStateOf("") }
    Page(40) {
        Spacer(Modifier.height(48.dp)); H1("Moj dan")
        if (code.isNotEmpty()) { Card { H2("Tvoj kod za oporavak"); T("Ako zaboraviš lozinku, samo s ovim kodom možeš ponovno ući. Prikazuje se samo sad, pa ga spremi na sigurno mjesto."); SelectionContainer { T(code, size = 18.sp, w = FontWeight.SemiBold) }; Wrap { Btn("Kopiraj", bg = C.bg) { clip.setText(AnnotatedString(code)) }; Btn("Spremio sam kod", true) { sc.launch { Store.activate() } } } }; return@Page }
        T(if (a?.expired == true) "Prijava je istekla. Tvoji podaci su tu, samo se ponovno prijavi." else if (new) "Napravi račun, pa su ti podaci isti na svim uređajima." else "Prijavi se istim računom kao na stranici.", color = C.mute)
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Field("E-mail", mail, kb = KeyboardType.Email) { mail = it }
            Field(if (new) "Lozinka (barem 10 znakova)" else "Lozinka", pass, kb = KeyboardType.Password, vt = if (show) VisualTransformation.None else PasswordVisualTransformation(), trail = { TextButton({ show = !show }) { Text(if (show) "Sakrij" else "Pokaži", color = C.link) } }) { pass = it }
            if (err.isNotEmpty()) Warn(err)
            Btn(if (busy) "Trenutak…" else if (new) "Napravi račun" else "Prijavi se", true, Modifier.fillMaxWidth(), !busy) {
                val m = mail.trim().lowercase(); err = if (!Regex("^[^\\s@<>\"]+@[^\\s@<>\"]+\\.[^\\s@<>\"]{2,}$").matches(m)) "Upiši ispravan e-mail." else if (pass.isEmpty()) "Upiši lozinku." else if (new && pass.length < 10) "Lozinka mora imati barem 10 znakova." else if (new && (pass.toSet().size == 1 || pass.lowercase() == m)) "Ta je lozinka prelaka za pogoditi." else ""
                if (err.isEmpty()) { busy = true; sc.launch { try { if (new) code = Store.register(m, pass) else { Store.login(m, pass); Store.activate() } } catch (e: Exception) { if (e is kotlinx.coroutines.CancellationException) throw e; err = errText(e) }; busy = false } }
            }
        }
        Column { TextButton({ new = !new; err = "" }) { Text(if (new) "Već imam račun" else "Napravi novi račun", color = C.link, fontSize = 16.sp) }; if (!new) TextButton({ openWeb(c) }) { Text("Zaboravio sam lozinku (otvara stranicu)", color = C.link, fontSize = 16.sp) } }
        if (new) Mute("Podaci se spremaju u bazu u Europskoj uniji. Vidi ih samo tvoj račun, a tehnički im može pristupiti i vlasnik ove stranice.")
    }
}
@Composable private fun Loading() { val sc = rememberCoroutineScope(); var busy by remember { mutableStateOf(true) }; LaunchedEffect(Unit) { Store.sync(); busy = false }
    Page { Spacer(Modifier.height(48.dp)); if (busy) { H1("Moj dan"); T("Učitavam…", color = C.mute) } else { H1("Ne mogu dohvatiti tvoje podatke"); T("Provjeri internet pa probaj ponovno. Ništa nije izgubljeno."); Btn("Probaj ponovno", true) { busy = true; sc.launch { Store.sync(); busy = false } } } } }
@Composable private fun Hello(d: Data) { var n by remember { mutableStateOf("") }; var cm by remember { mutableStateOf("") }; var kg by remember { mutableStateOf("") }; var err by remember { mutableStateOf("") }
    Page(40) { Spacer(Modifier.height(30.dp)); H1("Bok! Upoznajmo se."); T("Visinu i težinu koristim za izračun kalorija. Ciljeve biraš na stranici.", color = C.mute); Field("Kako se zoveš?", n) { n = it }
        Two({ m -> Field("Visina (cm)", cm, m, KeyboardType.Decimal) { cm = it } }, { m -> Field("Težina (kg)", kg, m, KeyboardType.Decimal) { kg = it } }); if (err.isNotEmpty()) Warn(err)
        Btn("Gotovo", true, Modifier.fillMaxWidth()) { val a = cm.replace(',', '.').toDoubleOrNull() ?: 0.0; val b = kg.replace(',', '.').toDoubleOrNull() ?: 0.0
            err = if (n.isBlank()) "Upiši ime." else if (a !in 120.0..230.0) "Upiši visinu u centimetrima, npr. 180." else if (b !in 35.0..300.0) "Upiši težinu u kilogramima, npr. 80." else ""
            if (err.isEmpty()) Store.saveSettings("name" to n.trim(), "profile" to d.settings.o("profile").with("cm" to a, "kg" to b)) } } }

/* ---- račun i podsjetnici ---- */
@Composable private fun Racun(ui: Ui, d: Data) {
    val c = LocalContext.current; val sc = rememberCoroutineScope(); val acc by Store.account.collectAsState(); val st by Store.state.collectAsState(); var v by remember { mutableIntStateOf(0) }; var sure by remember { mutableStateOf(false) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> v++; if (!ok) openNotifSettings(c) }
    val life = LocalLifecycleOwner.current; LaunchedEffect(Unit) { life.lifecycle.repeatOnLifecycle(Lifecycle.State.RESUMED) { v++ } }
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) { IBtn("l", "Natrag") { ui.tab = "home" }; H1("Postavke") }
    key(v) { Sec("Podsjetnici") { Card(gap = 16.dp) {
        if (!Reminders.allowed(c)) { Warn("Obavijesti nisu dopuštene, pa podsjetnici ne mogu stići."); Btn("Dopusti obavijesti", true) { if (Build.VERSION.SDK_INT >= 33) ask.launch(Manifest.permission.POST_NOTIFICATIONS) else openNotifSettings(c) } }
        val on = Reminders.on(c); Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) { T("Podsjećaj me", Modifier.weight(1f), w = FontWeight.Medium); Switch(on, { Reminders.set(c, on = it); v++ }, Modifier.semantics { contentDescription = "Podsjećaj me" }) }
        if (on) { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { Mute("Koliko prije obaveze"); Seg(listOf("0" to "Točno", "5" to "5 min", "10" to "10 min", "15" to "15 min", "30" to "30 min", "60" to "1 h"), "${Reminders.before(c)}", C.bg) { Reminders.set(c, before = it.toInt()); v++ } }
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { Mute("Jutarnji pregled dana"); Seg(listOf("" to "Ne treba", "07:00" to "7 h", "08:00" to "8 h", "09:00" to "9 h", "10:00" to "10 h", "11:00" to "11 h"), Reminders.morning(c), C.bg) { Reminders.set(c, morning = it); v++ } }
            Mute("Podsjećam na stvari kojima si upisao vrijeme. Ono što program sam smješta miče se kroz dan, pa za to nema podsjetnika."); if (Reminders.allowed(c)) Btn("Pošalji probni podsjetnik", bg = C.bg) { Reminders.test(c) } }
        Mute("Ako podsjetnici kasne, isključi štednju baterije za Moj dan."); Btn("Otvori postavke aplikacije", bg = C.bg) { c.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.packageName))) }
    } } }
    val today = d.calDay(); if (d.wakeAt(today).isNotEmpty()) Sec("Buđenje") { Btn("Ispravi buđenje (${d.wakeAt(today)})") { ui.sheet = Sheet.Wake(today) } }
    Sec("Stranica") { Card { T("Isti podaci su i na stranici, npr. za rad na računalu."); Btn("Otvori stranicu", bg = C.bg) { openWeb(c) } } }
    Sec("Račun") { Card { T(acc?.email ?: "", w = FontWeight.SemiBold); if (st.ok) Mute(st.text.ifEmpty { "Spajam se…" }) else Warn(st.text)
        Btn(if (sure) "Nije sve spremljeno. Svejedno?" else "Odjavi se", bg = C.bg) { sc.launch { if (!sure) { Store.sync(); if (Store.waiting() > 0) { sure = true; return@launch } }; ui.tab = "home"; ui.drafts.clear(); Store.logout() } } }; Mute("Moj dan ${BuildConfig.VERSION_NAME} za Android") }
}
private fun openNotifSettings(c: Context) { c.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, c.packageName)) }
