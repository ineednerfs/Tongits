#!/usr/bin/env bash
A=com.ineednerfs.tongits
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -G 16M; adb install build/out/Tongits.apk
for i in 1 2 3 4 5 6 7 8; do adb shell am force-stop $A; sleep 1; echo "launch $i at $(adb shell date +%T)"; adb shell am start -W -n $A/.MainActivity >/dev/null; sleep 20; echo "launch $i pid: $(adb shell pidof $A)"; done
adb exec-out screencap -p > shot1.png; for i in 2 3 4 5; do cp shot1.png shot$i.png; done
adb logcat -d -b crash > crash.txt; adb logcat -d > all.txt
echo "=====WHY====="; grep -E "Killing|has died|Force stopping|Process .*exited|signal|am_kill|lmkd|WebViewUpdate|installPackage|Fatal|SIGABRT|Background: using" all.txt | grep -E "tongits|webview|WebView" | cut -c1-260 | tail -60
adb shell dumpsys activity exit-info $A | grep -E "timestamp|reason|description|subreason" | cut -c1-200 | head -60
