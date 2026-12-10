# Connect screen: one entry per PC, connection type label, no stale PCs.  python3 tools/smoke_connect.py
import json, os
from playwright.sync_api import sync_playwright
WWW=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","app","src","main","assets","www","index.html")
INIT="""window.__socks=[];window.__disc=0;
class FakeWS{constructor(u){this.url=u;this.readyState=0;this.sent=[];window.__socks.push(this)}send(x){this.sent.push(x)}close(){this.readyState=3}}
window.WebSocket=FakeWS;
window.NativeBridge={connect(){},disconnect(){},send(){},vibrate(){},keepAwake(){},immersive(){},importFile(){},exportFile(){},exitApp(){},discover(){window.__disc++},keepWifi(){},showKeyboard(){},hideKeyboard(){},route(h){return h.startsWith('192.168.43.')?'hotspot':'wifi'}};
localStorage.setItem('padlink.seeded','1');localStorage.setItem('padlink.settings',JSON.stringify({usbFirst:false}));"""
ok=[]
def chk(n,c): ok.append(c); print(("PASS " if c else "FAIL ")+n)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":844,"height":390}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.add_init_script(INIT); pg.goto("file://"+WWW); pg.wait_for_timeout(300)
    two=[{"name":"Dineshhh","host":"192.168.1.7","port":8766,"pcid":"A","via":"wifi"},{"name":"Dineshhh","host":"10.92.224.14","port":8766,"pcid":"A","via":"usbtether"}]
    pg.evaluate("l=>Native.onMessage(JSON.stringify({t:'found',list:l}))",two)
    rows=pg.evaluate("[...document.querySelectorAll('#found .found')].map(e=>e.textContent)")
    chk("PC reachable 2 ways -> 2 rows, each labeled, wired first", len(rows)==2 and "USB tethering" in rows[0] and "10.92.224.14" in rows[0] and "Wi-Fi" in rows[1] and "192.168.1.7" in rows[1])
    chk("cable row hidden while the cable is not usable", pg.evaluate("document.getElementById('usb').style.display")=="none")
    pg.evaluate("__socks.at(-1).readyState=1;__socks.at(-1).onopen()"); pg.wait_for_timeout(50)
    chk("cable works -> USB cable row appears, probe sent no hello", pg.evaluate("document.getElementById('usb').style.display")!="none" and pg.evaluate("__socks.at(-1).sent.length")==0)
    pg.evaluate("Link.usbReady=false;Link.emit('found')")
    pg.evaluate("Native.onMessage(JSON.stringify({t:'found',list:[]}))")
    chk("network changed -> list replaced, no stale PC", pg.evaluate("document.querySelectorAll('#found .found').length")==0)
    chk("empty list explains what to do", "No PC found" in pg.evaluate("document.getElementById('findNote').textContent"))
    pg.evaluate("l=>Native.onMessage(JSON.stringify({t:'found',list:l}))",[two[0]])
    pg.evaluate("Link.usbReady=false;Link.emit('found')")
    pg.evaluate("document.querySelector('#found .found').click()"); pg.wait_for_timeout(100)
    chk("tap -> connects to that address", pg.evaluate("__socks.at(-1).url")=="ws://192.168.1.7:8766/ws")
    pg.evaluate("__socks.at(-1).readyState=1;__socks.at(-1).onopen();msg=o=>__socks.at(-1).onmessage({data:JSON.stringify(o)});msg({t:'welcome',host:'Dineshhh',pad:'xbox',pcid:'A'})")
    chk("connected panel shows Wi-Fi", pg.evaluate("document.getElementById('nowRoute').textContent")=="Wi-Fi" and pg.evaluate("document.getElementById('pick').style.display")=="none")
    chk("rail chip + continue card name the connection", pg.evaluate("document.querySelector('#chip b').textContent")=="Wi-Fi")
    pg.evaluate("Native.onMessage(JSON.stringify({t:'link',state:'closed'}))"); pg.evaluate("Link.disconnect()")
    d0=pg.evaluate("__disc"); pg.evaluate("window.dispatchEvent(new Event('offline'))")
    chk("network event -> list cleared and a new search started", pg.evaluate("__disc")>d0 and pg.evaluate("Link.found.length")==0)
    chk("typed address on a hotspot range is classified", pg.evaluate("Link.routeOfHost('192.168.43.5')")=="hotspot")
    chk("no js errors", not errs)
    b.close()
print("ALL PASS" if all(ok) else "FAILED"); raise SystemExit(0 if all(ok) else 1)
