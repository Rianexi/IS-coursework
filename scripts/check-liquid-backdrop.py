"""Check real WebGL motion, pause, mobile layout and login in Chrome."""
from io import BytesIO
from pathlib import Path
import os
import sys
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080'
SHOTS = Path('.local/liquid-backdrop')
SHOTS.mkdir(exist_ok=True)


def difference(a, b):
    diff = ImageChops.difference(Image.open(BytesIO(a)).convert('RGB'), Image.open(BytesIO(b)).convert('RGB'))
    return sum(ImageStat.Stat(diff).mean) / 3


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROME_PATH', 'C:/Program Files/Google/Chrome/Application/chrome.exe'), headless=True)
    page = browser.new_page(viewport={'width':1440,'height':1000})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(BASE, wait_until='networkidle')
    canvas = page.locator('.liquid-backdrop canvas')
    expect(canvas).to_be_visible()
    page.wait_for_timeout(1600)
    first = canvas.screenshot()
    page.wait_for_timeout(1800)
    second = canvas.screenshot()
    change = difference(first, second)
    assert change > .2, change
    dimensions = canvas.evaluate('(canvas) => [canvas.width,canvas.height]')
    assert dimensions[0] * dimensions[1] <= 1201000, dimensions
    page.screenshot(path=str(SHOTS / 'desktop.png'))
    print('PASS: WebGL background moves on its own; pixel difference', change)

    page.get_by_role('button', name='Приостановить анимации', exact=True).click()
    page.wait_for_timeout(150)
    first = canvas.screenshot()
    page.wait_for_timeout(800)
    second = canvas.screenshot()
    assert difference(first, second) < .02
    page.get_by_role('button', name='Включить анимации', exact=True).click()
    page.wait_for_timeout(1100)
    assert difference(second, canvas.screenshot()) > .1
    print('PASS: global pause freezes and resumes background')

    page.get_by_label('Логин', exact=True).fill('admin')
    page.get_by_label('Пароль', exact=True).fill('PaleoDemo2026')
    page.get_by_role('button', name='Войти', exact=True).click()
    expect(page.get_by_role('heading', name='Реестр находок')).to_be_visible()
    expect(page.locator('.liquid-backdrop')).to_have_count(0)
    print('PASS: background does not intercept form input; removed after login')

    phone = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    phone.on('pageerror', lambda error: errors.append(str(error)))
    phone.goto(BASE, wait_until='networkidle')
    expect(phone.locator('.liquid-backdrop canvas')).to_be_visible()
    assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth')
    phone.screenshot(path=str(SHOTS / 'mobile.png'))
    print('PASS: mobile layout')

    reduced = browser.new_page(reduced_motion='reduce')
    reduced.on('pageerror', lambda error: errors.append(str(error)))
    reduced.goto(BASE, wait_until='networkidle')
    frozen = reduced.locator('.liquid-backdrop canvas')
    first = frozen.screenshot()
    reduced.wait_for_timeout(600)
    assert difference(first, frozen.screenshot()) < .02
    fallback = browser.new_page()
    fallback.on('pageerror', lambda error: errors.append(str(error)))
    fallback.add_init_script('''
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === 'webgl' ? null : getContext.call(this, type, ...args);
      };
    ''')
    fallback.goto(BASE, wait_until='networkidle')
    expect(fallback.get_by_label('Логин', exact=True)).to_be_visible()
    fallback.get_by_label('Логин', exact=True).fill('admin')
    assert fallback.locator('.liquid-backdrop').evaluate('(node) => getComputedStyle(node).backgroundImage') != 'none'
    assert not errors, errors
    print('PASS: reduced motion and unavailable WebGL retain a static background; no JavaScript errors')
    browser.close()
