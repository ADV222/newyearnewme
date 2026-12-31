#!/bin/bash
# proba na emulatoru; podsjetnik se čeka s ugašenom aplikacijom
set -x
adb shell settings put global hide_error_dialogs 1; sleep 30; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null
adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0; adb shell settings put global animator_duration_scale 0
adb shell service call alarm 3 s16 Europe/Zagreb >/dev/null; adb shell cmd uimode night ${1:-no}; adb shell getprop persist.sys.timezone; adb shell date
P=hr.mojdan.app; adb install -r android/app/build/outputs/apk/debug/app-debug.apk; adb install -r android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
TZ=Europe/Zagreb node android/seed.mjs seed
timeout 600 adb shell am instrument -w $P.test/androidx.test.runner.AndroidJUnitRunner | tee out/test.txt
adb shell dumpsys alarm | grep -c "$P" | tee out/alarma.txt
adb shell am kill $P; adb shell pidof $P && echo "jos radi"
grep -q "OK (" out/test.txt && K=40 || K=1
R=ne; for i in $(seq $K); do adb shell dumpsys notification --noredact | grep -q "String (Zubar)" && { R=da; break; }; sleep 8; done; echo "podsjetnik s ugasenom aplikacijom: $R" | tee out/podsjetnik.txt
adb shell cmd statusbar expand-notifications; sleep 2; adb shell screencap -p /sdcard/Pictures/proba/90_podsjetnik.png; adb shell cmd statusbar collapse
adb shell cmd uimode night yes; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1; sleep 6; adb shell screencap -p /sdcard/Pictures/proba/91_tamno.png
adb pull /sdcard/Pictures/proba out/slike; adb logcat -d -b crash > out/pad.txt
TZ=Europe/Zagreb node android/seed.mjs check | tee out/provjera.txt
S=$(ls -d $ANDROID_HOME/build-tools/* | sort -V | tail -1); $S/zipalign -f 4 android/app/build/outputs/apk/release/app-release-unsigned.apk /tmp/r.apk; keytool -genkeypair -keystore /tmp/proba.jks -storepass android -keypass android -alias a -keyalg RSA -dname CN=Proba -validity 9; $S/apksigner sign --ks /tmp/proba.jks --ks-pass pass:android /tmp/r.apk; adb uninstall $P; adb install /tmp/r.apk; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1; sleep 6; adb exec-out screencap -p > out/slike/99_izdanje.png; adb logcat -d -b crash > out/pad2.txt
grep -q "OK (" out/test.txt && [ $R = da ] && ! grep -q false out/provjera.txt && grep -q true out/provjera.txt
