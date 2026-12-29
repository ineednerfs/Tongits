#!/usr/bin/env bash
A=com.ineednerfs.tongits
adb install build/out/Tongits.apk; adb logcat -c
adb shell am start -W -n $A/.MainActivity
shot() { adb exec-out screencap -p > shot$1.png; echo "shot $1 pid: $(adb shell pidof $A)"; }
sleep 3; shot 1; sleep 12; shot 2; sleep 12; shot 3
adb shell wm size
adb shell input tap 540 1700; sleep 3; shot 4
adb shell input keyevent 4; sleep 2; shot 5
adb logcat -d > all.txt
adb logcat -d -b crash > crash.txt
grep -E "$A|AndroidRuntime|chromium|lowmemory|ActivityTaskManager.*(Force|died)|cr_|WebView" all.txt | tail -150 >> crash.txt
echo "=====CRASH====="; cut -c1-400 crash.txt
