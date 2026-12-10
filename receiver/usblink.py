"""USB cable link for Thunder Gamepad (PC side).  Test: python3 tools/test_usblink.py

How it works: the phone talks to 127.0.0.1:USB_PORT on ITSELF; `adb reverse` tunnels that through the USB cable to the same port
on this PC, where core.py listens (loopback only, /ws route only). No Wi-Fi, no router. Needs "USB debugging" ON on the phone
(one time) and one tap on "Allow" on the phone.  Everything here runs on ONE background thread, never on the input path."""
import os, shutil, subprocess, sys, threading, time

USB_PORT = 8769
_NOWIN = getattr(subprocess, "CREATE_NO_WINDOW", 0)
_ST = {"adb": "", "bundled": False, "devices": [], "error": "", "checked": False}
_ON = [True]
_STOP = threading.Event()
_LOG = [lambda *a: None]
_LASTSIG = [None]


def set_logger(fn):
    _LOG[0] = fn


def set_enabled(on):
    _ON[0] = bool(on)


def _bundled_dirs():
    out = []
    if getattr(sys, "frozen", False):
        out.append(os.path.join(os.path.dirname(sys.executable), "adb"))
        mp = getattr(sys, "_MEIPASS", "")
        if mp:
            out.append(os.path.join(mp, "adb"))
    out.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "adb"))
    return out


def find_adb():
    """(path, bundled). A system adb wins over ours (two different adb versions would keep killing each other's server)."""
    exe = "adb.exe" if os.name == "nt" else "adb"
    p = shutil.which("adb")
    if p:
        return p, False
    for var in ("ANDROID_HOME", "ANDROID_SDK_ROOT"):
        b = os.environ.get(var)
        if b and os.path.isfile(os.path.join(b, "platform-tools", exe)):
            return os.path.join(b, "platform-tools", exe), False
    la = os.environ.get("LOCALAPPDATA")
    if la and os.path.isfile(os.path.join(la, "Android", "Sdk", "platform-tools", exe)):
        return os.path.join(la, "Android", "Sdk", "platform-tools", exe), False
    for d in _bundled_dirs():
        if os.path.isfile(os.path.join(d, exe)):
            return os.path.join(d, exe), True
    return "", False


def _adb(args, timeout=10):
    """(returncode, text). Replaced by a fake in tests."""
    adb = _ST["adb"]
    try:
        r = subprocess.run([adb] + list(args), capture_output=True, timeout=timeout, creationflags=_NOWIN)
        return r.returncode, (r.stdout or b"").decode("utf-8", "replace") + (r.stderr or b"").decode("utf-8", "replace")
    except Exception as e:
        return 1, str(e)


def parse_devices(text):
    """`adb devices -l` -> [{serial,state,name}] (emulators skipped)."""
    out = []
    for ln in text.splitlines():
        ln = ln.strip()
        if not ln or ln.startswith("List of devices") or ln.startswith("*"):
            continue
        parts = ln.split()
        if len(parts) < 2 or parts[0].startswith("emulator-"):
            continue
        model = ""
        for p in parts[2:]:
            if p.startswith("model:"):
                model = p[6:].replace("_", " ")
        out.append({"serial": parts[0], "state": parts[1], "name": model or parts[0]})
    return out


def _ensure_reverse(serial):
    rc, out = _adb(["-s", serial, "reverse", "--list"])
    tag = "tcp:%d" % USB_PORT
    if rc == 0 and any(l.count(tag) >= 2 for l in out.splitlines()):
        return True
    rc, out = _adb(["-s", serial, "reverse", tag, tag])
    if rc != 0:
        _ST["error"] = out.strip()[:160]
    return rc == 0


def poll_once():
    """One pass: find adb, list phones, make sure each ready phone has the tunnel. Returns seconds to wait before the next pass."""
    if not _ON[0]:
        _ST["devices"] = []
        return 2.0
    if not _ST["adb"]:
        _ST["adb"], _ST["bundled"] = find_adb()
    _ST["checked"] = True
    if not _ST["adb"]:
        _ST["devices"] = []
        return 10.0
    _ST["error"] = ""
    rc, out = _adb(["devices", "-l"], timeout=25)      # first call may start the adb server (a few seconds)
    if rc != 0:
        _ST["devices"] = []
        _ST["error"] = out.strip()[:160]
        _ST["adb"] = ""                                 # look again next time (adb may have been moved)
        return 5.0
    devs = parse_devices(out)
    for d in devs:
        d["linked"] = d["state"] == "device" and _ensure_reverse(d["serial"])
    _ST["devices"] = devs
    sig = tuple((d["serial"], d["state"], d["linked"]) for d in devs)
    if sig != _LASTSIG[0]:
        _LASTSIG[0] = sig
        for d in devs:
            _LOG[0]("USB: %s is %s%s" % (d["name"], d["state"], " - cable link ready" if d["linked"] else ""))
        if not devs:
            _LOG[0]("USB: no phone on the cable")
    return 2.5


def _loop():
    while not _STOP.is_set():
        try:
            wait = poll_once()
        except Exception as e:
            _ST["error"] = str(e)[:160]
            wait = 5.0
        _STOP.wait(wait)


def start():
    _STOP.clear()
    t = threading.Thread(target=_loop, daemon=True)
    t.start()
    return t


def snapshot():
    return {"on": _ON[0], "port": USB_PORT, "adb": bool(_ST["adb"]), "checked": _ST["checked"], "error": _ST["error"],
            "devices": [{"name": d["name"], "state": d["state"], "linked": bool(d.get("linked"))} for d in _ST["devices"]]}


def shutdown():
    """Stop polling; if the adb server was started from OUR bundled copy, stop it too so the folder is not left locked."""
    _STOP.set()
    if _ST["adb"] and _ST["bundled"]:
        try:
            _adb(["kill-server"], timeout=5)
        except Exception:
            pass
