package hr.mojdan.app

import android.Manifest
import android.app.AlarmManager
import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import java.time.Instant
import java.time.LocalDate
import java.util.concurrent.TimeUnit

class App : Application() {
    override fun onCreate() {
        super.onCreate(); Popis.load(assets.open("popis.json").use { String(it.readBytes()) }); Store.init(this); Reminders.channels(this)
        WorkManager.getInstance(this).enqueueUniquePeriodicWork("sinkronizacija", ExistingPeriodicWorkPolicy.KEEP,
            PeriodicWorkRequestBuilder<SyncWorker>(30, TimeUnit.MINUTES).setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build())
    }
}

/** Povremeno povuče ono što je upisano na računalu i ponovno složi podsjetnike. */
class SyncWorker(c: Context, p: WorkerParameters) : CoroutineWorker(c, p) {
    override suspend fun doWork(): Result { if (Store.account.value != null) { Store.sync(); Reminders.schedule(applicationContext) }; return Result.success() }
}

object Reminders {
    const val DAN = "obaveze"; const val JUTRO = "pregled"; const val ODMOR = "odmor"; const val TEKE = "trening"
    private const val MAX = 60
    private fun prefs(c: Context) = c.getSharedPreferences("podsjetnici", Context.MODE_PRIVATE)
    fun on(c: Context) = prefs(c).getBoolean("on", true)
    fun before(c: Context) = prefs(c).getInt("before", 15)
    fun morning(c: Context): String = prefs(c).getString("morning", "09:00")!!
    fun set(c: Context, on: Boolean = on(c), before: Int = before(c), morning: String = morning(c)) { prefs(c).edit().putBoolean("on", on).putInt("before", before).putString("morning", morning).apply(); schedule(c) }
    fun allowed(c: Context) = NotificationManagerCompat.from(c).areNotificationsEnabled()

    fun channels(c: Context) = c.getSystemService(NotificationManager::class.java).createNotificationChannels(listOf(
        NotificationChannel(DAN, "Podsjetnici", NotificationManager.IMPORTANCE_HIGH).apply { description = "Prije svake obaveze s upisanim vremenom" },
        NotificationChannel(JUTRO, "Jutarnji pregled", NotificationManager.IMPORTANCE_DEFAULT),
        NotificationChannel(ODMOR, "Kraj odmora", NotificationManager.IMPORTANCE_HIGH).apply { description = "Kad na treningu završi odmor između serija"; enableVibration(true); vibrationPattern = longArrayOf(0, 200, 100, 200, 100, 300) },
        NotificationChannel(TEKE, "Trening u tijeku", NotificationManager.IMPORTANCE_LOW)))

    private fun pend(c: Context, slot: Int, i: Intent?): PendingIntent? = PendingIntent.getBroadcast(c, slot, i ?: Intent(c, ReminderReceiver::class.java).setAction("podsjetnik"), (if (i == null) PendingIntent.FLAG_NO_CREATE else PendingIntent.FLAG_UPDATE_CURRENT) or PendingIntent.FLAG_IMMUTABLE)
    private fun set(c: Context, at: Instant, p: PendingIntent) { val am = c.getSystemService(AlarmManager::class.java)
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.toEpochMilli(), p) else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.toEpochMilli(), p) }

    /** Briše stare alarme i slaže nove za sljedećih tjedan dana. */
    @Synchronized fun schedule(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java); val d = Store.data.value
        val on = on(c) && Store.account.value != null; var slot = 0
        fun base(what: String) = Intent(c, ReminderReceiver::class.java).setAction("podsjetnik").putExtra("what", what)
        if (on) {
            val m = morning(c); if (m.isNotEmpty()) for (n in 0..6) { val k = addDays(LocalDate.now().toString(), n); val t = d.at(k, hm(m)); if (t.isAfter(Instant.now())) set(c, t, pend(c, slot++, base("jutro"))!!) }
            for (r in d.reminders(before(c)).take(MAX - slot)) set(c, r.time, pend(c, slot++, base("stvar").putExtra("id", r.id).putExtra("key", r.key).putExtra("s", r.s))!!)
        }
        while (slot < MAX) pend(c, slot++, null)?.let { am.cancel(it); it.cancel() }
    }
    /** Odmor između serija: brojač u obavijestima i alarm na kraju, radi i sa zaključanim mobitelom. */
    private var restEnd = 0L
    @Synchronized fun rest(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java); val nm = NotificationManagerCompat.from(c); val l = Store.data.value.items["live"]?.let { Live(it) }; val r = l?.rest; val end = if (r == null || l.paused || r.on("rang")) 0L else r.optLong("end")
        if (l == null) { nm.cancel("teke", 1); nm.cancel("odmor", 1) }
        if (end == restEnd && l != null) return; restEnd = end
        val i = Intent(c, ReminderReceiver::class.java).setAction("odmor").putExtra("end", end); val p = PendingIntent.getBroadcast(c, 9001, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        if (l == null || end <= System.currentTimeMillis()) { am.cancel(p); nm.cancel("teke", 1); return }
        nm.cancel("odmor", 1)
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setAlarmClock(AlarmManager.AlarmClockInfo(end, open(c)), p) else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, p)
        post(c, "teke", NotificationCompat.Builder(c, TEKE).setContentTitle("Odmor").setContentText(nextTxt(l)).setWhen(end).setUsesChronometer(true).setChronometerCountDown(true).setOngoing(true).setSilent(true))
    }
    private fun nextTxt(l: Live) = l.next?.let { (i, k) -> "Slijedi: ${l.exs[i].n}, serija ${k + 1}" } ?: "Zadnja serija je gotova"
    fun restOver(c: Context, end: Long) { val l = Store.data.value.items["live"]?.let { Live(it) } ?: return; if (l.paused || l.rest?.optLong("end") != end) return; NotificationManagerCompat.from(c).cancel("teke", 1)
        post(c, "odmor", NotificationCompat.Builder(c, ODMOR).setContentTitle("Odmor je gotov, kreni!").setContentText(nextTxt(l)).setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_ALARM).setTimeoutAfter(60_000)) }
    fun clear(c: Context) = NotificationManagerCompat.from(c).cancelAll()

    private fun open(c: Context) = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)
    private fun post(c: Context, tag: String, b: NotificationCompat.Builder) { if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        NotificationManagerCompat.from(c).notify(tag, 1, b.setSmallIcon(R.drawable.ic_note).setColor(0xFF0B63F6.toInt()).setAutoCancel(true).setContentIntent(open(c)).build()) }

    fun test(c: Context) = post(c, "proba", NotificationCompat.Builder(c, DAN).setContentTitle("Podsjetnici rade").setContentText("Ovako će izgledati podsjetnik.").setPriority(NotificationCompat.PRIORITY_HIGH))
    fun show(c: Context, i: Intent) {
        val d = Store.data.value; if (Store.account.value == null) return
        if (i.getStringExtra("what") == "jutro") { val t = d.today(); val n = d.left(d.day(t)).size; if (n == 0) return; val s = d.summary()
            return post(c, "jutro", NotificationCompat.Builder(c, JUTRO).setContentTitle("Danas te čeka još ${stvari(n)}").setContentText(s).setStyle(NotificationCompat.BigTextStyle().bigText(s))) }
        val id = i.getStringExtra("id") ?: return; val key = i.getStringExtra("key") ?: return; val s = i.getIntExtra("s", 0)
        /* u međuvremenu je možda obavljeno, pomaknuto ili otkazano */
        val x = d.dayItems(key).find { it.id == id && !it.done && it.s == s } ?: return
        val left = jr((d.at(key, s).toEpochMilli() - System.currentTimeMillis()) / 6e4); val tag = "$key|$id"
        val b = NotificationCompat.Builder(c, DAN).setContentTitle(x.title).setContentText((if (left > 0) "Za ${mins(left)}, u ${fmt(s)}" else "Počinje sad, u ${fmt(s)}") + ". Traje ${mins(x.dur)}.").setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_REMINDER).setWhen(d.at(key, s).toEpochMilli())
        fun act(a: String) = PendingIntent.getBroadcast(c, (a + tag).hashCode(), Intent(c, ReminderReceiver::class.java).setAction(a).putExtras(i).putExtra("tag", tag), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        if (x.cat != "tr") b.addAction(0, "Obavljeno", act("gotovo"))
        post(c, tag, b.addAction(0, "Podsjeti za 10 min", act("kasnije")))
    }
    fun later(c: Context, i: Intent) = set(c, Instant.now().plusSeconds(600), PendingIntent.getBroadcast(c, ("p" + i.getStringExtra("tag")).hashCode(), Intent(c, ReminderReceiver::class.java).setAction("ponovno").putExtras(i), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Store.init(c); i.getStringExtra("tag")?.let { NotificationManagerCompat.from(c).cancel(it, 1) }
        when (i.action) {
            "podsjetnik", "ponovno" -> { Reminders.show(c, i); if (i.action == "podsjetnik") Reminders.schedule(c) }
            "kasnije" -> Reminders.later(c, i)
            "odmor" -> Reminders.restOver(c, i.getLongExtra("end", 0))
            "gotovo" -> { val id = i.getStringExtra("id") ?: return; val key = i.getStringExtra("key") ?: return
                if (Store.data.value.dayItems(key).none { it.id == id && !it.done }) return
                Store.apply(Store.data.value.toggle(id, key)); val p = goAsync(); CoroutineScope(Dispatchers.IO).launch { try { withTimeoutOrNull(8000) { Store.sync() } } finally { p.finish() } } }
        }
    }
}

class RescheduleReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) { if (i.action in listOf(Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED)) { Store.init(c); Reminders.schedule(c); Reminders.rest(c) } }
}
