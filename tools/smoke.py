"""Run from repo root with Chromium and Python Playwright."""
import http.server
import threading
from playwright.sync_api import sync_playwright

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':720},locale='tr-TR',has_touch=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url) if not r.url.startswith(('http://127.0.0.1','data:','blob:')) else None)
    page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    page.on('console',lambda m: print(m.text) if m.type=='error' else None)
    page.goto('http://127.0.0.1:%d/?smoke'%server.server_port)
    page.wait_for_selector('canvas',timeout=10000)
    def run(js):
        return page.evaluate('()=>{const {w,audio}=rocks;'+js+'}')
    def click(x,y):
        page.wait_for_timeout(110)
        page.mouse.click(x,y)
    click(906,644)
    click(282,248)
    assert run("return localStorage.getItem('pr.lang')==='en'")
    for mode in (1,2,0):
        click(56,44)
        assert run('return audio.mode')==mode
    run('w.profile.gold=100')
    click(906,558)
    click(354,566)
    click(640,393)
    assert run('return w.profile.rate===1&&w.profile.skin==="blue"&&w.profile.gold===20')
    click(1096,138)
    click(906,457)
    page.keyboard.down('w')
    page.keyboard.down('Space')
    page.keyboard.press('Shift',delay=100)
    page.wait_for_timeout(240)
    assert run("return w.mode==='play'&&w.p.x!==640&&w.cool>0&&w.shots.index>0")
    page.keyboard.up('Space')
    page.keyboard.up('w')
    page.keyboard.press('Escape')
    assert run("return w.mode==='paused'")
    click(640,395)
    session=page.context.new_cdp_session(page)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':144,'y':495,'id':1},{'x':1153,'y':563,'id':2}]})
    before=run('return w.shots.index')
    page.wait_for_timeout(400)
    assert run('return w.p.a < -1 && w.shots.index>'+str(before))
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert run("""const control={turn:0,thrust:0}
    w.stage(1);w.p.x=1279;w.p.vx=200;w.step(control)
    if(w.p.x>10)return false
    w.damage(w.targets[0]);w.damage(w.targets.at(-1))
    if(w.targets.length!==7||w.targets.at(-1).size!==2)return false
    w.points(10000);if(w.lives!==4)return false
    for(const k of ['spinach','triple','shield','magnet'])w.loot.spawn(k,w.p,0,0,20,8)
    w.step(control);if(w.power.spinach!==8||!w.power.shield||!w.power.magnet||!w.power.triple)return false
    for(const n of [2,5,6,10]){
      w.stage(n);for(let i=0;i<410;i++){w.immune=3;w.step(control)}
      if(n%5===0&&!w.boss.round)return false
    }
    w.stage(3);w.targets=[];w.credit(5);w.step(control);return w.mode==='clear'""")
    click(640,365)
    page.wait_for_timeout(180)
    assert run('return w.n===4&&w.profile.gold===30')
    run('w.lives=1;w.immune=0;w.hurt()')
    click(640,292)
    assert run("return w.used&&w.mode==='play'&&w.lives===1")
    assert not errors,errors
    print('PASS Chromium | menus, audio, shop, input, wrapping, splits, life, powers, waves, bosses, browser rewards, local requests')
    browser.close()
    server.shutdown()
