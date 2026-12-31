package hr.mojdan.app

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.LocalDate
import java.time.YearMonth

val BLUE = Brush.linearGradient(listOf(Color(0xFF2A7BFF), Color(0xFF0B5BE8)))

/* ---- početna ---- */
@Composable fun Home(ui: Ui, d: Data) {
    val t = d.today(); val day = d.day(t); val left = d.left(day); val lock = d.locked(); val h = d.nowLocal().hour; val name = d.settings.s("name")
    val free = maxOf(0, day.end - day.start - left.sumOf { it.e + it.t - maxOf(it.s, day.start) })
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
        Box(Modifier.size(52.dp).clip(CircleShape).background(C.ink).clickable { ui.tab = "rac" }.semantics { contentDescription = "Račun i postavke" }, Alignment.Center) { T(name.trim().take(1).uppercase().ifEmpty { "?" }, size = 20.sp, color = C.bg) }
        Column(Modifier.weight(1f)) { Mute(if (h in 4..10) "Dobro jutro" else if (h in 11..17) "Dobar dan" else "Dobra večer"); T(name, size = 19.sp, w = FontWeight.SemiBold, lines = 1) }
        IBtn("gear", "Postavke") { ui.tab = "rac" }
    }
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        H1(if (left.isNotEmpty()) "Danas te čeka još ${stvari(left.size)}" else if (day.done.isNotEmpty()) "Sve za danas je obavljeno" else "Danas je slobodan dan")
        T("${DAYL[dow(t)]}, ${long(t)}" + if (left.isNotEmpty()) ". Slobodno ti ostaje oko ${mins(jr(free / 15.0) * 15)}." else "", color = C.mute)
    }
    val st by Store.state.collectAsState(); if (!st.ok) Warn(st.text)
    d.wakeKey()?.let { k -> Card { H2("Kad si se probudio?"); Mute("Od toga slažem ostatak dana."); Btn("Upiši buđenje", true) { ui.sheet = Sheet.Wake(k) } } }
    UndoCard(d)
    AskReady(ui, d); day.all.filter { it.cat == "tr" }.forEach { InjAsk(ui, d, it, true) }
    val cats = CAT.keys.filter { c -> left.any { it.i.cat == c } }; val f = ui.hf.takeIf { it in cats } ?: "sve"
    if (cats.size > 1) Seg(listOf("sve" to "Sve") + cats.map { it to CAT[it]!! }, f) { ui.hf = it }
    val show = left.filter { f == "sve" || it.i.cat == f }
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        val cells: List<PlanRow?> = show.take(7) + if (lock) emptyList() else listOf(null)
        for (pair in cells.chunked(2)) Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), Arrangement.spacedBy(12.dp)) {
            for (r in pair) if (r != null) Act(r, r === show.first(), Modifier.weight(1f).fillMaxHeight()) { ui.sheet = Sheet.Info(r.i.id, t, r.s, r.e) }
            else Column(Modifier.weight(1f).fillMaxHeight().heightIn(min = 90.dp).clip(RoundedCornerShape(28.dp)).border(BorderStroke(1.5.dp, C.line), RoundedCornerShape(28.dp)).clickable { ui.offset = 0; ui.sheet = Sheet.Add }, Arrangement.Center, Alignment.CenterHorizontally) { Ic("plus"); Mute("Dodaj") }
            if (pair.size == 1) Spacer(Modifier.weight(1f))
        }
        if (show.size > 7) Mute("i još ${show.size - 7}")
    }
    if (!lock && d.items["live"] == null) day.rows.find { it.i.cat == "tr" }?.let { r -> Btn("Pokreni trening: ${r.i.title}", true) { ui.startLive(d, r.i.it) } }
    if (day.out.isNotEmpty()) Warn("Ne stane: " + day.out.joinToString { it.title })
    if (left.zipWithNext().any { (a, b) -> a.e + a.t > b.s }) Warn("Neke se stvari preklapaju, pogledaj Obaveze.")
    val due = d.kind("task").filter { it.s("cat") == "ps" && !it.on("doneOn") && it.on("due") && it.s("due") <= t }
    if (due.isNotEmpty()) Mute("Posao: " + due.joinToString { "„${it.s("title")}“ " + if (it.s("due") < t) "kasni" else "ima rok danas" } + ".")
    d.activeInj().let { if (it.isNotEmpty()) Mute("Pazi na: " + it.joinToString { x -> x.s("title") } + ".") }
    Dailies(ui, d, t)
    val goals = d.goals(); if (goals.isNotEmpty()) Sec("Ciljevi ovaj tjedan") { Card(gap = 16.dp) { for (g in goals) Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp)) { T(g.title, Modifier.weight(1f)); if (g.planned) T("${g.n} od ${g.of}", w = FontWeight.SemiBold) else Mute("nije u rasporedu") }
        Meter(g.n.toFloat() / maxOf(1, g.of), C.c(g.cat)) } } }
    if (lock) Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { Btn("Pročitao sam", true, Modifier.fillMaxWidth()) { Store.saveSettings("read" to d.today()) }; Mute("Kad ovo pročitaš, otključa se ostatak aplikacije.") }
}
@Composable private fun Act(r: PlanRow, hot: Boolean, m: Modifier, go: () -> Unit) {
    val ink = if (hot) Color.White else C.ink; val c = C.c(r.i.cat)
    Column(m.clip(RoundedCornerShape(28.dp)).then(if (hot) Modifier.background(BLUE) else Modifier.background(C.card)).clickable(onClick = go).padding(16.dp), Arrangement.spacedBy(22.dp)) {
        Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween) {
            Box(Modifier.size(38.dp).clip(CircleShape).background(if (hot) Color.White.copy(.22f) else c.copy(.18f)), Alignment.Center) { Ic(r.i.cat, if (hot) Color.White else c, 20.dp) }
            Box(Modifier.size(38.dp).clip(CircleShape).border(1.dp, if (hot) Color.White.copy(.4f) else C.line, CircleShape), Alignment.Center) { Ic("arr", ink, 18.dp) }
        }
        Column { T(r.i.title, size = 17.sp, w = FontWeight.SemiBold, color = ink, lines = 3); T(fmt(r.s), size = 25.sp, color = ink); T(mins(r.e - r.s), size = 14.sp, color = if (hot) Color.White.copy(.85f) else C.mute) }
    }
}
@Composable fun UndoCard(d: Data) { d.undoText()?.let { l -> Card { Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) { H2("Promijenjeno", Modifier.weight(1f)); Btn("Vrati", bg = C.bg) { Store.apply(Store.data.value.undo()) } }; l.forEach { T(it) } } } }
@Composable fun Dailies(ui: Ui, d: Data, key: String) { val l = d.dailies(key); if (l.isEmpty() && ui.tab == "home") return
    Sec("Dnevni zadaci", { if (!d.locked()) Btn("Dodaj") { ui.sheet = Sheet.Daily(null, key) } }) { if (l.isEmpty()) Mute("Male navike za kvačicu, bez vremena.") else Card(gap = 2.dp) { for (x in l) { val ok = x.o("done").on(key)
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) { Done(x.s("title"), ok, Modifier.weight(1f).clickable { ui.sheet = Sheet.Daily(x, key) }); Check(ok, x.s("title")) { Store.apply(Store.data.value.toggle(x.s("id"), key)) } } } } } }
@Composable private fun Done(t: String, ok: Boolean, m: Modifier = Modifier) = androidx.compose.material3.Text(t, m.alpha(if (ok) .55f else 1f), fontFamily = Geist, fontWeight = FontWeight.Medium, fontSize = 16.sp, textDecoration = if (ok) TextDecoration.LineThrough else null)

/* ---- obaveze ---- */
@Composable fun Obaveze(ui: Ui, d: Data) {
    H1("Obaveze"); Seg(listOf("dan" to "Dan", "sve" to "Sve upisano"), ui.view) { ui.view = it }
    if (ui.view == "sve") return Sve(ui, d)
    val t = d.today(); val key = addDays(t, ui.offset); val wd = (dow(key) + 6) % 7; val day = d.day(key, d.carried(key))
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) { H2(dayName(key, t)); Mute("${DAYL[dow(key)]}, ${long(key)}") }
        IBtn("l", "Prethodni tjedan") { ui.offset -= 7 }; if (ui.offset != 0) Btn("Danas") { ui.offset = 0 }; IBtn("r", "Sljedeći tjedan") { ui.offset += 7 }
    }
    Row(Modifier.fillMaxWidth()) { for (i in 0..6) { val k = addDays(key, i - wd); val on = k == key
        Column(Modifier.weight(1f).clip(RoundedCornerShape(20.dp)).background(if (on) C.acc else Color.Transparent).clickable { ui.offset = daysBetween(t, k) }.semantics { contentDescription = DAYL[dow(k)] + " " + long(k) }.padding(vertical = 9.dp), Arrangement.spacedBy(3.dp), Alignment.CenterHorizontally) {
            T(DAYS[dow(k)], size = 13.sp, color = if (on) Color.White else C.mute); T("${LocalDate.parse(k).dayOfMonth}", size = 18.sp, w = FontWeight.Medium, color = if (on) Color.White else C.ink); Dots(d, k, if (on) Color.White else null) } } }
    if (ui.offset == 0) Wrap { Btn("Uletio mi posao", true) { ui.sheet = Sheet.Work }; Btn("Presloži dan") { ui.startDeal(d.startDeal(t, "manual", true)) } }
    if (ui.offset == 0) UndoCard(d)
    if (day.rows.isNotEmpty()) Sec("Na što ide dan") { val total = maxOf(1, day.end - day.wake); val sum = CAT.keys.associateWith { c -> day.rows.filter { it.i.cat == c }.sumOf { it.e - it.s } }.filter { it.value > 0 }
        Row(Modifier.fillMaxWidth().height(12.dp).clip(CircleShape).background(C.soft)) { for ((c, v) in sum) Box(Modifier.weight(v.toFloat()).fillMaxHeight().background(C.c(c))); val rest = total - sum.values.sum(); if (rest > 0) Spacer(Modifier.weight(rest.toFloat())) }
        Wrap(12.dp) { for ((c, v) in sum) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) { Dot(C.c(c)); Mute("${CAT[c]} ${mins(v)}") } } }
    Sec("Raspored") { if (day.rows.isEmpty() && day.done.none { it.s != null }) Card { T(if (day.done.isEmpty()) "Ovaj dan je prazan." else "Sve iz rasporeda je obavljeno."); Btn("Dodaj obavezu", true) { ui.sheet = Sheet.Add } } else Timeline(ui, d, day, key) }
    if (day.out.isNotEmpty()) Sec("Ne stane u ovaj dan") { Card(gap = 2.dp) { day.out.forEach { Line(ui, it) } }; if (ui.offset == 0) Btn("Dogovori što s time") { ui.startDeal(d.startDeal(t, "manual", true)) } }
    Dailies(ui, d, key)
    if (day.done.isNotEmpty()) Sec("Gotovo") { Card(gap = 2.dp) { day.done.forEach { Line(ui, it) } } }
}
@Composable private fun Line(ui: Ui, i: Inst) = Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) { Dot(C.c(i.cat)); Column(Modifier.weight(1f).clickable { ui.sheet = Sheet.Info(i.id, i.key, i.s, i.s?.plus(i.dur)) }.padding(vertical = 6.dp)) { Done(i.title, i.done); Mute(mins(i.dur)) }; Check(i.done, i.title) { ui.toggle(i) } }
@Composable private fun Dots(d: Data, k: String, c: Color?) { val s = d.dayItems(k).map { it.cat }.toSet(); Row(Modifier.height(5.dp), Arrangement.spacedBy(3.dp)) { CAT.keys.filter { it in s }.forEach { Dot(c ?: C.c(it), 5.dp) } } }

private class Slot(val r: PlanRow, val col: Int) { var of = 1 }
@Composable private fun Timeline(ui: Ui, d: Data, day: Day, key: String) {
    val rows = (day.rows + day.done.filter { it.s != null }.map { PlanRow(it, it.s!!, it.s + it.dur, 0, done = true) }).sortedBy { it.s }
    val a = Math.floorDiv(minOf(day.wake, rows.minOf { it.s }), 60) * 60; val z = -Math.floorDiv(-maxOf(day.end, rows.maxOf { it.e + it.t }), 60) * 60
    val slots = ArrayList<Slot>(); run { var g = ArrayList<Slot>(); var ge = 0; fun flush() { g.forEach { x -> x.of = g.maxOf { it.col } + 1 }; slots += g; g = ArrayList() }
        for (r in rows) { if (g.isNotEmpty() && r.s >= ge) flush(); if (g.isEmpty()) ge = 0; val used = g.filter { it.r.e + it.r.t > r.s }.map { it.col }; var c = 0; while (c in used) c++; g.add(Slot(r, c)); ge = maxOf(ge, r.e + r.t) }; if (g.isNotEmpty()) flush() }
    fun y(m: Int): Dp = ((m - a) * 1.1f).dp
    BoxWithConstraints(Modifier.fillMaxWidth().height(y(z) + 20.dp)) {
        val lane = maxWidth - 52.dp
        for (m in a..z step 60) { Mute(fmt(m), Modifier.offset(y = y(m))); Box(Modifier.offset(52.dp, y(m) + 9.dp).width(lane).height(1.dp).background(C.line)) }
        for (x in slots) { val r = x.r; val w = lane / x.of; val hh = maxOf(30.dp, y(r.e) - y(r.s)); val left = 52.dp + w * x.col; val top = y(r.s) + 9.dp; val c = C.c(r.i.cat)
            if (r.t > 0) Box(Modifier.offset(left, top + hh).width(w).height(maxOf(4.dp, y(r.e + r.t) - y(r.s) - hh)).padding(1.dp).clip(RoundedCornerShape(12.dp)).border(1.dp, c.copy(.6f), RoundedCornerShape(12.dp)).padding(horizontal = 10.dp), Alignment.CenterStart) { if (r.t >= 22) T("spreman oko ${fmt(r.e + r.t)}", size = 12.sp, color = C.mute, lines = 1) }
            Column(Modifier.offset(left, top).width(w).height(hh).padding(1.dp).alpha(if (r.done) .5f else 1f).clip(RoundedCornerShape(12.dp)).background(c.copy(if (r.i.flex == "no") .42f else .2f)).clickable { ui.sheet = Sheet.Info(r.i.id, key, r.s, r.e) }.padding(horizontal = 10.dp, vertical = 4.dp)) {
                val time = "${fmt(r.s)} do ${fmt(r.e)}" + (if (!r.done && r.e - r.s < r.i.dur) ", skraćeno" else "") + if (r.done) ", gotovo" else ""
                if (hh < 46.dp) T("${r.i.title}  ·  $time", size = 14.sp, w = FontWeight.Medium, lines = 1) else { T(r.i.title, size = 15.sp, w = FontWeight.SemiBold, lines = if (hh > 70.dp) 2 else 1); T(time, size = 13.sp, color = C.mute, lines = 1) } } }
        if (key == d.today()) { val n = d.nowMin(key); if (n in a..z) Row(Modifier.offset(46.dp, y(n) + 4.dp).width(lane + 6.dp), verticalAlignment = Alignment.CenterVertically) { Dot(C.ink, 10.dp); Box(Modifier.weight(1f).height(2.dp).background(C.ink)) } }
    }
    Mute("Puna boja je neodgodivo, svijetla se može pomaknuti. Spavanje do ${fmt(day.end)}.")
}
@Composable private fun Sve(ui: Ui, d: Data) {
    val t = d.today(); var any = false
    for ((k, n) in listOf("event" to "Termini", "task" to "Zadaci", "routine" to "Rutine i treninzi", "daily" to "Dnevni zadaci")) {
        val l = d.kind(k).filter { !it.on("cancelled") && !(k == "task" && (it.on("doneOn") || !it.on("date"))) && !(k == "event" && it.s("date") < t) && !(k == "daily" && it.on("date") && it.s("date") < t) }.sortedBy { it.s("date") + it.s("time") }
        if (l.isEmpty()) continue; any = true
        Sec(n) { Card(gap = 4.dp) { for (x in l) Row(Modifier.fillMaxWidth().clickable { ui.edit(x) }.padding(vertical = 8.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) { Dot(C.c(catOf(x))); Column(Modifier.weight(1f)) { T(x.s("title"), w = FontWeight.Medium)
            Mute(if (k == "daily") (if (x.on("date")) short(x.s("date")) else "svaki dan") else listOf(if (k == "routine") daysTxt(x.ints("days")) else short(x.s("date")), if (x.on("time")) "u ${x.s("time")}" else "", mins(x.n("dur")), FLEX[flexOf(x)]!!.lowercase()).filter { it.isNotEmpty() }.joinToString(" · ")) }; Ic("r", C.mute, 18.dp) } } }
    }
    if (!any) Card { T("Još ništa nije upisano."); Btn("Dodaj prvu obavezu", true) { ui.sheet = Sheet.Add } }
}

/* ---- kalendar ---- */
@Composable fun Kalendar(ui: Ui, d: Data) {
    val t = d.today(); val key = addDays(t, ui.offset)
    H1("Kalendar"); Seg(listOf("mjesec" to "Mjesec", "popis" to "Što slijedi"), ui.cview) { ui.cview = it }
    val filt = @Composable { Wrap(6.dp) { Pill("Sve", ui.cf == "sve") { ui.cf = "sve" }; for ((k, l) in CAT) Pill(l, ui.cf == k, dot = C.c(k)) { ui.cf = k } } }
    if (ui.cview == "popis") { filt(); Mute("Sljedeća 3 tjedna"); var any = false
        for (n in 0..20) { val k = addDays(t, n); val l = agenda(d, k, ui.cf); if (l.isEmpty()) continue; any = true; Sec((if (n == 0) "Danas" else if (n == 1) "Sutra" else DAYL[dow(k)]) + ", " + short(k)) { Card(gap = 4.dp) { l.forEach { Ag(ui, it, k < t) } } } }
        if (!any) Card { T("Ništa ne slijedi."); Btn("Dodaj", true) { ui.sheet = Sheet.Add } }; return }
    val ym = ui.month ?: YearMonth.parse(key.take(7)); val first = ym.atDay(1); val lead = (first.dayOfWeek.value + 6) % 7; val weeks = (lead + ym.lengthOfMonth() + 6) / 7
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(32.dp)).background(BLUE).padding(18.dp), Arrangement.spacedBy(8.dp)) {
        Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(6.dp), Alignment.CenterVertically) { Column(Modifier.weight(1f)) { T("${ym.year}.", size = 14.sp, color = Color.White.copy(.85f)); T(MONN[ym.monthValue - 1], size = 24.sp, w = FontWeight.Medium, color = Color.White) }
            val w = Color.White.copy(.18f); if (ui.offset != 0 || ym != YearMonth.parse(t.take(7))) Box(Modifier.height(46.dp).clip(CircleShape).background(w).clickable { ui.offset = 0; ui.month = null }.padding(horizontal = 14.dp), Alignment.Center) { T("Danas", size = 14.sp, color = Color.White) }
            IBtn("l", "Prethodni mjesec", w, Color.White) { ui.month = ym.minusMonths(1) }; IBtn("r", "Sljedeći mjesec", w, Color.White) { ui.month = ym.plusMonths(1) } }
        Row(Modifier.fillMaxWidth()) { for (x in WEEK) T(DAYS[x], Modifier.weight(1f), 13.sp, color = Color.White.copy(.85f), align = androidx.compose.ui.text.style.TextAlign.Center) }
        for (r in 0 until weeks) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(4.dp)) { for (c in 0..6) { val k = first.minusDays(lead.toLong()).plusDays((r * 7 + c).toLong()).toString(); val sel = k == key; val inM = k.take(7) == ym.toString(); val l = d.dayItems(k).filter { ui.cf == "sve" || it.cat == ui.cf }
            Column(Modifier.weight(1f).aspectRatio(1f).clip(CircleShape).background(if (sel) Color.White else if (inM) Color.White.copy(.16f) else Color.Transparent).then(if (k == t && !sel) Modifier.border(2.dp, Color.White, CircleShape) else Modifier).clickable { ui.offset = daysBetween(t, k); ui.month = YearMonth.parse(k.take(7)) }.semantics { contentDescription = DAYL[dow(k)] + " " + long(k) + if (l.isEmpty()) "" else ", " + stvari(l.size) }, Arrangement.Center, Alignment.CenterHorizontally) {
                T("${LocalDate.parse(k).dayOfMonth}", size = 15.sp, w = FontWeight.Medium, color = if (sel) C.acc else Color.White.copy(if (inM) 1f else .7f))
                Row(Modifier.height(5.dp), Arrangement.spacedBy(2.dp)) { l.take(3).forEach { Dot(if (sel) C.acc else Color.White, 4.dp) } } } } }
    }
    filt(); val l = agenda(d, key, ui.cf)
    Sec(dayName(key, t) + ", " + long(key), { Btn("Raspored") { ui.view = "dan"; ui.tab = "ob" } }) { Card(gap = 4.dp) { if (l.isEmpty()) Mute(if (ui.cf == "sve") "Ništa nije upisano za ovaj dan." else "Nema ničega iz te kategorije.") else l.forEach { Ag(ui, it, key < t) } }; Btn("Dodaj u ovaj dan") { ui.sheet = Sheet.Add } }
    val due = d.kind("task").filter { it.s("cat") == "ps" && !it.on("doneOn") && it.s("due") == key }; val logs = d.real().filter { it.s("date") == key }
    if (due.isNotEmpty() || logs.isNotEmpty()) Card(gap = 6.dp) { due.forEach { T("Rok za: ${it.s("title")}") }; logs.forEach { T("Trening: ${it.s("title")}, ${mins(it.n("dur"))}") } }
}
private class AgRow(val i: Inst, val s: Int?, val e: Int?)
private fun agenda(d: Data, k: String, f: String): List<AgRow> {
    val l = if (k < d.today()) d.dayItems(k).map { AgRow(it, it.s, it.s?.plus(it.dur)) } else { val x = d.day(k, d.carried(k)); x.rows.map { AgRow(it.i, it.s, it.e) } + x.done.map { AgRow(it, it.s, it.s?.plus(it.dur)) } + x.out.map { AgRow(it, null, null) } }
    return l.filter { f == "sve" || it.i.cat == f }.sortedBy { it.s ?: 10000 }
}
@Composable private fun Ag(ui: Ui, r: AgRow, past: Boolean) = Row(Modifier.fillMaxWidth().clickable { ui.sheet = Sheet.Info(r.i.id, r.i.key, r.s, r.e) }.padding(vertical = 7.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
    T(r.s?.let(::fmt) ?: "–", Modifier.width(46.dp), 15.sp, color = C.mute); Dot(C.c(r.i.cat)); Column(Modifier.weight(1f)) { Done(r.i.title, r.i.done); Mute(mins(r.i.dur) + if (r.i.done) " · obavljeno" else if (past) " · nije označeno kao obavljeno" else " · " + FLEX[r.i.flex]!!.lowercase()) } }

/* ---- dogovor oko rasporeda ---- */
@Composable fun DealScreen(ui: Ui, d: Data, deal: Deal) {
    val (wake, _) = d.span(deal.key); val late = if (d.wakeAt(deal.key).isNotEmpty()) wake - d.usualWake(deal.key) else 0; val items = d.dayItems(deal.key).filter { !it.done }
    H1(when (deal.why) { "wake" -> "Probudio si se u ${fmt(wake)}"; "work" -> "Uletio ti je posao"; else -> "Presloži dan" })
    T((if (deal.why == "wake" && late >= 30) "To je ${mins(late)} kasnije nego inače. " else "") + if (deal.rows.any { it.bad }) "Ne stane sve kako je bilo zamišljeno. Predložio sam rješenje, a ti promijeni što želiš." else "Pogledaj što ostaje i promijeni što želiš.", color = C.mute)
    val locked = items.filter { i -> deal.rows.none { it.id == i.id } }.sortedBy { it.s ?: 0 }
    if (locked.isNotEmpty()) Sec("Neodgodivo") { Card { for (i in locked) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) { Dot(C.c(i.cat)); Column(Modifier.weight(1f)) { T(i.title, w = FontWeight.Medium); val s = i.s ?: 0
        if (s + i.dur <= deal.start) Warn("Bilo je u ${fmt(s)} i već je prošlo. Javi se ako te netko čekao.") else if (s < deal.start) Warn("Počelo je u ${fmt(s)}, kasniš.") else Mute("ostaje u ${fmt(s)}") } } } }
    if (deal.rows.isNotEmpty()) Sec("Što s ostalim?") { for (r in deal.rows) { val i = items.find { it.id == r.id } ?: continue; fun set(x: DealRow) { ui.deal = Deal(deal.key, deal.why, deal.start, deal.rows.map { if (it.id == r.id) x else it }) }
        Card { Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) { Dot(C.c(i.cat)); Column { T(i.title, w = FontWeight.SemiBold); Mute(listOf(if (i.s != null) "bilo u ${fmt(i.s)}" else "bez vremena", mins(i.dur), FLEX[i.flex]!!.lowercase()).joinToString(" · ")) } }
            Seg(listOf("stay" to "Ostaje", "today" to "Danas", "day" to "Drugi dan", "cancel" to "Otkaži").filter { !(it.first == "stay" && i.s != null && i.s < deal.start) }, r.a, C.bg) { a -> set(r.copy(a = a, date = if (a == "day" && r.date.isEmpty()) addDays(deal.key, 1) else r.date)) }
            if (r.a == "day") Two({ m -> DateField("Dan", r.date, m) { set(r.copy(date = it)) } }, { m -> TimeField("Vrijeme", r.time, m, true) { set(r.copy(time = it)) } })
            if (r.a == "today") TimeField("Vrijeme", r.time, clear = true) { set(r.copy(time = it)) } } } }
    val msg = d.dealCheck(deal); if (msg.isEmpty()) T("Ovako sve stane u dan.", w = FontWeight.SemiBold) else msg.forEach { Warn(it) }
    Wrap { Btn("Potvrdi", true) { val c = d.applyRows(deal.key, deal.rows); Store.apply(c); Store.toast.tryEmit(if (c != null) "Raspored je presložen. Možeš ga vratiti do kraja dana." else "Ništa nije promijenjeno."); ui.deal = null; ui.offset = 0; ui.view = "dan"; if (!d.locked()) ui.tab = "ob" }; Btn("Ne diraj ništa") { ui.deal = null } }
}
