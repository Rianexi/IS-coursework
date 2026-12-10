"""Check both interactive specimen scenes without changing database records."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

BASE=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8080'
out=Path('.local/specimen-check'); out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True)
    page=browser.new_page(viewport={'width':1440,'height':1000})
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(BASE,wait_until='networkidle')
    for screen in ['login','registry']:
        figure=page.locator('.specimen-scan')
        expect(figure).to_be_visible()
        style=figure.evaluate('(e)=>[getComputedStyle(e).borderTopWidth,getComputedStyle(e).backgroundColor,getComputedStyle(e).backdropFilter]')
        assert style[0]=='0px' and style[1]=='rgba(0, 0, 0, 0)' and style[2]=='none',style
        figure.get_by_role('button',name='Облако точек',exact=True).click()
        canvas=figure.locator('canvas')
        expect(canvas).to_have_attribute('data-points-ready','true')
        page.wait_for_timeout(1600)
        before=canvas.evaluate('(c)=>c.toDataURL()')
        page.wait_for_timeout(700)
        assert before!=canvas.evaluate('(c)=>c.toDataURL()')
        box=canvas.bounding_box(); page.mouse.move(box['x']+box['width']*.45,box['y']+box['height']*.48)
        page.wait_for_timeout(500)
        page.screenshot(path=str(out/(screen+'-points.png')))
        page.get_by_role('button',name='Приостановить анимации',exact=True).click()
        page.wait_for_timeout(100)
        before=canvas.evaluate('(c)=>c.toDataURL()'); page.wait_for_timeout(500)
        assert before==canvas.evaluate('(c)=>c.toDataURL()')
        page.get_by_role('button',name='Включить анимации',exact=True).click()
        figure.get_by_role('button',name='Пересобрать облако точек').click()
        expect(canvas).to_have_attribute('data-points-ready','true')
        figure.get_by_role('button',name='Образец',exact=True).click()
        page.wait_for_timeout(400); page.screenshot(path=str(out/(screen+'-surface.png')))
        if screen=='login':
            page.get_by_label('Логин',exact=True).fill('admin')
            page.get_by_label('Пароль',exact=True).fill('PaleoDemo2026')
            page.get_by_role('button',name='Войти',exact=True).click()
            expect(page.get_by_role('heading',name='Реестр находок')).to_be_visible()
    phone=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
    phone.on('pageerror',lambda e:errors.append(str(e)))
    phone.goto(BASE,wait_until='networkidle')
    phone.get_by_role('button',name='Облако точек',exact=True).tap()
    canvas=phone.locator('.specimen-points'); expect(canvas).to_have_attribute('data-points-ready','true')
    before=canvas.evaluate('(c)=>c.toDataURL()'); phone.wait_for_timeout(400)
    assert before==canvas.evaluate('(c)=>c.toDataURL()')
    assert phone.evaluate('document.documentElement.scrollWidth<=innerWidth')
    phone.screenshot(path=str(out/'mobile.png'),full_page=True)
    assert not errors,errors
    print('PASS: frameless login and registry, animated point depth, replay, pause, mobile and reduced motion')
    browser.close()
