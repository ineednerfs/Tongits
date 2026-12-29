#!/usr/bin/env bash
A=com.ineednerfs.tongits
adb shell settings put secure immersive_mode_confirmations confirmed
gh release download v1.0.1 -p Tongits.apk -O old.apk; adb install old.apk; adb logcat -c
shot() { adb exec-out screencap -p > shot$1.png; echo "shot $1 pid: $(adb shell pidof $A)"; }
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 22; shot 1
set -- 540 1585; for d in 0 45 90; do adb shell input tap $1 $(($2+d)); sleep 1; done; sleep 20; shot 2
adb shell am force-stop $A; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 18; shot 3
adb shell input tap 150 2368; sleep 3; shot 4; shot 5
adb logcat -d -b crash > crash.txt; echo "crash lines: $(grep -c tongits crash.txt)"; adb logcat -d | grep -E "CONSOLE.*(Error|error)" | head -5 | cut -c1-250
