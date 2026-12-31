package hr.mojdan.app

import android.content.Intent
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.BySelector
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.UiObject2
import androidx.test.uiautomator.Until
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.util.regex.Pattern

@RunWith(AndroidJUnit4::class)
class FlowTest {
    private val ins = InstrumentationRegistry.getInstrumentation(); private val dev = UiDevice.getInstance(ins); private val dir = File("/sdcard/Pictures/proba"); private var n = 0
    private fun shot(name: String) { dev.waitForIdle(); Thread.sleep(700); dev.executeShellCommand("mkdir -p $dir"); dev.executeShellCommand("screencap -p $dir/${"%02d".format(++n)}_$name.png") }
    private fun find(s: BySelector, ms: Long = 12000): UiObject2 = dev.wait(Until.findObject(s), ms) ?: run { shot("greska"); throw AssertionError("Ne vidim: $s") }
    private fun scrollTo(s: BySelector, max: Double = .8): UiObject2 { repeat(14) { dev.wait(Until.findObject(s), 700)?.let { if (it.visibleCenter.y < dev.displayHeight * max) return it }; dev.swipe(dev.displayWidth / 2, (dev.displayHeight * .7).toInt(), dev.displayWidth / 2, (dev.displayHeight * .45).toInt(), 25) }; return find(s, 1000) }
    private fun tap(t: String) = find(By.text(t)).click()
    private fun type(label: String, t: String) { val l = find(By.text(label)).visibleBounds; val f = dev.findObjects(By.clazz("android.widget.EditText")).filter { it.visibleBounds.top >= l.top && it.visibleBounds.left <= l.right && it.visibleBounds.right >= l.left }.minByOrNull { it.visibleBounds.top }!!; f.text = t; Thread.sleep(400) }
    private fun nav(t: String) { find(By.desc(t).enabled(true)).click(); Thread.sleep(500) }
    private fun save(name: String) { val sp = By.text("Spremi"); scrollTo(sp, .97).click(); if (dev.wait(Until.gone(sp), 5000) != true) { shot("nije_spremljeno_$name"); throw AssertionError("Spremi ne radi: $name") } }

    @Test fun cijeliTijek() {
        val c = ins.targetContext; dev.executeShellCommand("pm grant ${c.packageName} android.permission.POST_NOTIFICATIONS")
        c.startActivity(c.packageManager.getLaunchIntentForPackage(c.packageName)!!.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); shot("prijava")
        type("E-mail", "web@test.hr"); type("Lozinka", "kriva-lozinka"); tap("Prijavi se"); find(By.text("E-mail ili lozinka nisu točni."), 40000)
        type("Lozinka", "lozinkač1234Š"); tap("Prijavi se"); find(By.textContains("Danas te čeka još"), 40000); Thread.sleep(1500); shot("pocetna")
        find(By.desc("Obaveze")).click(); find(By.textContains("Prvo pročitaj")); scrollTo(By.desc("Obavljeno: Popiti 2 L vode")).click(); shot("pocetna_dolje"); scrollTo(By.text("Pročitao sam")).click()
        find(By.desc("Obaveze")).click(); find(By.text("Raspored")); shot("obaveze"); scrollTo(By.textStartsWith("Kupi kruh")).click(); find(By.text("Pomakni")); shot("info"); tap("Obavljeno")
        find(By.desc("Dodaj")).click(); find(By.text("Što dodaješ?")); shot("dodaj"); tap("Termin"); type("Naziv", "Kava s Anom"); shot("termin")
        find(By.desc("Vrijeme")).click(); find(By.text("U redu")); shot("sat"); tap("U redu")
        scrollTo(By.text(Pattern.compile("Spremi"))).click(); dev.wait(Until.findObject(By.text("Svejedno spremi")), 2500)?.click(); scrollTo(By.textStartsWith("Kava s Anom")); shot("dodano")
        find(By.desc("Kalendar")).click(); shot("kalendar"); tap("Što slijedi"); shot("slijedi")
        find(By.desc("Obaveze")).click(); scrollTo(By.text("Presloži dan")).click(); find(By.text("Što s ostalim?")); shot("dogovor"); dev.pressBack()
        scrollTo(By.textStartsWith("Noge")).click(); tap("Pokreni trening"); find(By.text("Završi trening")); shot("uzivo"); scrollTo(By.desc("Obavljeno: serija 1, Čučanj sa šipkom")).click(); find(By.textStartsWith("Odmor 0:")); shot("odmor")
        dev.pressHome(); dev.openNotification(); find(By.text("Odmor")); shot("odmor_obavijest"); find(By.text("Odmor je gotov, kreni!"), 25000); shot("odmor_gotov"); dev.pressBack()
        c.startActivity(c.packageManager.getLaunchIntentForPackage(c.packageName)!!.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); find(By.text("Preskoči")).click(); tap("Završi trening"); find(By.text("Kako je prošlo?")); shot("trening"); save("trening"); find(By.text("Odmor")); shot("dnevnik")
        nav("Trening"); tap("Danas"); shot("trening_danas"); scrollTo(By.desc("Uredi: Noge")).click(); find(By.text("Uredi trening")); shot("plan"); scrollTo(By.text("Dodaj vježbe"), .9).click(); shot("vjezbe"); dev.pressBack(); Thread.sleep(700)
        nav("Obaveze"); nav("Trening"); tap("Kalorije"); tap("Upiši hranu"); type("Što si jeo", "piletina kuhana"); find(By.textContains("Piletina, prsa (kuhana)")).click(); type("Koliko grama", "200"); shot("hrana"); save("hrana"); find(By.text("300 kcal")); shot("kalorije")
        tap("Suplementi"); shot("suplementi"); tap("San"); shot("san"); tap("Ozljede"); shot("ozljede")
        nav("Posao"); find(By.text("Moj posao")); shot("posao"); for (x in listOf("Popis", "Ploča", "Crta", "Ciljevi", "Projekti", "Vrijeme")) { tap(x); shot("posao_$x") }
        tap("Popis"); scrollTo(By.text("Dizajn naslovnice")).click(); find(By.text("Počni raditi")).click(); find(By.textStartsWith("Zaustavi")); scrollTo(By.desc("Obavljeno: skica")).click(); shot("zadatak")
        nav("Edukacija"); tap("Engleski"); shot("tema"); tap("Lekcija 1"); shot("lekcija"); tap("Prošao sam"); find(By.text("Vrati kao neprođeno"))
        nav("Početna"); shot("pocetna2"); repeat(6) { dev.swipe(dev.displayWidth / 2, dev.displayHeight / 3, dev.displayWidth / 2, (dev.displayHeight * .8).toInt(), 15) }; find(By.desc("Postavke")).click(); find(By.text("Podsjetnici")); shot("postavke"); scrollTo(By.text("Pošalji probni podsjetnik")).click()
        dev.openNotification(); find(By.text("Podsjetnici rade")); shot("obavijest"); dev.pressBack(); dev.pressHome()
        assertNull(Store.account.value?.takeIf { it.expired }); Thread.sleep(4000)
    }
}
