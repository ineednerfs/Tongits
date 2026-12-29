#!/usr/bin/env bash
A=com.ineednerfs.tongits
adb shell settings put secure immersive_mode_confirmations confirmed
sleep 20
adb install build/out/Tongits.apk; adb logcat -c
shot() { adb exec-out screencap -p > shot$1.png; echo "shot $1 pid: $(adb shell pidof $A)"; }
adb shell am start -W -n $A/.MainActivity; sleep 25; shot 1
adb shell input tap 540 1810; sleep 3; adb shell input tap 540 1230; sleep 4; shot 2
adb shell input keyevent 3; sleep 4; adb shell am start -n $A/.MainActivity; sleep 5; shot 3
for i in 1 2 3; do adb shell am force-stop $A; sleep 1; adb shell am start -W -n $A/.MainActivity | grep -E "Status|Total"; sleep 14; echo "launch $i pid: $(adb shell pidof $A)"; done; shot 4
adb shell input keyevent 4; sleep 2; echo "after Back on menu: $(adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity')"; shot 5
adb logcat -d -b crash > crash.txt; adb logcat -d > all.txt
grep -E "$A|chromium" all.txt | grep -v Cronet | tail -60 >> crash.txt
echo "=====CRASH====="; cut -c1-300 crash.txt
