import os, re, subprocess, sys, time, xml.etree.ElementTree as ET

ADB = os.path.expandvars(r"%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe")
OUT = os.path.join(os.path.dirname(__file__), "out")


def adb(*a, binary=False):
    r = subprocess.run([ADB, *a], capture_output=True)
    return r.stdout if binary else r.stdout.decode("utf-8", "replace")


def dump():
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    x = adb("shell", "cat", "/sdcard/ui.xml")
    x = x[x.find("<?xml"):]
    return ET.fromstring(x)


def nodes():
    out = []
    for n in dump().iter("node"):
        b = re.findall(r"\d+", n.get("bounds", "[0,0][0,0]"))
        x1, y1, x2, y2 = map(int, b)
        out.append(dict(text=n.get("text", ""), desc=n.get("content-desc", ""), rid=n.get("resource-id", ""),
                        cls=n.get("class", ""), x=(x1 + x2) // 2, y=(y1 + y2) // 2, clickable=n.get("clickable") == "true"))
    return out


def texts():
    return [n["text"] or n["desc"] for n in nodes() if n["text"] or n["desc"]]


def find(pat, field=None):
    for n in nodes():
        vals = [n[field]] if field else [n["text"], n["desc"], n["rid"]]
        if any(v and re.search(pat, v, re.I) for v in vals):
            return n
    return None


def tap(pat, wait=1.5, field=None, scroll=3):
    for _ in range(scroll + 1):
        n = find(pat, field)
        if n:
            adb("shell", "input", "tap", str(n["x"]), str(n["y"]))
            time.sleep(wait)
            return True
        swipe_up()
    print("  NO ENCONTRADO:", pat)
    return False


def tapxy(x, y, wait=1.2):
    adb("shell", "input", "tap", str(x), str(y)); time.sleep(wait)


def type_into(pat, text):
    tap(pat, 0.6)
    adb("shell", "input", "keyevent", "KEYCODE_MOVE_END")
    for _ in range(40):
        adb("shell", "input", "keyevent", "KEYCODE_DEL")
    adb("shell", "input", "text", text.replace(" ", "%s"))
    time.sleep(0.4)


def swipe_up():
    adb("shell", "input", "swipe", "540", "1700", "540", "700", "300"); time.sleep(0.8)


def swipe_down():
    adb("shell", "input", "swipe", "540", "700", "540", "1700", "300"); time.sleep(0.8)


def back(wait=1.2):
    adb("shell", "input", "keyevent", "KEYCODE_BACK"); time.sleep(wait)


def hide_kb():
    adb("shell", "input", "keyevent", "111"); time.sleep(0.5)


def shot(name):
    png = adb("exec-out", "screencap", "-p", binary=True)
    open(os.path.join(OUT, f"apk_{name}.png"), "wb").write(png)
    print("ok", name)
