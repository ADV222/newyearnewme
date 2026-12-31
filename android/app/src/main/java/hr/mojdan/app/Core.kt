package hr.mojdan.app

import org.json.JSONArray
import org.json.JSONObject
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.temporal.ChronoUnit

/*
 * Izračun rasporeda. Prijepis logike sa stranice (public/js/raspored.js, osnova.js, posao.js):
 * isti podaci moraju dati isti dan na mobitelu i na računalu. Test ParityTest to uspoređuje.
 */

/* ---- JSON pomoćno ---- */
fun JSONObject.s(k: String): String = if (isNull(k)) "" else opt(k)?.toString() ?: ""
fun JSONObject.d(k: String): Double? = when (val v = opt(k)) { is Number -> v.toDouble(); is String -> v.replace(',', '.').toDoubleOrNull(); else -> null }
fun JSONObject.n(k: String, def: Int = 0): Int = d(k)?.toInt() ?: def
fun JSONObject.on(k: String): Boolean = when (val v = opt(k)) { null, JSONObject.NULL, false, "" -> false; is Number -> v.toDouble() != 0.0; else -> true }
fun JSONObject.o(k: String): JSONObject = optJSONObject(k) ?: JSONObject()
fun JSONObject.copy(): JSONObject = JSONObject(toString())
fun JSONObject.with(vararg p: Pair<String, Any?>): JSONObject = copy().apply { for ((k, v) in p) put(k, v ?: JSONObject.NULL) }
fun JSONObject.keyList(): List<String> = keys().asSequence().toList()
fun JSONObject.ints(k: String): List<Int> = optJSONArray(k)?.let { a -> (0 until a.length()).map { a.optInt(it) } } ?: emptyList()
fun JSONObject.list(k: String): List<JSONObject> = optJSONArray(k)?.let { a -> (0 until a.length()).mapNotNull { a.optJSONObject(it) } } ?: emptyList()
fun obj(vararg p: Pair<String, Any?>): JSONObject = JSONObject().apply { for ((k, v) in p) put(k, v ?: JSONObject.NULL) }

/* ---- vrijeme ---- */
fun jr(x: Double): Int = Math.floor(x + 0.5).toInt()
fun hm(s: String): Int { val p = s.split(':'); return (p.getOrNull(0)?.toIntOrNull() ?: 0) * 60 + (p.getOrNull(1)?.toIntOrNull() ?: 0) }
fun fmt(m: Int): String = "%02d:%02d".format((m / 60) % 24, m % 60)
fun addDays(k: String, n: Int): String = LocalDate.parse(k).plusDays(n.toLong()).toString()
fun dow(k: String): Int = LocalDate.parse(k).dayOfWeek.value % 7
fun daysBetween(a: String, b: String): Int = ChronoUnit.DAYS.between(LocalDate.parse(a), LocalDate.parse(b)).toInt()
fun mins(m: Int): String = if (m < 60) "$m min" else "${m / 60} h" + if (m % 60 != 0) " ${m % 60} min" else ""
fun stvari(n: Int): String = "$n " + if (n % 10 == 1 && n % 100 != 11) "stvar" else "stvari"
val DAYS = listOf("Ned", "Pon", "Uto", "Sri", "Čet", "Pet", "Sub")
val DAYL = listOf("Nedjelja", "Ponedjeljak", "Utorak", "Srijeda", "Četvrtak", "Petak", "Subota")
val MON = listOf("siječnja", "veljače", "ožujka", "travnja", "svibnja", "lipnja", "srpnja", "kolovoza", "rujna", "listopada", "studenoga", "prosinca")
val MONN = listOf("Siječanj", "Veljača", "Ožujak", "Travanj", "Svibanj", "Lipanj", "Srpanj", "Kolovoz", "Rujan", "Listopad", "Studeni", "Prosinac")
fun long(k: String): String = LocalDate.parse(k).let { "${it.dayOfMonth}. ${MON[it.monthValue - 1]}" }
fun short(k: String): String = LocalDate.parse(k).let { "${it.dayOfMonth}.${it.monthValue}." }
fun dayName(k: String, today: String): String = when (daysBetween(today, k)) { 0 -> "Danas"; 1 -> "Sutra"; -1 -> "Jučer"; else -> DAYL[dow(k)] }
val WEEK = listOf(1, 2, 3, 4, 5, 6, 0)
fun daysTxt(d: List<Int>): String = if (d.size == 7) "svaki dan" else if (d.isNotEmpty()) WEEK.filter { it in d }.joinToString { DAYS[it] } else "nije u rasporedu"
fun newId(): String = "i" + System.currentTimeMillis().toString(36) + (1..4).map { "0123456789abcdefghijklmnopqrstuvwxyz".random() }.joinToString("")

val CAT = linkedMapOf("tr" to "Trening", "ed" to "Edukacija", "ps" to "Posao", "ob" to "Obaveze")
val FLEX = linkedMapOf("no" to "Neodgodivo", "maybe" to "Potencijalno odgodivo", "yes" to "Odgodivo")

fun catOf(it: JSONObject): String = it.s("cat").ifEmpty { if (it.s("title").startsWith("Učenje:")) "ed" else "ob" }
fun flexOf(it: JSONObject): String = it.s("flex").ifEmpty { if (it.s("kind") == "event" || it.on("time")) "no" else "yes" }
fun actOf(p: JSONObject): String = if (ACTS.containsKey(p.s("act"))) p.s("act") else p.d("sport")?.let { OLDACT.getOrNull(it.toInt()) } ?: "gym"

class Inst(val it: JSONObject, val key: String, val s: Int?, val dur: Int, val min: Int, val tail: Int, val flex: String, val cat: String, val done: Boolean) {
    val id: String = it.s("id")
    val title: String = it.s("title")
    val kind: String = it.s("kind")
    fun at(k: String, t: Int?) = Inst(it, k, t, dur, min, tail, flex, cat, done)
}
class PlanRow(val i: Inst, val s: Int, val e: Int, val t: Int, val auto: Boolean = false, val done: Boolean = false)
class Day(val wake: Int, val end: Int, val start: Int, val all: List<Inst>, val rows: List<PlanRow>, val out: List<Inst>, val done: List<Inst>)
class Span(val s: Int, val e: Int, val i: Inst? = null)
class Flex(val dur: Int, val min: Int, val after: Int?, val i: Inst)
class Placed(val it: Flex, val s: Int, val e: Int)
class Clash(val msg: String, val free: Int?)
class DealRow(val id: String, val a: String, val date: String = "", val time: String = "", val bad: Boolean = false) {
    fun copy(a: String = this.a, date: String = this.date, time: String = this.time) = DealRow(id, a, date, time, bad)
}
class Deal(val key: String, val why: String, val start: Int, val rows: List<DealRow>)
class Change(val saves: List<JSONObject>, val removes: List<String> = emptyList(), val note: String = "")

private fun place(list: List<Flex>, durs: List<Int>, busy: List<Span>, start: Int, end: Int, gap: Int): List<Placed>? {
    val taken = busy.map { intArrayOf(it.s, it.e) }.toMutableList(); val out = ArrayList<Placed>()
    for (i in list.indices) {
        var t = maxOf(start, list[i].after ?: start)
        taken.sortBy { it[0] }
        for (b in taken) if (t < b[1] + gap && t + durs[i] + gap > b[0]) t = b[1] + gap
        if (t + durs[i] > end) return null
        taken.add(intArrayOf(t, t + durs[i])); out.add(Placed(list[i], t, t + durs[i]))
    }
    return out
}

fun plan(fixed: List<Span>, flex: List<Flex>, start: Int, end: Int, gap: Int = 5): Pair<List<Placed>, List<Flex>> {
    val ok = ArrayList<Flex>(); val durs = ArrayList<Int>(); val out = ArrayList<Flex>()
    for (f in flex) {
        val min = minOf(if (f.min > 0) f.min else f.dur, f.dur)
        if (place(ok + f, durs + min, fixed, start, end, gap) != null) { ok.add(f); durs.add(min) } else out.add(f)
    }
    for (i in ok.indices) while (durs[i] < ok[i].dur) {
        val d = durs.toMutableList(); d[i] = minOf(ok[i].dur, d[i] + 5)
        if (place(ok, d, fixed, start, end, gap) == null) break
        durs[i] = d[i]
    }
    return (place(ok, durs, fixed, start, end, gap) ?: emptyList()) to out
}

fun freeSlot(taken: List<Span>, len: Int, from: Int, end: Int): Int? {
    var t = Math.ceil(from / 5.0).toInt() * 5
    for (b in taken.sortedBy { it.s }) if (t < b.e && t + len > b.s) t = b.e
    return if (t + len <= end) t else null
}

fun shiftDate(d: String, rep: String): String = when { d.isEmpty() -> d; rep == "day" -> addDays(d, 1); rep == "week" -> addDays(d, 7); else -> LocalDate.parse(d).plusMonths(1).toString() }

/** Jedna nepromjenjiva slika podataka; svaka promjena napravi novu. */
class Data(val items: Map<String, JSONObject>, settings: JSONObject?, private val clock: () -> Instant = { Instant.now() }, private val zone: ZoneId = ZoneId.systemDefault()) {
    val settings: JSONObject = obj("sleep" to 8, "wakes" to JSONObject(), "sleeps" to JSONObject()).apply { settings?.let { s -> for (k in s.keyList()) put(k, s.get(k)) }; put("id", "settings"); put("kind", "settings") }
    private val wakes = this.settings.o("wakes")
    private val sleep = this.settings.n("sleep", 8)

    fun kind(k: String): List<JSONObject> = items.values.filter { it.s("kind") == k }
    fun nowLocal(): LocalDateTime = LocalDateTime.ofInstant(clock(), zone)
    fun calDay(): String = nowLocal().toLocalDate().toString()
    fun at(key: String, min: Int): Instant = LocalDate.parse(key).plusDays((min / 1440).toLong()).atTime((min % 1440) / 60, min % 60).atZone(zone).toInstant()

    fun today(): String {
        val last = wakes.keyList().sorted().lastOrNull()
        if (last != null) {
            val age = Duration.between(at(last, hm(wakes.s(last))), clock()).toMillis() / 36e5
            if (age >= 0 && age < 24 - sleep + 2) return last
        }
        return calDay()
    }
    fun nowMin(key: String): Int = jr((clock().toEpochMilli() - LocalDate.parse(key).atStartOfDay(zone).toInstant().toEpochMilli()) / 60000.0)
    fun wakeKey(): String? = calDay().takeIf { !wakes.on(it) }
    fun wakeAt(key: String): String = wakes.s(key)
    fun usualWake(except: String?): Int {
        val w = wakes.keyList().filter { it != except }.sorted().takeLast(14).map { hm(wakes.s(it)) }.sorted()
        return if (w.size >= 3) w[w.size / 2] else 540
    }
    fun locked(): Boolean = settings.s("read") != today()
    fun span(key: String): Pair<Int, Int> { val w = if (wakes.on(key)) hm(wakes.s(key)) else usualWake(key); return w to w + (24 - sleep) * 60 }

    fun real(): List<JSONObject> = kind("log").filter { !it.on("skipped") }
    /** prosječno trajanje i put doma i tuš, iz zadnjih 10 treninga */
    fun avgOf(p: JSONObject): Pair<Int, Int> {
        val real = real(); val l = real.filter { it.s("plan") == p.s("id") }.sortedByDescending { it.s("date") }.take(10)
        val rd = l.filter { (it.d("ready") ?: 0.0) > 0 }; val any = real.filter { (it.d("ready") ?: 0.0) > 0 }
        val dur = if (l.isEmpty()) p.d("dur") ?: 0.0 else l.map { it.d("dur") ?: 0.0 }.average()
        val r = rd.ifEmpty { any }; val ready = if (r.isEmpty()) p.d("prep") ?: 30.0 else r.map { it.d("ready")!! }.average()
        return jr(dur) to jr(ready)
    }
    fun tailOf(it: JSONObject): Int { if (catOf(it) != "tr") return 0; val (d, r) = avgOf(it); return maxOf(0, jr((d + r - it.n("dur")) / 5.0) * 5) }

    fun ov(key: String): JSONObject = items["ov-$key"]?.o("m") ?: JSONObject()
    private fun bornOn(it: JSONObject): String {
        val id = it.s("id"); if (id.length != 13 || id[0] != 'i') return ""
        val t = id.substring(1, 9).toLongOrNull(36) ?: 0L
        return if (t > 1_600_000_000_000L) Instant.ofEpochMilli(t).atZone(zone).toLocalDate().toString() else ""
    }

    fun dayItems(key: String): List<Inst> {
        val t = today(); val isToday = key == t; val wd = dow(key); val m = ov(key); val out = ArrayList<Inst>()
        for (it in items.values) {
            var time = it.s("time"); val done: Boolean; var fx = ""
            when (it.s("kind")) {
                "routine" -> {
                    val o = m.optJSONObject(it.s("id"))
                    if (o != null && o.on("skip") || !(wd in it.ints("days") || o != null && o.on("add"))) continue
                    if (o != null && o.has("time")) time = o.s("time")
                    fx = o?.s("flex") ?: ""; done = it.o("done").on(key)
                    if (!done && key < t && key < bornOn(it)) continue
                }
                "event" -> { if (it.s("date") != key || it.on("cancelled")) continue; done = it.o("done").on(key) }
                "task" -> {
                    val date = it.s("date")
                    if (it.on("cancelled") || !(if (it.on("doneOn")) it.s("doneOn") == key else date.isNotEmpty() && (if (isToday) date <= key else date == key))) continue
                    if (date != key) time = ""; done = it.on("doneOn")
                }
                else -> continue
            }
            var s = if (time.isNotEmpty()) hm(time) else null; if (s != null && s < 240) s += 1440
            val dur = it.n("dur")
            out.add(Inst(it, key, s, dur, minOf(it.n("min").let { x -> if (x > 0) x else dur }, dur), tailOf(it), fx.ifEmpty { flexOf(it) }, catOf(it), done))
        }
        return out
    }
    fun busy(i: Inst, at: Int = i.s!!) = Span(at, at + i.dur + i.tail, i)

    fun day(key: String, extra: List<Inst> = emptyList()): Day {
        val (wake, end) = span(key); val all = dayItems(key) + extra
        val open = all.filter { !it.done }; val fixed = open.filter { it.s != null }
        fun rank(i: Inst): String { val due = i.it.s("due"); return listOf(when (i.flex) { "no" -> 0; "maybe" -> 1; else -> 2 }, if (due.isNotEmpty() && due <= key) 0 else 1, i.it.n("prio").let { if (it == 0) 2 else it }, due.ifEmpty { "9999" }, i.id).joinToString("|") }
        val flex = open.filter { it.s == null }.sortedBy(::rank).map { Flex(it.dur + it.tail, it.min + it.tail, it.it.s("from").takeIf { f -> f.isNotEmpty() }?.let(::hm), it) }
        val start = if (key == today()) Math.ceil(maxOf(wake, nowMin(key)) / 5.0).toInt() * 5 else wake
        val (placed, out) = plan(fixed.map { busy(it) }, flex, start, end)
        val rows = (fixed.map { PlanRow(it, it.s!!, it.s + it.dur, it.tail) } + placed.map { PlanRow(it.it.i, it.s, it.e - it.it.i.tail, it.it.i.tail, true) }).sortedBy { it.s }
        return Day(wake, end, start, all, rows, out.map { it.i }, all.filter { it.done })
    }
    /** ono što danas ne stane prelazi u sutra */
    fun carried(key: String): List<Inst> = if (key == addDays(today(), 1)) day(today()).out.filter { it.kind == "task" }.map { it.at(key, null) } else emptyList()
    fun left(d: Day): List<PlanRow> = d.rows.filter { it.e > d.start || it.auto }
    fun dailies(key: String): List<JSONObject> = kind("daily").filter { !it.on("date") || it.s("date") == key }

    /* ---- upozorenja ---- */
    fun clash(key: String, s0: Int, len: Int, except: String?): Clash? {
        val s = if (s0 < 240) s0 + 1440 else s0
        val taken = dayItems(key).filter { !it.done && it.s != null && it.id != except }.map { busy(it) }.sortedBy { it.s }
        val b = taken.find { s < it.e && s + len > it.s } ?: return null
        val n = b.i!!.title; val free = freeSlot(taken, len, maxOf(s, b.e), span(key).second)
        return Clash(when {
            b.s > s -> "Preklapa se: „$n“ počinje u ${fmt(b.s)}, a ovo bi trajalo do ${fmt(s + len)}."
            b.i.cat == "tr" -> "Nije pametno prije ${fmt(b.e)}. „$n“ počinje u ${fmt(b.s)}, a u prosjeku ti treba do ${fmt(b.e)} da završiš i spremiš se."
            else -> "Nije pametno prije ${fmt(b.e)}. „$n“ traje od ${fmt(b.s)} do ${fmt(b.e)}."
        }, free)
    }
    fun clashFor(o: JSONObject): Clash? {
        if (!o.on("time") || o.n("dur") <= 0) return null
        val len = o.n("dur") + tailOf(o); val id = o.s("id").ifEmpty { null }
        if (o.s("kind") != "routine") return if (o.on("date")) clash(o.s("date"), hm(o.s("time")), len, id) else null
        for (n in 0 until 14) {
            val k = addDays(today(), n); if (dow(k) !in o.ints("days")) continue
            clash(k, hm(o.s("time")), len, id)?.let { return Clash(DAYL[dow(k)] + " " + short(k) + ": " + it.msg, it.free) }
        }
        return null
    }

    /* ---- promjene rasporeda, s mogućnošću vraćanja ---- */
    fun applyRows(key: String, rows: List<DealRow>, fresh: List<JSONObject> = emptyList()): Change? {
        val touched = LinkedHashMap<String, JSONObject>(); val text = ArrayList<String>()
        fun get(id: String) = touched.getOrPut(id) { items[id]?.copy() ?: obj("id" to id, "kind" to "ov", "date" to id.drop(3), "m" to JSONObject()) }
        fun ovSet(k: String, id: String, v: JSONObject) { val o = get("ov-$k"); if (o.optJSONObject("m") == null) o.put("m", JSONObject()); o.getJSONObject("m").put(id, v) }
        for (r in rows) {
            val it = items[r.id] ?: continue; val title = it.s("title"); val routine = it.s("kind") == "routine"
            when (r.a) {
                "today" -> { text += "$title: danas u ${r.time.ifEmpty { "prvo slobodno vrijeme" }}"
                    if (routine) ovSet(key, r.id, (ov(key).optJSONObject(r.id) ?: JSONObject()).with("time" to r.time)) else get(r.id).put("date", key).put("time", r.time) }
                "day" -> { text += "$title: ${short(r.date)}" + if (r.time.isNotEmpty()) " u ${r.time}" else ""
                    if (routine) { ovSet(key, r.id, obj("skip" to true)); ovSet(r.date, r.id, obj("add" to true, "time" to r.time, "flex" to (ov(key).optJSONObject(r.id)?.s("flex") ?: "").ifEmpty { flexOf(it) })) }
                    else get(r.id).put("date", r.date).put("time", r.time) }
                "cancel" -> { text += "$title: otkazano"
                    if (routine) ovSet(key, r.id, obj("skip" to true)) else if (it.s("kind") == "task" && it.s("cat") == "ps") get(r.id).put("date", "").put("time", "") else get(r.id).put("cancelled", key) }
            }
        }
        if (text.isEmpty()) return if (fresh.isEmpty()) null else Change(fresh)
        val before = JSONArray(); for (f in fresh) before.put(obj("id" to f.s("id"), "doc" to null)); for (id in touched.keys) before.put(obj("id" to id, "doc" to items[id]))
        return Change(fresh + touched.values + obj("id" to "undo", "kind" to "undo", "date" to key, "before" to before, "text" to JSONArray(text)))
    }
    fun undoText(): List<String>? = items["undo"]?.takeIf { it.s("date") == today() }?.optJSONArray("text")?.let { a -> (0 until a.length()).map { a.optString(it) } }
    fun undo(): Change? {
        val u = items["undo"] ?: return null; val b = u.list("before")
        return Change(b.mapNotNull { x -> x.optJSONObject("doc")?.copy()?.put("id", x.s("id")) }, b.filter { it.optJSONObject("doc") == null }.map { it.s("id") } + "undo", "Raspored je vraćen kako je bio.")
    }

    /** kvačica: obavljeno ili vraćeno (treninzi idu kroz upis treninga) */
    fun toggle(id: String, key: String): Change? {
        val it = items[id] ?: return null
        if (it.s("kind") != "task") { val done = it.o("done").copy(); done.put(key, !done.on(key)); return Change(listOf(it.with("done" to done))) }
        if (it.s("cat") != "ps") return Change(listOf(it.with("doneOn" to if (it.on("doneOn")) null else key)))
        return workDone(it, key)
    }
    private fun workDone(t: JSONObject, key: String): Change {
        if (t.on("doneOn")) { val n = items[t.s("nextId")]; return Change(listOf(t.with("doneOn" to null, "nextId" to null)), if (n != null && !n.on("doneOn")) listOf(n.s("id")) else emptyList()) }
        val saves = ArrayList<JSONObject>(); val removes = ArrayList<String>(); val run = items["wrun"]
        if (run != null && run.s("task") == t.s("id")) {
            val start = run.d("start")?.toLong() ?: 0L; val min = jr((clock().toEpochMilli() - start) / 6e4)
            if (min >= 1) saves += obj("id" to newId(), "kind" to "wtime", "task" to t.s("id"), "title" to t.s("title").ifEmpty { "Rad" }, "project" to t.s("project"), "date" to Instant.ofEpochMilli(start).atZone(zone).toLocalDate().toString(), "min" to minOf(min, 1440)).apply { if (t.on("demo")) put("demo", true) }
            removes += "wrun"
        }
        var next: String? = null; var note = "Gotovo: " + t.s("title")
        if (t.on("rep")) {
            var due = t.s("due").ifEmpty { key }; do due = shiftDate(due, t.s("rep")) while (due < today())
            next = newId(); val subs = JSONArray(); t.list("subs").forEach { subs.put(it.with("ok" to false)) }
            saves += t.with("id" to next, "due" to due, "start" to if (t.on("start") && t.on("due")) addDays(due, daysBetween(t.s("due"), t.s("start"))) else "", "log" to JSONArray(), "date" to "", "time" to "", "st" to "todo", "doneOn" to null, "nextId" to null, "subs" to subs)
            note = "Gotovo. Sljedeći rok je " + short(due)
        }
        saves += t.with("doneOn" to key, "nextId" to next)
        return Change(saves, removes, note)
    }

    /* ---- dogovor oko rasporeda ---- */
    fun startDeal(key: String, why: String, force: Boolean): Deal? {
        val (wake, end) = span(key); val start = Math.ceil(maxOf(wake, if (key == today()) nowMin(key) else 0) / 5.0).toInt() * 5
        val all = dayItems(key).filter { !it.done }; val out = day(key).out.map { it.id }.toSet()
        val locked = all.filter { it.flex == "no" && it.s != null }; val taken = locked.filter { it.s!! + it.dur > start }.map { busy(it) }.toMutableList()
        val rows = ArrayList<DealRow>(); val bad = ArrayList<Inst>()
        for (i in all.filter { it !in locked }.sortedBy { it.s ?: 10000 }) {
            val b = if (i.s != null) busy(i) else null
            if (if (b != null) i.s!! < start || taken.any { b.s < it.e && b.e > it.s } || b.e > end + i.tail else i.id in out) bad += i
            else { rows += DealRow(i.id, "stay"); if (b != null) taken += b }
        }
        val missed = locked.filter { it.s!! < start }
        bad.sortWith(compareBy({ if (it.flex == "yes") 1 else 0 }, { it.it.n("prio").let { p -> if (p == 0) 2 else p } }))
        for (i in bad) {
            val len = i.dur + i.tail; val from = i.it.s("from"); val t = freeSlot(taken, len, maxOf(start, if (from.isNotEmpty()) hm(from) else 0), end)
            var r: DealRow? = null
            if (t != null) { r = DealRow(i.id, "today", time = fmt(t), bad = true); taken += Span(t, t + len) }
            else for (n in 1..6) {
                val k = addDays(key, n); if (i.kind == "routine" && dow(k) in i.it.ints("days")) continue
                val sp = span(k); val f = freeSlot(dayItems(k).filter { it.s != null }.map { busy(it) }, len, sp.first + 60, sp.second)
                if (f != null) { r = DealRow(i.id, "day", k, fmt(f), true); break }
            }
            rows += r ?: DealRow(i.id, "cancel", bad = true)
        }
        if (bad.isEmpty() && missed.isEmpty() && !force) return null
        return Deal(key, why, start, rows.sortedBy { !it.bad })
    }
    fun dealCheck(deal: Deal): List<String> {
        val end = span(deal.key).second; val t = ArrayList<Span>(); val msg = ArrayList<String>(); val loose = ArrayList<Inst>()
        for (i in dayItems(deal.key).filter { !it.done }) {
            val r = deal.rows.find { it.id == i.id }
            if (r == null || r.a == "stay") { if (i.s == null) loose += i else if (i.s + i.dur > deal.start) t += busy(i) }
            else if (r.a == "today") { if (r.time.isEmpty()) loose += i else { var s = hm(r.time); if (s < 240) s += 1440; if (s < deal.start) msg += "„${i.title}“ je u ${r.time}, a to je već prošlo."; t += busy(i.at(i.key, s)) } }
            else if (r.a == "day") {
                if (r.date <= deal.key) msg += "„${i.title}“: odaberi neki kasniji dan."
                else if (i.kind == "routine" && dow(r.date) in i.it.ints("days")) msg += "„${i.title}“ već imaš ${short(r.date)}"
                else if (r.time.isNotEmpty()) clash(r.date, hm(r.time), i.dur + i.tail, i.id)?.let { msg += short(r.date) + " " + it.msg }
            }
        }
        t.sortBy { it.s }
        t.forEachIndexed { n, b -> val p = t.getOrNull(n - 1)
            if (p != null && b.s < p.e) msg += "„${b.i!!.title}“ počinje u ${fmt(b.s)}, a „${p.i!!.title}“ te drži do ${fmt(p.e)}."
            if (b.e > end) msg += "„${b.i!!.title}“ ti uzima od $sleep h sna." }
        for (f in plan(t, loose.map { Flex(it.dur + it.tail, it.min + it.tail, null, it) }, deal.start, end).second) msg += "Za „${f.i.title}“ danas više nema mjesta."
        return msg
    }

    /* ---- ciljevi ovaj tjedan ---- */
    class Goal(val cat: String, val title: String, val n: Int, val of: Int, val planned: Boolean)
    fun goals(): List<Goal> {
        val g = settings.optJSONObject("goals") ?: return emptyList(); val t = today(); val mon = addDays(t, -((dow(t) + 6) % 7))
        val has = g.optJSONArray("goals")?.let { a -> (0 until a.length()).map { a.optString(it) } } ?: emptyList()
        fun rs(k: String) = kind("routine").filter { it.s("goal") == k }
        fun cnt(k: String) = rs(k).sumOf { r -> r.o("done").let { d -> d.keyList().count { d.on(it) && it >= mon && it <= t } } }
        fun name(a: String, b: String) = g.s(a) + if (g.on(b)) ": " + g.s(b) else ""
        return listOfNotNull(
            if ("trening" in has) Goal("tr", "Trening: " + g.s("tg").lowercase(), real().count { it.s("date") >= mon }, g.n("tn", 1), true) else null,
            if ("hobi" in has) Goal("ed", name("ht", "hg"), cnt("hobi"), g.n("hn", 1), rs("hobi").isNotEmpty()) else null,
            if ("posao" in has) Goal("ob", name("pt", "pg"), cnt("posao"), g.n("pn", 1), rs("posao").isNotEmpty()) else null)
    }

    /* ---- upis treninga ---- */
    fun kcalFor(p: JSONObject, dur: Int, rpe: Int): Int {
        val act = actOf(p); val own = p.d("kcalh") ?: 0.0; val kg = settings.optJSONObject("profile")?.d("kg")?.takeIf { it > 0 } ?: 75.0
        val h = if (own > 0) own else (if (act == "gym") listOf(3.5, 5.0, 6.0, 6.0)[(rpe - 1).coerceIn(0, 3)] else ACTS[act]!!.met) * kg
        return jr(h * dur / 60)
    }
    fun logTraining(p: JSONObject, key: String, dur: Int, start: String, ready: Int?, rpe: Int, note: String): Change {
        val id = newId(); val act = actOf(p); val exs = if (act == "gym") p.list("exs") else emptyList(); val arr = JSONArray(); exs.forEach { arr.put(it.with("plan" to setTxt(it))) }
        val log = obj("id" to id, "kind" to "log", "plan" to p.s("id"), "date" to key, "title" to p.s("title"), "act" to act, "exs" to arr, "what" to if (act == "gym") exs.joinToString("\n") { exTxt(it) } else ACTS[act]!!.name,
            "start" to start, "dur" to dur, "ready" to ready, "rpe" to rpe, "note" to note)
        val k = kcalFor(p, dur, rpe); val saves = arrayListOf(log)
        if (k in 1..9999) saves += obj("id" to "k-$id", "kind" to "kcal", "type" to "out", "title" to p.s("title") + ", $dur min", "kcal" to k, "date" to key)
        saves += if (p.s("kind") == "task") p.with("doneOn" to key) else p.with("done" to p.o("done").copy().put(key, true))
        return Change(saves)
    }

    /* ---- podsjetnici ---- */
    class Remind(val time: Instant, val id: String, val key: String, val title: String, val s: Int, val e: Int, val cat: String)
    /** samo stvari s upisanim vremenom: one koje program sam smješta miču se kroz dan */
    fun reminders(before: Int, days: Int = 8): List<Remind> {
        val now = clock(); val t = today()
        return (-1 until days).flatMap { n -> val k = addDays(t, n); dayItems(k).filter { !it.done && it.s != null }.map { Remind(at(k, it.s!!).minusSeconds(before * 60L), it.id, k, it.title, it.s, it.s + it.dur, it.cat) } }
            .filter { it.time.isAfter(now) }.sortedBy { it.time }
    }
    fun summary(): String {
        val t = today(); val rows = left(day(t)); if (rows.isEmpty()) return "Danas je slobodan dan."
        return rows.take(4).joinToString(", ") { "${fmt(it.s)} ${it.i.title}" } + if (rows.size > 4) " i još ${rows.size - 4}" else ""
    }
}

/* ---- zapis serija, kao na stranici ---- */
fun setsOf(e: JSONObject): List<JSONObject> = if (e.optJSONArray("sets") != null) e.list("sets") else List(e.n("s").let { if (it == 0) 1 else it }.coerceIn(1, 20)) { obj("r" to e.s("r"), "kg" to e.s("kg")) }
fun setTxt(e: JSONObject): String {
    val l = setsOf(e).filter { it.on("r") || it.on("kg") }; if (l.isEmpty()) return ""
    fun kg(x: JSONObject) = x.s("kg").replace('.', ',') + " kg"
    return if (l.all { it.s("r") == l[0].s("r") && it.s("kg") == l[0].s("kg") }) listOf("${l.size}", l[0].s("r")).filter { it.isNotEmpty() }.joinToString(" × ") + if (l[0].on("kg")) " · " + kg(l[0]) else ""
    else l.joinToString(", ") { it.s("r").ifEmpty { "–" } + if (it.on("kg")) " × " + kg(it) else "" }
}
fun exTxt(e: JSONObject): String = listOf(e.s("n"), setTxt(e)).filter { it.isNotEmpty() }.joinToString(": ")
