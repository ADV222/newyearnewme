package hr.mojdan.app

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.ZoneId

class ParityTest {
    private val zone = ZoneId.of("Europe/Zagreb")
    private fun strs(a: JSONArray) = (0 until a.length()).map { a.getString(it) }
    @Test fun istoKaoStranica() {
        val all = JSONArray(javaClass.getResource("/dani.json")!!.readText()); var n = 0
        for (x in 0 until all.length()) {
            val c = all.getJSONObject(x); val w = c.getJSONObject("want"); val src = c.getJSONObject("items"); val now = Instant.ofEpochMilli(c.getLong("now")); val tag = "dan $x"
            /* prioritet izjednačenih stvari ovisi o redoslijedu upisa, zato ga zadržavamo */
            val items = LinkedHashMap<String, JSONObject>(); for (k in src.keyList()) items[k] = src.getJSONObject(k)
            val d = Data(items, c.getJSONObject("settings"), { now }, zone); val t = d.today(); assertEquals(tag, w.getString("today"), t)
            for (e in w.list("days")) { val k = e.getString("k"); val g = d.day(k, d.carried(k)); assertEquals("$tag $k", listOf(e.getInt("wake"), e.getInt("end"), e.getInt("start")), listOf(g.wake, g.end, g.start))
                assertEquals("$tag $k raspored", strs(e.getJSONArray("rows")), g.rows.map { listOf(it.s, it.e, it.t, it.i.id, it.i.flex, it.i.cat).joinToString("|") }.sorted())
                assertEquals("$tag $k ne stane", strs(e.getJSONArray("out")), g.out.map { it.id }.sorted()); assertEquals("$tag $k gotovo", strs(e.getJSONArray("done")), g.done.map { it.id }.sorted()); n++ }
            val cl = d.clash(addDays(t, 1), w.getInt("at"), 60, null); val wc = w.optJSONObject("clash"); assertEquals("$tag sudar", wc?.getString("msg"), cl?.msg); if (wc != null) assertEquals(tag, wc.d("free")?.toInt(), cl!!.free)
            val deal = d.startDeal(t, "x", true)!!; assertEquals("$tag dogovor", strs(w.getJSONArray("deal")), deal.rows.map { listOf(it.id, it.a, it.date, it.time, it.bad).joinToString("|") }.sorted()); assertEquals("$tag provjera", w.getInt("check"), d.dealCheck(deal).size)
            val after = LinkedHashMap(items); d.applyRows(t, deal.rows)?.saves?.forEach { after[it.s("id")] = it }; val wa = w.getJSONObject("after")
            for (k in wa.keyList()) if (k != "undo") assertTrue("$tag nakon dogovora $k\n${wa.get(k)}\n${after[k]}", wa.getJSONObject(k).similar(after[k]!!))
        }
        assertEquals(2000, n)
    }
    @Test fun treningIPosao() {
        Popis.load(java.io.File("src/main/assets/popis.json").readText()); val all = JSONArray(javaClass.getResource("/trening.json")!!.readText()); val now = java.time.LocalDateTime.of(2026, 6, 10, 12, 0).atZone(zone).toInstant()
        for (x in 0 until all.length()) { val c = all.getJSONObject(x); val w = c.getJSONObject("want"); val src = c.getJSONObject("items"); val tag = "primjer $x"; fun l(k: String): List<String> { return strs(w.getJSONArray(k)) }; val d = Data(src.keyList().associateWith { src.getJSONObject(it) }, c.getJSONObject("settings"), { now }, zone); val p = d.items["p"]!!; val ex = exList(p)
            assertEquals("$tag dio", l("part"), d.activeInj().map { it.s("id") + partOf(it) }.sorted()); assertEquals("$tag ozljede", l("inj"), d.injFor(p).map { it.s("id") }.sorted()); assertEquals("$tag zamjena", l("alt"), d.altFor("2026-06-10").map { it.line }); assertEquals("$tag mišići", l("mus"), musInText(c.getString("t"))); assertEquals("$tag savjeti ${c.getString("n")}", l("tips"), tipsFor(c.getString("n")))
            assertEquals("$tag vježbe", l("txt"), ex.map { it.line }); assertEquals("$tag zbroj", listOf(w.getJSONArray("sum").getInt(0), w.getJSONArray("sum").getInt(1)), listOf(sumS(ex), sumR(ex))); assertEquals(tag, w.getInt("need"), d.need()); assertEquals("$tag zadnji", l("last"), ex.map { d.lastEx(it.n)?.ex?.txt ?: "" })
            val g = d.goalProg(d.items["g"]!!); assertEquals(tag, w.getJSONObject("goal").getDouble("p"), g.first, 1e-9); assertEquals(tag, w.getJSONObject("goal").getString("txt"), g.second); assertEquals(tag, l("late"), d.wtasks().filter { d.isLate(it) }.map { it.s("id") }.sorted()); assertEquals(tag, l("sort"), d.wtasks().sortedWith(wsort).map { it.s("id") }); assertEquals(tag, l("col"), listOf(d.pColor("pr1"), d.pColor("pr2"))) } }
    @Test fun kljucIzLozinke() = assertEquals(System.getenv("KLJUC") ?: "", if (System.getenv("KLJUC") == null) "" else deriveKey(" Web@Test.hr ", "lozinkač1234Š"))
}
