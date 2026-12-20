"""Short, offline browser regressions. Requires a running loopback server on 4212."""
from playwright.sync_api import sync_playwright
from statistics import median
from math import ceil

with sync_playwright() as api:
    browser=api.chromium.launch(channel="chrome")
    errors=[]
    page=browser.new_page(viewport={'width':1280,'height':800})
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto('http://127.0.0.1:4212/')
    def click(selector):page.locator(selector).click()
    def move(key,ms):
        page.keyboard.down(key)
        page.wait_for_timeout(ms)
        page.keyboard.up(key)
    click('#go')
    page.locator('.lesson').wait_for()
    page.wait_for_timeout(650)
    move('ArrowUp',5280)
    move('ArrowLeft',1850)
    page.keyboard.down('ArrowUp')
    page.locator('#progress').filter(has_text='Bridge strain').wait_for()
    times=page.evaluate("""()=>new Promise(resolve=>{
        const deltas=[]
        let last=null
        function tick(t){
            if(last)deltas.push(t-last)
            last=t
            if(document.querySelector('#panel').open||deltas.length>700)resolve(deltas)
            else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
    })""")
    page.keyboard.up('ArrowUp')
    print('Deck pressure to outcome',round(sum(times)/1000,2),'s',round(1000*len(times)/sum(times),2),
          'callbacks/s. p50, p95, worst ms',*[round(t,2) for t in (median(times), sorted(times)[ceil(.95*len(times))-1], max(times))])
    assert sum(times)>3100
    assert page.locator('#headline').text_content()=='Copper gave way'
    click('#responses button:first-child')
    assert page.locator('#progress').text_content().startswith('0 following')
    click('.lesson button')
    assert page.locator('.lesson').count()==0
    page.keyboard.press('Escape')
    page.get_by_role('button',name='Replay lesson').click()
    page.locator('.lesson').wait_for()
    page.keyboard.press('Escape')
    page.get_by_role('button',name='Back to title').click()
    click('#tour')
    page.wait_for_timeout(200)
    click('#where')
    page.locator('#liveMap').wait_for()
    click('#closeMap')
    click('.tourBook')
    page.get_by_role('button',name='Choose a venue',exact=False).click()
    page.get_by_role('button',name='Brine Organ',exact=False).click()
    page.keyboard.down('Shift')
    move('ArrowDown',14200)
    page.keyboard.up('Shift')
    page.wait_for_timeout(250)
    print('South walk',page.locator('#task').text_content(),page.locator('#progress').text_content())
    assert 'tide pipes' in page.locator('#task').text_content().lower()
    assert not errors,errors
    browser.close()
