package hr.mojdan.app

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject

/** Upisano ostaje zapamćeno ako se obrazac zatvori klikom sa strane. */
class Draft(init: Map<String, String>, days: List<Int> = emptyList()) { val v = mutableStateMapOf<String, String>().apply { putAll(init) }; var days by mutableStateOf(days); operator fun get(k: String) = v[k] ?: ""; operator fun set(k: String, x: String) { v[k] = x } }

@OptIn(ExperimentalMaterial3Api::class) @Composable fun Sheets(ui: Ui, d: Data) {
    val s = ui.sheet ?: return; val st = rememberModalBottomSheetState(true); val c = LocalContext.current
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
    val close = { ui.sheet = null }
    /* za obavijesti pitamo tek kad ima smisla: kad se spremi nešto s vremenom */
    val saved = { timed: Boolean -> ui.sheet = null; if (timed && Build.VERSION.SDK_INT >= 33 && !Reminders.allowed(c)) ask.launch(Manifest.permission.POST_NOTIFICATIONS) }
    ModalBottomSheet({ if (ui.sheet === s) ui.sheet = null }, sheetState = st, containerColor = C.bg, contentColor = C.ink, shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp)) {
        key(s) { Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 24.dp), Arrangement.spacedBy(16.dp)) { when (s) {
            Sheet.Add -> Add(ui, d); is Sheet.Item -> Item(ui, d, s.it, saved, close); is Sheet.Daily -> DailyF(ui, s.it, s.key, close); is Sheet.Wake -> Wake(ui, d, s.key); Sheet.Work -> Work(ui, d); Sheet.Sched -> Sched(ui, d, saved, close)
            is Sheet.Info -> Info(ui, d, s); is Sheet.Move -> Move(d, s.i, close); is Sheet.Log -> LogF(d, s.i, close); is Sheet.Skip -> Skip(d, s.i, close) } } }
    }
}
@Composable private fun Big(t: String, sub: String = "", go: () -> Unit) = Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(C.card).clickable(onClick = go).padding(18.dp, 15.dp)) { T(t, w = FontWeight.SemiBold); if (sub.isNotEmpty()) Mute(sub) }
@Composable private fun Foot(label: String, err: String, save: () -> Unit, cancel: () -> Unit) { if (err.isNotEmpty()) Warn(err); Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) { Btn(label, true, Modifier.weight(1f), go = save); Btn("Odustani", go = cancel) } }
@Composable private fun Del(id: String, done: () -> Unit) { var sure by remember { mutableStateOf(false) }; Btn(if (sure) "Sigurno?" else "Obriši") { if (sure) { Store.apply(Change(emptyList(), listOf(id))); done() } else sure = true } }
@Composable private fun Avoid(c: Clash?, set: (String) -> Unit) { if (c != null) { Warn(c.msg); c.free?.let { f -> Btn("Stavi u ${fmt(f)}") { set(fmt(f)) } } } }

@Composable private fun Add(ui: Ui, d: Data) { H2("Što dodaješ?"); fun n(k: String) { ui.sheet = Sheet.Item(obj("kind" to k)) }
    Big("Termin", "Točan datum i sat") { n("event") }; Big("Zadatak", "Jednom, program mu može sam naći vrijeme") { n("task") }; Big("Rutina", "Ponavlja se na dane koje odabereš") { n("routine") }
    if (d.kind("routine").any { catOf(it) == "tr" }) Big("Trening", "Odaberi složeni trening, dan i vrijeme") { ui.sheet = Sheet.Sched }
    Big("Dnevni zadatak", "Samo kvačica, bez vremena") { ui.sheet = Sheet.Daily(null, addDays(d.today(), ui.offset)) } }

private val FLEXO = listOf("no" to "Neodgodivo", "maybe" to "Ako baš mora", "yes" to "Odgodivo")
@Composable private fun Item(ui: Ui, d: Data, x: JSONObject, saved: (Boolean) -> Unit, close: () -> Unit) {
    val k = x.s("kind"); val id = x.s("id"); val key = "item:" + id.ifEmpty { k }; val back = remember { key in ui.drafts }; val work = k == "task" && x.s("cat") == "ps"
    var f by remember { mutableStateOf(ui.drafts.getOrPut(key) { fresh(ui, d, x) }) }; var err by remember { mutableStateOf("") }; var ack by remember { mutableStateOf("") }
    fun make() = x.with("title" to f["title"].trim(), "cat" to f["cat"], "flex" to f["flex"], "dur" to (f["dur"].toIntOrNull() ?: 0), "time" to f["time"]).apply { put("id", id)
        if (k == "routine") put("days", JSONArray(f.days)) else put("date", f["date"])
        val dur = n("dur"); put("min", if (k == "event") dur else (f["min"].toIntOrNull() ?: dur).coerceIn(1, maxOf(1, dur))); put("prio", f["prio"].toIntOrNull() ?: 2)
        if (k != "event") put("from", f["from"]); if (k == "task") put("due", f["due"]) }
    H2(if (id.isNotEmpty()) "Uredi" else when (k) { "routine" -> "Nova rutina"; "task" -> "Novi zadatak"; else -> "Novi termin" })
    if (back) Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, androidx.compose.ui.Alignment.CenterVertically) { Mute("Nastavljaš gdje si stao."); Btn("Ispočetka") { f = fresh(ui, d, x).also { ui.drafts[key] = it } } }
    Field("Naziv", f["title"]) { f["title"] = it }
    Pick("Kategorija", CAT.entries.filter { it.key != "tr" || f["cat"] == "tr" }.map { it.key to it.value }.reversed(), f["cat"]) { if (!work) f["cat"] = it }
    if (k != "routine") Two({ m -> DateField(if (k == "task") "Od kojeg dana" else "Datum", f["date"], m) { f["date"] = it } }, { m -> TimeField(if (k == "event") "Vrijeme" else "Vrijeme (po želji)", f["time"], m, k != "event") { f["time"] = it } })
    else { DaysField(f.days) { f.days = it }; TimeField("Vrijeme (prazno = program sam nađe)", f["time"], clear = true) { f["time"] = it } }
    Field("Trajanje (min)", f["dur"], kb = KeyboardType.Number) { f["dur"] = it }
    Pick("Može li se odgoditi?", FLEXO, f["flex"]) { f["flex"] = it }
    if (k != "event") { var more by remember { mutableStateOf(f["from"].isNotEmpty() || f["due"].isNotEmpty()) }
        if (!more) Btn("Više mogućnosti") { more = true } else { Pick("Važnost", listOf("1" to "Visoka", "2" to "Srednja", "3" to "Niska"), f["prio"]) { f["prio"] = it }
            Two({ m -> Field("Najmanje, kad je gužva (min)", f["min"], m, KeyboardType.Number) { f["min"] = it } }, { m -> TimeField("Ne prije", f["from"], m, true) { f["from"] = it } }); if (k == "task") DateField("Rok (po želji)", f["due"], clear = true) { f["due"] = it } } }
    val clash = d.clashFor(make()); Avoid(clash) { f["time"] = it }
    val done = { ui.drafts.remove(key); Unit }
    if (id.isNotEmpty()) Del(id) { done(); close() }
    Foot(if (clash != null && ack == clash.msg) "Svejedno spremi" else "Spremi", err, {
        val dur = f["dur"].toIntOrNull() ?: 0
        err = if (f["title"].isBlank()) "Upiši naziv." else if (dur !in 1..960) "Trajanje mora biti od 1 do 960 min." else if (k == "event" && f["time"].isEmpty()) "Upiši vrijeme." else if (k == "routine" && f.days.isEmpty() && catOf(x) != "tr") "Odaberi barem jedan dan." else if (k != "routine" && f["date"].isEmpty()) "Upiši datum." else ""
        if (err.isEmpty()) { if (clash != null && ack != clash.msg) ack = clash.msg else { val o = make(); if (id.isEmpty()) o.put("id", newId()); Store.save(o); done(); saved(o.on("time")) } }
    }, { done(); close() })
}
private fun fresh(ui: Ui, d: Data, x: JSONObject): Draft { val k = x.s("kind"); val old = x.s("id").isNotEmpty(); val dur = x.n("dur").let { if (it > 0) it else 30 }
    return Draft(mapOf("title" to x.s("title"), "cat" to if (old) catOf(x) else "ob", "flex" to if (old) flexOf(x) else if (k == "event") "no" else "yes", "dur" to "$dur", "time" to x.s("time"), "date" to if (old) x.s("date") else addDays(d.today(), ui.offset), "min" to "${x.n("min").let { if (it > 0) it else minOf(15, dur) }}", "prio" to "${x.n("prio").let { if (it > 0) it else 2 }}", "from" to x.s("from"), "due" to x.s("due")), if (old) x.ints("days") else listOf(0, 1, 2, 3, 4, 5, 6)) }

@Composable private fun Sched(ui: Ui, d: Data, saved: (Boolean) -> Unit, close: () -> Unit) {
    val ps = d.kind("routine").filter { catOf(it) == "tr" }; var id by remember { mutableStateOf(ps.first().s("id")) }; val p = ps.find { it.s("id") == id } ?: return
    var rep by remember { mutableStateOf("one") }; var date by remember { mutableStateOf(addDays(d.today(), ui.offset)) }; var days by remember(id) { mutableStateOf(p.ints("days")) }; var time by remember { mutableStateOf("") }; var flex by remember(id) { mutableStateOf(flexOf(p)) }; var err by remember { mutableStateOf("") }; var ack by remember { mutableStateOf("") }
    H2("Trening u raspored"); Pick("Koji trening", ps.map { it.s("id") to it.s("title") }, id) { id = it }; Pick("Koliko često", listOf("one" to "Jednom", "week" to "Svaki tjedan"), rep) { rep = it }
    if (rep == "one") DateField("Dan", date) { date = it } else DaysField(days) { days = it }
    TimeField("Vrijeme (prazno = program ga sam smjesti)", time, clear = true) { time = it }; Pick("Može li se odgoditi?", FLEXO, flex) { flex = it }
    val c = d.clashFor(if (rep == "week") p.with("days" to JSONArray(days), "time" to time) else p.with("kind" to "event", "date" to date, "time" to time)); Avoid(c) { time = it }
    Foot(if (c != null && ack == c.msg) "Svejedno spremi" else "Spremi", err, {
        val o = d.ov(date).optJSONObject(id); err = if (rep == "one" && (dow(date) in p.ints("days") && o?.on("skip") != true || o?.on("add") == true && !o.on("skip"))) "Taj dan već imaš ovaj trening." else ""
        if (err.isEmpty()) { if (c != null && ack != c.msg) ack = c.msg else { if (rep == "week") Store.save(p.with("days" to JSONArray(days), "time" to time, "flex" to flex)) else Store.save(obj("id" to "ov-$date", "kind" to "ov", "date" to date, "m" to d.ov(date).with(id to obj("add" to true, "time" to time, "flex" to flex)))); saved(time.isNotEmpty()) } } }, close)
}
@Composable private fun DailyF(ui: Ui, x: JSONObject?, key: String, close: () -> Unit) { val dk = "daily:" + (x?.s("id") ?: ""); val f = remember { ui.drafts.getOrPut(dk) { Draft(mapOf("title" to (x?.s("title") ?: ""), "rep" to if (x?.on("date") == true) "one" else "all")) } }; var err by remember { mutableStateOf("") }; val day = x?.s("date")?.ifEmpty { null } ?: key; val end = { ui.drafts.remove(dk); close() }
    H2("Dnevni zadatak"); Field("Naziv", f["title"]) { f["title"] = it }; Pick("Ponavljanje", listOf("all" to "Svaki dan", "one" to "Samo ${short(day)}"), f["rep"]) { f["rep"] = it }; if (x != null) Del(x.s("id"), end)
    Foot("Spremi", err, { if (f["title"].isBlank()) err = "Upiši naziv." else { Store.save((x ?: JSONObject()).with("kind" to "daily", "id" to (x?.s("id") ?: newId()), "title" to f["title"].trim(), "date" to if (f["rep"] == "one") day else null)); end() } }, end) }
@Composable private fun Wake(ui: Ui, d: Data, key: String) { val now = d.nowLocal().let { it.hour * 60 + it.minute }; val isNow = key == d.calDay(); var w by remember { mutableStateOf(d.wakeAt(key).ifEmpty { if (isNow) fmt(now) else "" }) }; var s by remember { mutableStateOf(d.settings.o("sleeps").s(key)) }; var err by remember { mutableStateOf("") }
    H2(if (isNow) "Kad si se probudio?" else "Spavanje, ${short(key)}"); Two({ m -> TimeField("Probudio sam se", w, m) { w = it } }, { m -> TimeField("Zaspao sam (po želji)", s, m, true) { s = it } })
    Foot("Spremi", err, { err = if (w.isEmpty()) "Upiši kad si se probudio." else if (isNow && hm(w) > now + 5) "To vrijeme još nije došlo." else ""
        if (err.isEmpty()) { fun cap(o: JSONObject, v: String): JSONObject { val m = o.copy().put(key, v); return JSONObject().apply { m.keyList().filter { m.on(it) }.sorted().takeLast(90).forEach { put(it, m.s(it)) } } }
            Store.saveSettings("wakes" to cap(d.settings.o("wakes"), w), "sleeps" to cap(d.settings.o("sleeps"), s)); ui.sheet = null; val n = Store.data.value; if (key == n.today()) ui.startDeal(n.startDeal(key, "wake", false)) } }, { ui.sheet = null }) }
@Composable private fun Work(ui: Ui, d: Data) { var t by remember { mutableStateOf("Posao") }; var from by remember { mutableStateOf(d.nowLocal().let { fmt(it.hour * 60 + it.minute) }) }; var h by remember { mutableStateOf("2") }; var err by remember { mutableStateOf("") }
    H2("Uletio mi posao"); Field("Što", t) { t = it }; Two({ m -> TimeField("Od", from, m) { from = it } }, { m -> Field("Koliko sati", h, m, KeyboardType.Decimal) { h = it } })
    Foot("Spremi", err, { val dur = jr((h.replace(',', '.').toDoubleOrNull() ?: 0.0) * 60); if (dur !in 1..960) err = "Upiši početak i trajanje." else { val k = d.today(); Store.save(obj("id" to newId(), "kind" to "event", "cat" to "ps", "flex" to "no", "title" to t.trim().ifEmpty { "Posao" }, "time" to from, "dur" to dur, "date" to k)); ui.sheet = null; ui.startDeal(Store.data.value.startDeal(k, "work", false)) } }, { ui.sheet = null }) }

@Composable private fun Info(ui: Ui, d: Data, s: Sheet.Info) {
    val i = d.dayItems(s.key).find { it.id == s.id } ?: run { T("Ovo je još na današnjem rasporedu. Otvori ga u današnjem danu."); return }
    H2(i.title); Mute(listOf(CAT[i.cat] ?: "", if (s.s != null && s.e != null) "${fmt(s.s)} do ${fmt(s.e)}" else "", FLEX[i.flex]!!.lowercase(), if (i.it.on("due")) "rok ${short(i.it.s("due"))}" else "").filter { it.isNotEmpty() }.joinToString(" · "))
    if (i.cat == "tr") { val l = i.it.list("exs"); if (l.isNotEmpty()) T(l.joinToString("\n") { exTxt(it) }) }
    Big(if (i.done) "Vrati kao neobavljeno" else if (i.cat == "tr") "Odradio sam" else "Obavljeno") { ui.sheet = null; ui.toggle(i) }
    if (!i.done) Big("Pomakni") { ui.sheet = Sheet.Move(i) }; if (!i.done && i.cat == "tr") Big("Nisam trenirao") { ui.sheet = Sheet.Skip(i) }
    Big("Uredi", if (i.kind == "routine") "Mijenja sva ponavljanja" else "") { ui.edit(i.it) }
    if (!i.done) Big("Otkaži", if (i.kind == "routine") "Samo za ovaj dan" else "") { Store.apply(Store.data.value.applyRows(s.key, listOf(DealRow(i.id, "cancel")))); ui.sheet = null }
}
@Composable private fun Move(d: Data, i: Inst, close: () -> Unit) { var date by remember { mutableStateOf(i.key) }; var time by remember { mutableStateOf(i.s?.let(::fmt) ?: "") }; var err by remember { mutableStateOf("") }; var ack by remember { mutableStateOf("") }
    H2("Pomakni: ${i.title}"); Two({ m -> DateField("Dan", date, m) { date = it } }, { m -> TimeField("Vrijeme", time, m, i.kind != "event") { time = it } }); val c = if (time.isNotEmpty()) d.clash(date, hm(time), i.dur + i.tail, i.id) else null; Avoid(c) { time = it }
    Foot(if (c != null && ack == c.msg) "Svejedno spremi" else "Spremi", err, { err = if (date != i.key && i.kind == "routine" && dow(date) in i.it.ints("days")) "Taj dan to već imaš." else if (i.kind == "event" && time.isEmpty()) "Upiši vrijeme." else ""
        if (err.isEmpty()) { if (c != null && ack != c.msg) ack = c.msg else { Store.apply(d.applyRows(i.key, listOf(DealRow(i.id, if (date == i.key) "today" else "day", date, time)))); close() } } }, close) }
@Composable private fun LogF(d: Data, i: Inst, close: () -> Unit) { val now = d.nowLocal().let { it.hour * 60 + it.minute }; var dur by remember { mutableStateOf("") }; var start by remember { mutableStateOf(fmt(i.s ?: maxOf(0, now - i.dur))) }; var ready by remember { mutableStateOf("") }; var rpe by remember { mutableStateOf("2") }; var note by remember { mutableStateOf("") }; var err by remember { mutableStateOf("") }
    H2("Kako je prošlo?"); T(i.title, w = FontWeight.SemiBold); Two({ m -> Field("Stvarno trajalo (min)", dur, m, KeyboardType.Number, "plan ${i.dur}") { dur = it } }, { m -> TimeField("Počeo u", start, m) { start = it } }); Field("Put doma i tuš (min), po želji", ready, kb = KeyboardType.Number) { ready = it }
    Pick("Koliko teško", listOf("1" to "Lagano", "2" to "Srednje", "3" to "Teško", "4" to "Do kraja"), rpe) { rpe = it }; Field("Bilješka (po želji)", note) { note = it }; val n = dur.toIntOrNull() ?: 0
    if (n in 1..600) Mute("U kalorije ide oko ${d.kcalFor(i.it, n, rpe.toInt())} kcal."); if (i.it.list("exs").isNotEmpty()) Mute("Vježbe i serije upisujem prema planu. Ispraviti ih možeš na stranici.")
    Foot("Spremi", err, { val r = ready.toIntOrNull(); err = if (n !in 1..600) "Upiši koliko je stvarno trajalo." else if (ready.isNotEmpty() && (r == null || r !in 1..480)) "Provjeri minute za put i tuš." else ""; if (err.isEmpty()) { Store.apply(d.logTraining(i.it, i.key, n, start, r, rpe.toInt(), note.trim())); close() } }, close) }
@Composable private fun Skip(d: Data, i: Inst, close: () -> Unit) { var a by remember { mutableStateOf("day") }; var date by remember { mutableStateOf(addDays(i.key, 1)) }; var time by remember { mutableStateOf("") }; var note by remember { mutableStateOf("") }; var err by remember { mutableStateOf("") }
    H2("Nisi trenirao"); Pick("Što s treningom?", listOf("day" to "Prebaci na drugi dan", "cancel" to "Preskoči ga"), a) { a = it }; if (a == "day") Two({ m -> DateField("Dan", date, m) { date = it } }, { m -> TimeField("Vrijeme (po želji)", time, m, true) { time = it } }); Field("Zašto (po želji)", note) { note = it }
    Foot("Spremi", err, { err = if (a == "day" && date <= i.key) "Odaberi neki kasniji dan." else if (a == "day" && i.kind == "routine" && dow(date) in i.it.ints("days")) "Taj dan već imaš ovaj trening. Odaberi drugi." else ""
        if (err.isEmpty()) { Store.apply(d.applyRows(i.key, listOf(DealRow(i.id, a, date, time)), listOf(obj("id" to newId(), "kind" to "log", "plan" to i.id, "date" to i.key, "title" to i.title, "skipped" to true, "note" to note.trim(), "dur" to 0)))); close() } }, close) }
