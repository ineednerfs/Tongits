#!/usr/bin/env bash
A=com.ineednerfs.tongits
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell 'echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'; adb shell am set-debug-app --persistent com.android.chrome
gh release download v1.0.0 -p Tongits.apk -O old.apk; adb install old.apk; adb logcat -c
shot() { adb exec-out screencap -p > shot$1.png; echo "shot $1 pid: $(adb shell pidof $A)"; }
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 22; shot 1
for y in 1480 1530 1580; do adb shell input tap 540 $y; sleep 2; done; sleep 10; shot 2
adb logcat -d | grep -E "START u0.*(VIEW|github)" | cut -c1-260
gh release download v1.0.1 -p Tongits.apk -O new.apk; adb install -r new.apk; adb shell dumpsys package $A | grep versionName
adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 20; shot 3
adb shell input keyevent 3; sleep 4; shot 4; shot 5
adb logcat -d -b crash > crash.txt; echo "crash lines: $(grep -c tongits crash.txt)"
