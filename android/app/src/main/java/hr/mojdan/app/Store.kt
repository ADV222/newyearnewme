package hr.mojdan.app

import android.content.Context
import android.util.AtomicFile
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.text.Normalizer
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

class ApiError(val code: String, val status: Int) : IOException(code)
class Account(val id: String, val email: String, val expired: Boolean)
class SyncState(val text: String, val ok: Boolean = true)

/** Lozinka ne napušta uređaj: šalje se samo ključ izveden iz nje, jednako kao na stranici. */
fun deriveKey(email: String, pass: String): String {
    val salt = MessageDigest.getInstance("SHA-256").digest(("moj-dan|v1|" + email.trim().lowercase()).toByteArray())
    val spec = PBEKeySpec(Normalizer.normalize(pass, Normalizer.Form.NFKC).toCharArray(), salt, 600_000, 256)
    val k = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded; spec.clearPassword()
    return Base64.getUrlEncoder().withoutPadding().encodeToString(k)
}

/** Sve se odmah zapiše na uređaj, a zatim pošalje na račun. Radi i bez interneta, promjene pričekaju. */
object Store {
    private const val COOKIE = "__Host-mojdan"
    private lateinit var ctx: Context
    private val prefs by lazy { ctx.getSharedPreferences("racun", Context.MODE_PRIVATE) }
    private val file by lazy { AtomicFile(File(ctx.filesDir, "podaci.json")) }
    private val lock = Any()
    private val net = Mutex()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var docs = LinkedHashMap<String, JSONObject>()
    private val out = LinkedHashMap<String, Int>()
    private var rev = 0L
    private var n = 0
    private var pending: Job? = null

    val account = MutableStateFlow<Account?>(null)
    val data = MutableStateFlow(Data(emptyMap(), null))
    val state = MutableStateFlow(SyncState(""))
    val toast = MutableSharedFlow<String>(extraBufferCapacity = 4)

    fun init(c: Context) {
        if (::ctx.isInitialized) return
        ctx = c.applicationContext
        prefs.getString("id", null)?.let { account.value = Account(it, prefs.getString("email", "")!!, prefs.getBoolean("expired", false)) }
        if (account.value != null && file.baseFile.exists()) runCatching {
            val b = JSONObject(String(file.readFully())); rev = b.optLong("rev"); n = b.optInt("n")
            b.getJSONObject("docs").let { d -> for (k in d.keyList()) docs[k] = d.getJSONObject(k) }; b.getJSONObject("out").let { o -> for (k in o.keyList()) out[k] = o.getInt(k) }
        }.onFailure { docs.clear(); out.clear(); rev = 0; n = 0; prefs.edit().putBoolean("pulled", false).apply() }
        firstPull.value = account.value != null && !prefs.getBoolean("pulled", false)
        publish()
    }
    private var seen = HashMap<String, Pair<JSONObject, JSONObject>>()
    private fun publish() { val items = LinkedHashMap<String, JSONObject>(); var set: JSONObject? = null; val now = HashMap<String, Pair<JSONObject, JSONObject>>()
        for ((k, v) in docs) if (k == "settings") set = v else { val old = seen[k]; val x = if (old != null && old.first === v) old else v to JSONObject(v.toString()).put("id", k); now[k] = x; items[k] = x.second }
        seen = now; data.value = Data(items, set) }
    /* zapis na disk ide u pozadini; više brzih promjena spoji se u jedan zapis */
    private val disk = java.util.concurrent.Executors.newSingleThreadExecutor(); private val dirty = java.util.concurrent.atomic.AtomicBoolean()
    private fun later() { if (dirty.compareAndSet(false, true)) disk.execute { dirty.set(false); synchronized(lock) { if (account.value != null) write() } } }
    fun flush() { disk.submit {}.get() }
    private fun write() {
        val d = JSONObject(); for ((k, v) in docs) d.put(k, v); val o = JSONObject(); for ((k, v) in out) o.put(k, v)
        val s = file.startWrite(); try { s.write(obj("docs" to d, "out" to o, "rev" to rev, "n" to n).toString().toByteArray()); file.finishWrite(s) } catch (e: IOException) { file.failWrite(s); state.value = SyncState("Na mobitelu nema mjesta za spremanje.", false) }
    }

    fun apply(c: Change?) {
        if (c == null || account.value == null) return
        synchronized(lock) {
            for (o in c.saves) { val id = o.s("id"); docs[id] = o.copy().apply { remove("id") }; out[id] = ++n }
            for (id in c.removes) if (docs.remove(id) != null) out[id] = ++n
            later(); publish()
        }
        if (c.note.isNotEmpty()) toast.tryEmit(c.note)
        if (c.saves.any { it.s("id") != "live" } || c.removes.any { it != "live" }) Reminders.schedule(ctx); if (c.saves.any { it.s("id") == "live" } || "live" in c.removes) Reminders.rest(ctx); soon()
    }
    fun save(o: JSONObject) = apply(Change(listOf(o)))
    fun saveSettings(vararg p: Pair<String, Any?>) = save(data.value.settings.with(*p))
    fun soon(ms: Long = 900) { synchronized(lock) { pending?.cancel(); pending = scope.launch { delay(ms); sync() } } }
    fun waiting(): Int = synchronized(lock) { out.size }

    suspend fun sync(): Boolean = withContext(Dispatchers.IO) { net.withLock {
        val acc = account.value ?: return@withLock false; if (acc.expired) return@withLock false
        try {
            var more = true; var touched = false
            while (more) {
                val sent = HashMap<String, Int>(); val ch = JSONArray(); val since: Long
                synchronized(lock) { since = rev; var size = 0
                    for ((id, v) in out) { val s = docs[id]?.toString(); size += s?.length ?: 0; if (ch.length() > 0 && (ch.length() >= 200 || size > 900_000)) break; sent[id] = v; ch.put(obj("id" to id, "data" to s)) } }
                val r = api("sync", obj("user" to acc.id, "since" to since, "changes" to ch))
                synchronized(lock) {
                    if (account.value?.id != acc.id) return@withLock false
                    for ((id, v) in sent) if (out[id] == v) out.remove(id)
                    for (d in r.list("docs")) { val id = d.s("id"); if (id in out) continue; val t = if (d.isNull("data")) null else d.getString("data")
                        if (docs[id]?.toString() == t) continue; touched = true; if (t == null) docs.remove(id) else docs[id] = JSONObject(t) }
                    rev = r.optLong("rev"); more = r.optBoolean("more") || out.isNotEmpty(); if (touched || sent.isNotEmpty() || rev != since) write()
                }
            }
            if (firstPull.value) { prefs.edit().putBoolean("pulled", true).commit(); touched = true }
            if (touched) { synchronized(lock) { publish() }; Reminders.schedule(ctx); Reminders.rest(ctx) }
            firstPull.value = false
            state.value = SyncState("Sve je spremljeno online, " + java.time.LocalTime.now().toString().take(5)); true
        } catch (e: ApiError) {
            if (e.status == 401 || e.status == 409) { prefs.edit().putBoolean("expired", true).apply(); account.value = Account(acc.id, acc.email, true) }
            state.value = SyncState(if (e.code == "full") "Prostor na računu je pun, nove promjene ostaju samo ovdje." else "Online spremanje trenutno ne radi. Pokušavam ponovno.", false); false
        } catch (e: IOException) { val w = waiting(); state.value = SyncState(if (w > 0) "Nema interneta. Promjena na čekanju: $w." else "Nema interneta. Radiš s podacima na mobitelu.", false); false }
    } }

    /* ---- račun ---- */
    private fun api(path: String, body: JSONObject?): JSONObject {
        val c = URL(BuildConfig.SERVER + "/api/" + path).openConnection() as HttpURLConnection
        try {
            c.connectTimeout = 15000; c.readTimeout = 30000; c.useCaches = false; c.instanceFollowRedirects = false; c.setRequestProperty("User-Agent", "MojDan-Android/" + BuildConfig.VERSION_NAME)
            prefs.getString("token", null)?.let { c.setRequestProperty("Cookie", "$COOKIE=$it") }
            if (body != null) { c.requestMethod = "POST"; c.doOutput = true; c.setRequestProperty("Content-Type", "application/json"); c.outputStream.use { it.write(body.toString().toByteArray()) } }
            val st = c.responseCode; val text = (if (st < 400) c.inputStream else c.errorStream)?.use { String(it.readBytes()) } ?: ""
            val j = runCatching { JSONObject(text) }.getOrDefault(JSONObject())
            if (st !in 200..299) throw ApiError(j.s("error").ifEmpty { "server" }, st)
            c.headerFields.entries.filter { it.key.equals("set-cookie", true) }.flatMap { it.value }.firstOrNull { it.startsWith("$COOKIE=") }?.let { prefs.edit().putString("token", it.substringAfter('=').substringBefore(';')).commit() }
            return j
        } finally { c.disconnect() }
    }
    private fun enter(r: JSONObject) {
        val u = r.getJSONObject("user"); val id = u.getString("id")
        synchronized(lock) {
            if (account.value?.id != id) { docs.clear(); out.clear(); rev = 0; n = 0; write(); prefs.edit().putBoolean("pulled", false).commit() }
            prefs.edit().putString("id", id).putString("email", u.getString("email")).putBoolean("expired", false).commit()
        }
    }
    /** Račun postaje aktivan tek kad prvi put povučemo podatke, da prazan mobitel ne prepiše ono što je na računu. */
    suspend fun activate(): Boolean { val id = prefs.getString("id", null) ?: return false; if (!prefs.getBoolean("pulled", false)) firstPull.value = true
        account.value = Account(id, prefs.getString("email", "")!!, false); return sync() }
    val firstPull = MutableStateFlow(false)
    suspend fun login(email: String, pass: String) = withContext(Dispatchers.IO) { net.withLock { enter(api("login", obj("email" to email, "key" to deriveKey(email, pass)))) } }
    suspend fun register(email: String, pass: String): String = withContext(Dispatchers.IO) { net.withLock { val r = api("register", obj("email" to email, "key" to deriveKey(email, pass))); enter(r); r.s("code") } }
    suspend fun logout() { withContext(Dispatchers.IO) { net.withLock {
        runCatching { api("logout", JSONObject()) }
        synchronized(lock) { pending?.cancel(); account.value = null; docs.clear(); out.clear(); rev = 0; n = 0; prefs.edit().clear().commit(); file.delete(); publish() } } }
        state.value = SyncState(""); Reminders.schedule(ctx); Reminders.clear(ctx) }
}
