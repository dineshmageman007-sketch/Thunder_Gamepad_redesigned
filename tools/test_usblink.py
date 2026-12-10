"""USB cable link logic with a FAKE adb (no phone, no Windows).  python3 tools/test_usblink.py"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "receiver"))
import usblink as u
bad = 0
def check(n, c):
    global bad; print(("PASS " if c else "FAIL ") + n); bad += 0 if c else 1

# parse
txt = ("List of devices attached\n* daemon started successfully\nR58M1234  device usb:1-2 product:o1s model:SM_G991B device:o1s transport_id:3\n"
       "ABC999  unauthorized usb:1-3 transport_id:4\nemulator-5554 device\nOFF1 offline\n")
d = u.parse_devices(txt)
check("parse: 3 phones, emulator skipped", [x["serial"] for x in d] == ["R58M1234", "ABC999", "OFF1"])
check("parse: model name + states", d[0]["name"] == "SM G991B" and d[1]["state"] == "unauthorized" and d[2]["state"] == "offline")

# poll with fake adb
calls = []; reverse_list = [""]
def fake(args, timeout=10):
    calls.append(list(args))
    if args[:2] == ["devices", "-l"]: return 0, txt
    if args[2:4] == ["reverse", "--list"]: return 0, reverse_list[0]
    if args[2] == "reverse": reverse_list[0] = "(reverse) tcp:8769 tcp:8769\n"; return 0, "8769"
    return 1, "?"
u._adb = fake; u._ST["adb"] = "C:\\fake\\adb.exe"; logs = []; u.set_logger(lambda *a: logs.append(" ".join(map(str, a))))
w = u.poll_once()
s = u.snapshot()
check("poll: tunnel created only for the ready phone", [c for c in calls if c[2:3] == ["reverse"] and c[3] != "--list"] == [["-s", "R58M1234", "reverse", "tcp:8769", "tcp:8769"]])
check("snapshot: linked / unauthorized / port", s["devices"][0]["linked"] and not s["devices"][1]["linked"] and s["devices"][1]["state"] == "unauthorized" and s["port"] == 8769)
check("poll: logs the phone once", any("SM G991B" in l and "ready" in l for l in logs))
n = len(logs); calls.clear(); u.poll_once()
check("second poll: tunnel already there -> no new reverse, no log spam", not [c for c in calls if len(c) > 3 and c[2] == "reverse" and c[3] != "--list"] and len(logs) == n)
# unplug
txt2 = "List of devices attached\n"
fake2 = lambda a, timeout=10: (0, txt2) if a[:2] == ["devices", "-l"] else fake(a, timeout)
u._adb = fake2; u.poll_once()
check("unplug: no devices + logged", u.snapshot()["devices"] == [] and any("no phone" in l for l in logs))
# disabled
u.set_enabled(False); calls.clear(); u.poll_once()
check("switch off: adb not called, devices cleared", not calls and u.snapshot()["devices"] == [] and not u.snapshot()["on"])
u.set_enabled(True)
# adb missing
u._ST["adb"] = ""; u.find_adb = lambda: ("", False); w = u.poll_once()
check("no adb: reported, slow retry", u.snapshot()["adb"] is False and u.snapshot()["checked"] and w >= 10)
# adb broken
u.find_adb = lambda: ("C:\\x\\adb.exe", False); u._adb = lambda a, timeout=10: (1, "adb server version mismatch"); u._ST["adb"] = ""
u.poll_once()
check("adb error text is shown", "mismatch" in u.snapshot()["error"])
# find_adb order: PATH beats bundled
import shutil; real = shutil.which
shutil.which = lambda n: "C:\\sys\\adb.exe"; r = u.__dict__["find_adb"]
import importlib; importlib.reload(u); shutil.which = lambda n: "C:\\sys\\adb.exe"
check("find_adb: system adb wins over bundled", u.find_adb() == ("C:\\sys\\adb.exe", False))
shutil.which = real
print("ALL PASS" if not bad else "%d FAILED" % bad); sys.exit(1 if bad else 0)
