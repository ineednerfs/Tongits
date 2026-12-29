#!/usr/bin/env bash
A=com.ineednerfs.tongits
adb shell settings put secure immersive_mode_confirmations confirmed
adb install build/out/Tongits.apk; adb logcat -c
shot() { adb exec-out screencap -p > shot$1.png; echo "shot $1 pid: $(adb shell pidof $A)"; }
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 22; shot 1
Y=1430; for y in 1430 1475 1520; do adb shell input tap 540 $y; sleep 1; done; sleep 18; shot 2
adb shell input keyevent 3; sleep 2; adb shell input swipe 540 1900 540 500 250; sleep 4; shot 3
adb shell am force-stop $A; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 18; shot 4; shot 5
adb logcat -d -b crash > crash.txt; echo "crash lines: $(wc -l < crash.txt)"
