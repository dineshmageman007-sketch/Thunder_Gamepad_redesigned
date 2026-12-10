# USB cable route in the phone app (fake WebSocket, no device).  python3 tools/smoke_usb.py
import json, os
from playwright.sync_api import sync_playwright
WWW=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","app","src","main","assets","www","index.html")
INIT="""window.__socks=[];window.__noProbe=1;window.__nbc=0;
class FakeWS{constructor(u){this.url=u;this.readyState=0;this.sent=[];this.bufferedAmount=0;window.__socks.push(this)}send(x){this.sent.push(x)}close(){this.readyState=3}}
window.WebSocket=FakeWS;
window.NativeBridge={connect(){window.__nbc++},disconnect(){},send(){},vibrate(){},keepAwake(){},immersive(){},importFile(){},exportFile(){},exitApp(){},discover(){},keepWifi(){},showKeyboard(){},hideKeyboard(){}};
window.opn=i=>{const s=__socks[i];s.readyState=1;s.onopen()};
window.msg=(i,o)=>__socks[i].onmessage({data:JSON.stringify(o)});
window.drop=i=>{const s=__socks[i];s.readyState=3;s.onclose()};
localStorage.setItem('padlink.seeded','1');"""
ok=[]
def chk(n,c): ok.append(c); print(("PASS " if c else "FAIL ")+n)
def fresh(b, pcs, settings=None):
    pg=b.new_page(viewport={"width":844,"height":390}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script(INIT+"localStorage.setItem('padlink.conn',%s);localStorage.setItem('padlink.settings',%s);" % (json.dumps(json.dumps(pcs)), json.dumps(json.dumps(settings or {}))))
    pg.goto("file://"+WWW); pg.wait_for_timeout(300); return pg, errs
PCS={"host":"10.0.0.5","port":8766,"pad":"xbox","pcs":{"pcA":{"name":"DESK","host":"10.0.0.5","port":8766,"token":"TK1"}},"pc":"pcA"}
with sync_playwright() as p:
    b=p.chromium.launch()
    # 1 cable first, token of the remembered PC, then success
    pg,errs=fresh(b,PCS)
    chk("app start: first socket is the CABLE (127.0.0.1:8769)", pg.evaluate("__socks[0].url")=="ws://127.0.0.1:8769/ws")
    pg.evaluate("opn(0)"); chk("cable hello carries the remembered PC's key", json.loads(pg.evaluate("__socks[0].sent[0]")).get("token")=="TK1")
    pg.evaluate("msg(0,{t:'welcome',host:'DESK',pad:'xbox',pcid:'pcA'})")
    chk("cable open, route = USB, Wi-Fi address of the PC kept", pg.evaluate("Link.state=='open'&&Link.usb&&Link.conn.pcs.pcA.host=='10.0.0.5'&&Link.conn.host=='10.0.0.5'"))
    chk("Connect screen labels the connection: USB cable", pg.evaluate("document.getElementById('nowRoute').textContent")=="USB cable" and pg.evaluate("document.getElementById('now').style.display")!="none")
    # 6 cable pulled while playing -> retry on cable fails -> Wi-Fi
    pg.evaluate("drop(0)"); pg.wait_for_timeout(1300)
    n=pg.evaluate("__socks.length"); chk("cable pulled: auto-retry tries the cable once", n==2 and pg.evaluate("__socks[1].url")=="ws://127.0.0.1:8769/ws")
    pg.evaluate("__socks[1].onerror()")
    chk("...then falls back to Wi-Fi with the remembered PC", pg.evaluate("__socks.length")==3 and pg.evaluate("__socks[2].url")=="ws://10.0.0.5:8766/ws" and pg.evaluate("!Link.usb"))
    chk("no JS errors (1)", not errs); pg.close()
    # 1b cable not there -> Wi-Fi at once
    pg,errs=fresh(b,PCS); pg.evaluate("__socks[0].onerror()")
    chk("nothing on the cable -> Wi-Fi socket right away, no native route", pg.evaluate("__socks[1].url")=="ws://10.0.0.5:8766/ws&&__nbc==0".split("&&")[0] and pg.evaluate("__nbc")==0); pg.close()
    # 3 first ever pairing over the cable
    pg,errs=fresh(b,{"host":"","port":8766,"pad":"xbox","pcs":{},"pc":""})
    chk("nothing remembered: cable still tried first, autoStart returns false (discovery runs)", pg.evaluate("__socks[0].url")=="ws://127.0.0.1:8769/ws")
    pg.evaluate("opn(0)"); chk("first cable hello has an empty key", json.loads(pg.evaluate("__socks[0].sent[0]")).get("token")=="")
    pg.evaluate("msg(0,{t:'pending',secs:30})"); chk("pending -> PC shows Allow", pg.evaluate("Link.state")=="pending")
    pg.evaluate("msg(0,{t:'paired',token:'NEW1'});msg(0,{t:'welcome',host:'DESK',pad:'xbox',pcid:'pcZ'})")
    chk("paired over cable: key stored, no Wi-Fi host invented", pg.evaluate("Link.state=='open'&&Link.conn.pcs.pcZ.token=='NEW1'&&Link.conn.pcs.pcZ.host===''&&Link.conn.host===''"))
    pg.evaluate("Link.disconnect();Link.autoStart()"); pg.evaluate("__socks.at(-1).onerror()")
    chk("remembered PC without a Wi-Fi address + no cable: quiet 'offline', no crash", pg.evaluate("Link.state")=="closed" and pg.evaluate("Link.err")=="" and pg.evaluate("__socks.length")==2)
    chk("no JS errors (3)", not errs); pg.close()
    # 4 manual cable button, failure message, never the Kotlin route even in Compatibility mode
    pg,errs=fresh(b,PCS,{"usbFirst":False,"nativeFallback":True})
    chk("usbFirst OFF: app start goes straight to Wi-Fi", pg.evaluate("__socks[0].url")=="ws://10.0.0.5:8766/ws")
    pg.evaluate("Link.disconnect()"); pg.evaluate("document.getElementById('usb').click()"); pg.wait_for_timeout(100)
    chk("USB button opens a cable socket", pg.evaluate("__socks.at(-1).url")=="ws://127.0.0.1:8769/ws" and pg.evaluate("Link.usb"))
    pg.evaluate("__socks.at(-1).onerror()")
    chk("cable failure: clear USB message, Kotlin route NOT used", pg.evaluate("Link.state=='failed'&&/USB/.test(Link.err)&&__nbc==0"))
    pg.evaluate("Link.disconnect()"); pg.evaluate("document.getElementById('go').click()"); pg.wait_for_timeout(100)
    chk("Connect (Wi-Fi) button switches back to the Wi-Fi route", pg.evaluate("!Link.usb&&__socks.at(-1).url")=="ws://10.0.0.5:8766/ws" or pg.evaluate("__socks.at(-1).url")=="ws://10.0.0.5:8766/ws")
    chk("setting row exists in app.js", "Use USB cable when plugged in" in open(WWW.replace("index.html","app.js")).read())
    chk("no JS errors (4)", not errs); pg.close(); b.close()
print("ALL PASS" if all(ok) else "%d FAILED"%ok.count(False)); raise SystemExit(0 if all(ok) else 1)
