package hr.mojdan.app

import org.json.JSONArray
import org.json.JSONObject
import java.text.Normalizer
import java.time.LocalDate

/* Popisi i izračuni za Trening, Posao i Edukaciju; prijepis public/js/{vjezbe-hrana,trening,profil,posao,edukacija}.js */

private val MARKS = Regex("[\\u0300-\\u036f]")
fun norm(s: String): String = Normalizer.normalize(s, Normalizer.Form.NFD).replace(MARKS, "").replace('đ', 'd').replace('Đ', 'd').lowercase()
fun kgT(s: String): String = s.replace('.', ',')
fun kgT(d: Double): String = (if (d == Math.floor(d)) d.toLong().toString() else (Math.round(d * 100) / 100.0).toString()).replace('.', ',')
fun num(s: String): Double? = s.trim().replace(',', '.').toDoubleOrNull()
fun JSONArray.strs(): List<String> = (0 until length()).map { optString(it) }
fun JSONArray.arrs(): List<JSONArray> = (0 until length()).mapNotNull { optJSONArray(it) }

object Popis {
    class E(val n: String, val m: String); class Food(val c: String, val n: String, val k: Double); class Kom(val n: String, val k: Double, val g: Double)
    class Part(val name: String, val re: Regex, val mus: List<String>, val risk: Regex)
    var exs = emptyList<E>(); var mus = linkedMapOf<String, String>(); var grp = linkedMapOf<String, Pair<String, List<String>>>(); var foods = emptyList<Food>(); var cats = emptyList<String>(); var bread = emptyList<Kom>(); var sides = emptyList<Kom>(); var milk = emptyList<Kom>(); var sups = emptyList<String>()
    var parts = linkedMapOf<String, Part>(); var region = JSONObject(); var body = JSONObject(); var mre = emptyList<Pair<Regex, List<String>>>(); var tips = emptyList<Pair<Regex, List<String>>>(); var tipg = emptyList<String>(); var rests = emptyList<Int>(); var moves = emptyList<Pair<String, String>>()
    fun load(t: String) {
        val j = JSONObject(t); fun a(k: String) = j.getJSONArray(k)
        exs = j.list("exs").map { E(it.s("n"), it.s("m")) }; a("mus").arrs().forEach { mus[it.getString(0)] = it.getString(1) }; a("grp").arrs().forEach { grp[it.getString(0)] = it.getString(1) to it.getJSONArray(2).strs() }
        foods = j.list("foods").map { Food(it.s("c"), it.s("n"), it.d("k")!!) }; cats = a("cats").strs(); fun k(n: String) = a(n).arrs().map { Kom(it.getString(0), it.getDouble(1), it.optDouble(2, 0.0)) }
 bread = k("bread"); sides = k("sides"); milk = k("milk"); sups = a("sups").strs()
        a("parts").arrs().forEach { parts[it.getString(0)] = Part(it.getString(1), Regex(it.getString(2)), it.getJSONArray(3).strs(), Regex(it.getString(4))) }; region = j.getJSONObject("region"); body = j.getJSONObject("body")
        fun rl(n: String) = a(n).arrs().map { Regex(it.getString(0)) to it.getJSONArray(1).strs() }
 mre = rl("mre"); tips = rl("tips"); tipg = a("tipg").strs(); rests = a("rests").strs().map { it.toInt() }; moves = a("moves").arrs().map { it.optString(0) to it.getString(1) }
    }
}
fun musName(m: String): String = if (m == "tb") "Trbušni" else if (m in listOf("kv", "lo", "li")) "Noge: " + Popis.mus[m]!!.lowercase() else Popis.mus[m] ?: ""
fun musInText(t: String): List<String> { val s = norm(t); val m = HashSet<String>(); for ((re, l) in Popis.mre) if (re.containsMatchIn(s)) m += l; return Popis.mus.keys.filter { it in m } }

/* ---- vježbe ---- */
data class SetR(val r: String, val kg: String, val ok: Boolean = false)
data class Ex(val n: String, val m: String, val sets: List<SetR>, val rest: Int = 90, val plan: String = "") { val txt get() = setTxt(json()); val line get() = listOf(n, txt).filter { it.isNotEmpty() }.joinToString(": ")
    fun json(live: Boolean = false): JSONObject = obj("n" to n, "m" to m.ifEmpty { null }, "rest" to rest, "sets" to JSONArray(sets.map { obj("r" to it.r, "kg" to it.kg).apply { if (live) put("ok", it.ok) } })).apply { if (plan.isNotEmpty() || live) put("plan", plan) } }
fun exsJson(l: List<Ex>, live: Boolean = false) = JSONArray(l.map { it.json(live) })
fun exOf(e: JSONObject): Ex = Ex(e.s("n"), e.s("m"), setsOf(e).map { SetR(it.s("r"), it.s("kg"), it.on("ok")) }, if (e.isNull("rest")) 90 else e.n("rest"), e.s("plan"))
private val OLDEX = Regex("^(.*?)[\\s,:]*(\\d+)\\s*[x×]\\s*(\\d+)\\s*,?\\s*(?:(\\d+(?:[.,]\\d+)?)\\s*kg)?\\s*$", RegexOption.IGNORE_CASE)
fun exList(p: JSONObject?): List<Ex> { if (p == null) return emptyList(); if (p.optJSONArray("exs") != null) return p.list("exs").map(::exOf)
    return p.s("ex").split('\n').filter { it.isNotBlank() }.map { l -> val m = OLDEX.find(l)?.groupValues; val n = (m?.get(1) ?: l).trim(); val k = (m?.get(2) ?: "").toIntOrNull() ?: 1; Ex(n, Popis.exs.find { norm(it.n) == norm(n) }?.m ?: "", List(k.coerceIn(1, 20)) { SetR(m?.get(3) ?: "", m?.get(4) ?: "") }) } }
fun sumS(l: List<Ex>) = l.sumOf { e -> e.sets.count { it.r.isNotEmpty() || it.kg.isNotEmpty() } }
fun sumR(l: List<Ex>) = l.sumOf { e -> e.sets.sumOf { s -> s.r.trim().takeWhile { it.isDigit() }.toIntOrNull() ?: 0 } }
fun clock(s0: Long): String { val s = maxOf(0, s0); val m = s / 60; val h = m / 60; return (if (h > 0) "$h:" + "%02d".format(m % 60) else "$m") + ":" + "%02d".format(s % 60) }
fun restT(s: Int) = if (s > 0) clock(s.toLong()) else "bez odmora"
val RPE = linkedMapOf("1" to "Lagano", "2" to "Srednje", "3" to "Teško", "4" to "Do kraja")

fun Data.logs(): List<JSONObject> = kind("log").sortedByDescending { it.s("date") + it.s("start") }
class Last(val ex: Ex, val date: String)
fun Data.lastEx(n: String): Last? { for (l in logs()) if (!l.on("skipped")) { val e = l.list("exs").find { it.s("n") == n } ?: continue; val x = exOf(e); if (x.sets.any { it.r.isNotEmpty() || it.kg.isNotEmpty() }) return Last(x, l.s("date")) }; return null }
fun Data.kgNow(): Double = settings.optJSONObject("profile")?.d("kg")?.takeIf { it > 0 } ?: 75.0
fun Data.perH(act: String, own: Double?, rpe: Int = 0): Double = if ((own ?: 0.0) > 0) own!! else (if (act == "gym" && rpe in 1..4) listOf(3.5, 5.0, 6.0, 6.0)[rpe - 1] else ACTS[act]!!.met) * kgNow()
fun Data.need(): Int? { val p = settings.optJSONObject("profile") ?: return null; val age = p.d("age") ?: return null; if (age <= 0) return null; return jr((10 * (p.d("kg") ?: 0.0) + 6.25 * (p.d("cm") ?: 0.0) - 5 * age + if (p.s("sex") == "f") -161 else 5) * (p.d("act") ?: 1.375)) }
fun Data.slept(k: String): Int? { val s = settings.o("sleeps"); val w = settings.o("wakes"); return if (s.on(k) && w.on(k)) (hm(w.s(k)) - hm(s.s(k)) + 1440) % 1440 else null }
fun Data.kcalOf(id: String): Int? = items["k-$id"]?.n("kcal")
fun kcalDoc(id: String, type: String, title: String, k: Double, date: String) = obj("id" to id, "kind" to "kcal", "type" to type, "title" to title, "kcal" to jr(k), "date" to date)
fun actName(a: String) = ACTS[a]!!.name.replace(" (procjena)", "")

/* ---- ozljede ---- */
fun partOf(i: JSONObject): String = if (Popis.parts.containsKey(i.s("part"))) i.s("part") else norm(i.s("title") + " " + i.s("note")).let { t -> Popis.parts.entries.find { it.value.re.containsMatchIn(t) }?.key ?: "ostalo" }
fun Data.activeInj() = kind("injury").filter { !it.on("healed") }
private fun hurts(n: String, m: String, i: JSONObject): Boolean { val p = Popis.parts[partOf(i)]!!; return m in p.mus || p.risk.containsMatchIn(norm(n)) }
fun Data.injFor(p: JSONObject): List<JSONObject> {
    val act = actOf(p); val x = if (act == "gym") exList(p) else emptyList(); val m = if (act != "gym") emptySet() else x.map { it.m }.filter { it.isNotEmpty() }.toSet().ifEmpty { musInText(p.s("title")).toSet() }
    return activeInj().filter { i -> val k = partOf(i); val q = Popis.parts[k]!!
        if (k == "ostalo" || i.n("pain") >= 7) true else x.any { hurts(it.n, it.m, i) } || m.any { it in q.mus } || (act != "gym" && (!Popis.region.has(k) || Popis.body.s(act) == "b" || Popis.body.s(act) == Popis.region.s(k))) || (act == "gym" && m.isEmpty()) }
}
fun Data.altFor(key: String): List<Ex> {
    val inj = activeInj(); if (inj.any { it.n("pain") >= 7 || partOf(it) == "ostalo" }) return emptyList()
    val tired = real().filter { it.s("date") == addDays(key, -1) }.flatMap { l -> l.list("exs").map { it.s("m") } }.toSet(); val ok = Popis.exs.filter { e -> inj.none { hurts(e.n, e.m, it) } }
    val g = Popis.mus.keys.filter { m -> ok.count { it.m == m } >= 2 && !(m in tired && m != "tb") }
    return listOf("le", "pr", "kv", "gl", "lo", "ra", "bi", "tc", "tb", "li").filter { it in g }.take(3).flatMap { m -> ok.filter { it.m == m }.take(2).map { e -> Ex(e.n, m, List(3) { SetR(if (m == "tb" && Regex("lank|hold").containsMatchIn(e.n)) "30 s" else "10", "") }) } }
}
fun Data.rdy(key: String, id: String): JSONObject? = items["rd-$key"]?.o("m")?.optJSONObject(id)
fun Data.setRdy(key: String, id: String, v: JSONObject?): Change = Change(listOf(obj("id" to "rd-$key", "kind" to "ready", "date" to key, "m" to (items["rd-$key"]?.o("m") ?: JSONObject()).with(id to v))))
fun Data.altOf(key: String, id: String): List<Ex>? = rdy(key, id)?.takeIf { it.optJSONArray("alt") != null }?.list("alt")?.map(::exOf)
fun Data.avgTxt(p: JSONObject): String { val (d, r) = avgOf(p); val n = real().filter { it.s("plan") == p.s("id") }.size.coerceAtMost(10); val known = real().any { (it.d("ready") ?: 0.0) > 0 }; val t = mins(jr((d + r) / 5.0) * 5)
    return if (n > 0) "U prosjeku ti sve skupa treba $t: trening ${mins(d)}, put doma i tuš ${if (known) "" else "(procjena) "}${mins(r)}. Upisanih treninga: $n." else "Računam $t: predviđeno trajanje ${mins(d)}, put doma i tuš ${if (known) "u prosjeku" else "okvirno"} ${mins(r)}." }

/* ---- upis treninga ---- */
class LogIn(val title: String, val act: String, val exs: List<Ex>, val dur: Int, val start: String, val ready: Int?, val rpe: Int, val kcal: Double?, val own: Double?, val note: String)
fun Data.logTraining(p: JSONObject?, key: String, v: LogIn, live: Boolean): Pair<Change, String> {
    val id = newId(); val gym = v.act == "gym"; val log = obj("id" to id, "kind" to "log", "plan" to p?.s("id"), "date" to key, "title" to v.title, "act" to v.act, "exs" to exsJson(if (gym) v.exs else emptyList()), "what" to if (gym) v.exs.joinToString("\n") { it.line } else ACTS[v.act]!!.name, "start" to v.start, "dur" to v.dur, "ready" to v.ready, "rpe" to v.rpe, "note" to v.note)
    log.put("advice", basicAdvice(log)); val saves = arrayListOf(log); val k = v.kcal ?: (perH(v.act, v.own, v.rpe) * v.dur / 60); if (k > 0 && k < 10000) saves += kcalDoc("k-$id", "out", "${v.title}, ${v.dur} min", k, key)
    if (p != null) saves += if (p.s("kind") == "task") p.with("doneOn" to key) else p.with("done" to p.o("done").copy().put(key, true))
    return Change(saves, if (live) listOf("live") else emptyList()) to id
}
fun Data.basicAdvice(l: JSONObject): JSONObject { val r = l.n("rpe", 2).coerceIn(1, 4)
    return obj("ai" to false, "sati" to listOf(12, 24, 48, 72)[r - 1], "opis" to "Odradio si „${l.s("title")}“, ${mins(l.n("dur"))}, ${RPE["$r"]!!.lowercase()}.", "odmor" to "Toliko pričekaj prije nego opet jako opteretiš iste mišiće. Lagano kretanje je u redu.", "izbjegavaj" to JSONArray(if (r >= 3) listOf(obj("sto" to "Teško dizanje i jak trening istih mišića", "do" to "")) else emptyList<Any>()), "obaveze" to JSONArray(), "upozorenje" to if (activeInj().isNotEmpty()) "Imaš prijavljenu ozljedu. Ako boli ili ne prolazi, javi se liječniku." else "") }
fun Data.delLog(l: JSONObject): Change { val id = l.s("id"); val p = items[l.s("plan")]; return Change(listOfNotNull(p?.let { if (it.s("kind") == "task") it.with("doneOn" to null) else it.with("done" to it.o("done").copy().put(l.s("date"), false)) }), listOf(id, "k-$id")) }

/* ---- trening uživo ---- */
fun Data.newLive(p: JSONObject?, key: String): JSONObject { val alt = p?.let { altOf(key, it.s("id")) }; val gym = alt != null || p == null || actOf(p) == "gym"; val l = if (!gym) emptyList() else alt ?: exList(p)
    return obj("id" to "live", "kind" to "live", "run" to newId(), "plan" to p?.s("id"), "key" to key, "title" to if (p != null) p.s("title") + if (alt != null) " (zamjena)" else "" else "Trening bez plana", "gym" to gym, "start" to System.currentTimeMillis(), "off" to 0, "pausedAt" to null, "rest" to null,
        "exs" to exsJson(l.map { e -> val x = lastEx(e.n); e.copy(plan = e.txt, sets = e.sets.mapIndexed { n, s -> SetR(s.r, s.kg.ifEmpty { x?.ex?.sets?.let { it[minOf(n, it.size - 1)].kg } ?: "" }) }) }, true)) }
class Live(val j: JSONObject) {
    val exs = j.list("exs").map(::exOf); val title = j.s("title"); val gym = j.on("gym"); val paused = j.on("pausedAt"); val rest: JSONObject? = j.optJSONObject("rest"); private val start = j.optLong("start"); private val off = j.optLong("off"); private val pausedAt = j.optLong("pausedAt")
    fun secs(now: Long) = ((if (paused) pausedAt else now) - start - off) / 1000
    fun restLeft(now: Long): Long = rest?.let { Math.ceil((it.optLong("end") - (if (paused) pausedAt else now)) / 1000.0).toLong() } ?: 0
    val total = exs.sumOf { it.sets.size }; val done = exs.sumOf { e -> e.sets.count { it.ok } }
    val next: Pair<Int, Int>? = exs.withIndex().firstNotNullOfOrNull { (i, e) -> e.sets.indexOfFirst { !it.ok }.takeIf { it >= 0 }?.let { i to it } }
    fun put(vararg p: Pair<String, Any?>) = j.with(*p, "upd" to System.currentTimeMillis())
 fun exs(l: List<Ex>, vararg p: Pair<String, Any?>) = put("exs" to exsJson(l, true), *p)
    fun tick(i: Int, k: Int): JSONObject { val ok = !exs[i].sets[k].ok; val l = exs.mapIndexed { a, e -> if (a != i) e else e.copy(sets = e.sets.mapIndexed { b, s -> if (b == k) s.copy(ok = ok) else s }) }; val left = l.any { e -> e.sets.any { !it.ok } }; val r = l[i].rest
        val rest = if (ok) (if (left && r > 0) obj("end" to System.currentTimeMillis() + r * 1000L, "total" to r, "i" to i, "j" to k, "rang" to false) else null) else this.rest?.takeIf { !(it.n("i") == i && it.n("j") == k) }
        return exs(l, "rest" to rest, "tip" to if (ok) j.n("tip", (0..29).random()) + 1 else if (j.isNull("tip")) null else j.n("tip")) }
    fun bump(s: Int): JSONObject { val r = rest ?: return j; val now = System.currentTimeMillis(); val end = maxOf(now, r.optLong("end") + s * 1000L); return put("rest" to r.with("end" to end, "total" to maxOf(r.d("total") ?: 0.0, (end - now) / 1000.0), "rang" to if (s > 0) false else r.on("rang"))) }
    fun pause(): JSONObject { val now = System.currentTimeMillis(); if (!paused) return put("pausedAt" to now); val d = now - pausedAt; return put("off" to off + d, "pausedAt" to null, "rest" to rest?.let { it.with("end" to it.optLong("end") + d) }) }
    fun tip(): String { val own = next?.let { tipsFor(exs[it.first].n) } ?: emptyList(); val k = j.n("tip"); val q = own.isEmpty() || k % 3 == 2; return if (q) Popis.tipg[(k / (if (own.isNotEmpty()) 3 else 1)) % Popis.tipg.size] else own[(k - k / 3) % own.size] }
}
fun tipsFor(n: String): List<String> = norm(n).let { s -> Popis.tips.find { it.first.containsMatchIn(s) }?.second?.filter { it.isNotEmpty() } ?: emptyList() }

/* ---- posao ---- */
val WST = linkedMapOf("todo" to "Za napraviti", "doing" to "U tijeku", "wait" to "Čeka", "done" to "Gotovo"); val PST = linkedMapOf("on" to "Aktivno", "pause" to "Na čekanju", "done" to "Završeno"); val PRIO = linkedMapOf("1" to "Visoka", "2" to "Srednja", "3" to "Niska"); val REP = linkedMapOf("" to "Ne ponavlja se", "day" to "Svaki dan", "week" to "Svaki tjedan", "month" to "Svaki mjesec")
val COLORS = linkedMapOf("" to "Automatski", "#0b63f6" to "Plava", "#7a4be8" to "Ljubičasta", "#c0307c" to "Roza", "#d9480f" to "Narančasta", "#b97a00" to "Žuta", "#0f9d6b" to "Zelena", "#0b7f92" to "Tirkizna", "#5f6b7a" to "Siva")
fun prioOf(t: JSONObject) = t.n("prio").let { if (it == 0) 2 else it }
fun wst(t: JSONObject) = if (t.on("doneOn")) "done" else t.s("st").ifEmpty { "todo" }
fun Data.wtasks() = kind("task").filter { it.s("cat") == "ps" }
fun Data.projs() = kind("wproj").sortedWith(compareBy<JSONObject> { it.s("st") == "done" }.then { a, b -> java.text.Collator.getInstance(java.util.Locale("hr")).compare(a.s("title"), b.s("title")) })
fun Data.goalsW() = kind("wgoal").sortedWith(compareBy({ it.on("doneOn") }, { it.s("due").ifEmpty { "9" } }))
fun Data.pName(id: String) = items[id]?.takeIf { it.s("kind") == "wproj" }?.s("title") ?: ""
fun Data.isLate(t: JSONObject) = !t.on("doneOn") && t.on("due") && t.s("due") < today()
val wsort: Comparator<JSONObject> = compareBy { listOf(it.s("due").ifEmpty { "9999" }, "${prioOf(it)}", it.s("id")).joinToString(",") }
fun Data.monday(): String { val t = today(); return addDays(t, -((dow(t) + 6) % 7)) }
fun Data.spent(f: (JSONObject) -> Boolean) = kind("wtime").filter(f).sumOf { it.n("min") }
fun Data.dueT(d: String): String { val t = today(); return when (d) { t -> "Danas"; addDays(t, 1) -> "Sutra"; addDays(t, -1) -> "Jučer"; else -> short(d) } }
fun Data.pColor(id: String): String { val p = items[id] ?: return "#8a8a93"; if (p.on("color") && COLORS.containsKey(p.s("color"))) return p.s("color"); var n = 0L; for (c in id) n = (n * 31 + c.code) and 0xFFFFFFFFL; return COLORS.keys.drop(1)[(n % 8).toInt()] }
fun Data.goalProg(g: JSONObject): Pair<Double, String> { if (g.s("type") == "num") { val t = g.d("target") ?: 0.0; val c = g.d("cur") ?: 0.0; return (if (t > 0) c / t else 0.0) to "${kgT(c)} od ${kgT(t)} ${g.s("unit")}".trim() }
    val l = wtasks().filter { it.s("goal") == g.s("id") }; val d = l.count { it.on("doneOn") }; return (if (l.isEmpty()) 0.0 else d.toDouble() / l.size) to if (l.isEmpty()) "još nema zadataka" else "zadaci: $d od ${l.size}" }
fun Data.setSt(t: JSONObject, s: String): Change? = if (s == "done") (if (t.on("doneOn")) null else toggle(t.s("id"), today())) else Change(listOf(t.with("st" to s, "doneOn" to null)))
fun Data.stopRun(): Change? { val r = items["wrun"] ?: return null; val start = r.optLong("start"); val min = jr((System.currentTimeMillis() - start) / 6e4); val t = items[r.s("task")]
    return Change(if (min >= 1) listOf(obj("id" to newId(), "kind" to "wtime", "task" to r.s("task"), "title" to (t?.s("title") ?: "").ifEmpty { "Rad" }, "project" to (t?.s("project") ?: ""), "date" to java.time.Instant.ofEpochMilli(start).atZone(java.time.ZoneId.systemDefault()).toLocalDate().toString(), "min" to minOf(min, 1440)).apply { if (t?.on("demo") == true) put("demo", true) }) else emptyList(), listOf("wrun"), if (min >= 1) "Zabilježeno: ${mins(min)}" else "Manje od minute, nije zabilježeno.") }
fun Data.delWork(id: String): Change { val x = items[id] ?: return Change(emptyList()); val s = ArrayList<JSONObject>(); if (x.s("kind") == "wproj") items.values.filter { it.s("project") == id }.forEach { s += it.with("project" to "") }; if (x.s("kind") == "wgoal") wtasks().filter { it.s("goal") == id }.forEach { s += it.with("goal" to "") }
    return Change(s, listOfNotNull(id, "wrun".takeIf { items["wrun"]?.s("task") == id })) }
fun Data.delDemo(): Change { val ids = items.values.filter { it.on("demo") }.map { it.s("id") }.toSet(); val s = items.values.filter { !it.on("demo") && (it.s("project") in ids || it.s("goal") in ids || it.s("task") in ids) && it.s("id") != "wrun" }.map { x -> x.copy().apply { for (k in listOf("project", "goal", "task")) if (s(k) in ids) put(k, "") } }
    return Change(s, ids.toList() + listOfNotNull("wrun".takeIf { items["wrun"]?.s("task") in ids }, "undo".takeIf { items["undo"]?.list("before")?.any { it.s("id") in ids } == true }), "Primjer je obrisan. Tvoji podaci su ostali.") }
fun newTask(vararg p: Pair<String, Any?>) = obj("id" to newId(), "kind" to "task", "cat" to "ps", "title" to "", "project" to "", "goal" to "", "prio" to 2, "dur" to 60, "min" to 30, "flex" to "yes", "st" to "todo", "subs" to JSONArray(), "date" to "", "time" to "", "due" to "", "start" to "", *p)

/* ---- edukacija: lekcije s računa; popis s Google Drivea čita samo stranica ---- */
class Lesson(val id: String, val doc: JSONObject, val title: String, val topic: String, val body: String, val url: String, val type: String, val seen: String)
fun Data.lessons(): List<Lesson> {
    val l = kind("lesson").map { x -> val v = x.on("url") || x.on("drive"); Lesson(x.s("id"), x, x.s("title"), x.s("topic").ifEmpty { "Ostalo" }, x.s("body"), x.s("url").ifEmpty { if (x.on("drive")) "https://drive.google.com/file/d/${x.s("drive")}/view" else "" }, if (x.on("body") && v) "oboje" else if (v) "video" else "tekst", x.s("seen")) }
    val o = settings.o("order"); fun pos(x: Lesson) = o.optJSONArray(x.topic)?.strs()?.indexOf(x.id)?.takeIf { it >= 0 } ?: 1_000_000
    return l.sortedWith(compareBy<Lesson> { pos(it) }.then { a, b -> natural(a.title, b.title) })
}
private val NUMS = Regex("\\d+|\\D+")
fun natural(a: String, b: String): Int { val x = NUMS.findAll(norm(a)).map { it.value }.toList(); val y = NUMS.findAll(norm(b)).map { it.value }.toList(); for (i in 0 until minOf(x.size, y.size)) { val n = x[i].toLongOrNull(); val m = y[i].toLongOrNull(); val c = if (n != null && m != null) n.compareTo(m) else x[i].compareTo(y[i]); if (c != 0) return c }; return x.size - y.size }
fun Data.topics(all: List<Lesson>) = (kind("topic").map { it.s("title") } + all.map { it.topic }).distinct().sortedWith(compareBy({ it == "Ostalo" }, { norm(it) }))
