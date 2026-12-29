#!/usr/bin/env bash
A=com.ineednerfs.tongits
adb shell settings put secure immersive_mode_confirmations confirmed
adb install build/out/Tongits.apk; adb logcat -c
shot() { adb exec-out screencap -p > shot$1.png; echo "shot $1 pid: $(adb shell pidof $A)"; }
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 22; shot 1
adb shell input tap 540 1430; sleep 1; shot 2; sleep 20; shot 3
adb shell am force-stop $A; sleep 1; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 18; shot 4
gh release download v1.0.0 -p Tongits.apk -O real.apk && adb install -r real.apk && adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 18; shot 5
adb logcat -d -b crash > crash.txt; echo "crash lines: $(wc -l < crash.txt)"
