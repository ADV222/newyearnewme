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
    private fun scrollTo(s: BySelector): UiObject2 { repeat(9) { dev.wait(Until.findObject(s), 700)?.let { if (it.visibleCenter.y < dev.displayHeight * 0.84) return it }; dev.swipe(dev.displayWidth / 2, (dev.displayHeight * .7).toInt(), dev.displayWidth / 2, (dev.displayHeight * .45).toInt(), 25) }; return find(s, 1000) }
    private fun tap(t: String) = find(By.text(t)).click()
    private fun type(label: String, t: String) { val s = By.clazz("android.widget.EditText"); find(s); (if (label == "Lozinka") dev.findObjects(s).last() else dev.findObjects(s).minByOrNull { it.visibleBounds.top * 10 + it.visibleBounds.left / 100 }!!).text = t; Thread.sleep(300) }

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
        scrollTo(By.textStartsWith("Noge")).click(); tap("Odradio sam"); type("Stvarno trajalo (min)", "50"); shot("trening"); val sp = By.text("Spremi"); find(sp).click(); if (dev.wait(Until.gone(sp), 4000) != true) { shot("nije_spremljeno"); throw AssertionError("Spremi ne radi") }; shot("nakon_treninga")
        find(By.desc("Početna")).click(); repeat(6) { dev.swipe(dev.displayWidth / 2, dev.displayHeight / 3, dev.displayWidth / 2, (dev.displayHeight * .8).toInt(), 15) }; find(By.desc("Postavke")).click(); find(By.text("Podsjetnici")); shot("postavke"); scrollTo(By.text("Pošalji probni podsjetnik")).click()
        dev.openNotification(); find(By.text("Podsjetnici rade")); shot("obavijest"); dev.pressBack(); dev.pressHome()
        assertNull(Store.account.value?.takeIf { it.expired }); Thread.sleep(4000)
    }
}
