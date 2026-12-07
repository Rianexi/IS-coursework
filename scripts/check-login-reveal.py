"""Check the login-only text reveal with real Chrome and Playwright."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080'
SHOTS = Path('.local/login-reveal')
SHOTS.mkdir(exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROME_PATH', 'C:/Program Files/Google/Chrome/Application/chrome.exe'), headless=True)
    page = browser.new_page(viewport={'width':1440, 'height':1000})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(BASE, wait_until='domcontentloaded')
    expect(page.get_by_role('heading', name='Вход в реестр')).to_be_visible()
    title = page.locator('h1 .scramble-text')
    phrase = page.locator('.login-typing')
    expect(title).to_have_attribute('data-phase', 'decode')
    page.screenshot(path=str(SHOTS / 'decoding.png'))
    expect(title).to_have_attribute('data-phase', 'hold')
    expect(phrase).to_have_attribute('data-phase', 'hold')
    original = page.get_by_label('Логин', exact=True).bounding_box()
    assert phrase.locator('.scramble-visible').inner_text().replace('\n', '') == 'Ваши открытия.'
    page.screenshot(path=str(SHOTS / 'desktop.png'))
    page.wait_for_function('document.querySelector(".login-typing").dataset.phase === "exit"', timeout=5000)
    expect(phrase).to_have_attribute('data-phase', 'hold')
    assert phrase.locator('.scramble-visible').inner_text().replace('\n', '') == 'Ваша коллекция.'
    current = page.get_by_label('Логин', exact=True).bounding_box()
    assert abs(current['y'] - original['y']) < 1, (original, current)
    page.get_by_label('Логин', exact=True).fill('admin')
    text = phrase.locator('.scramble-visible').inner_text().replace('\n', '')
    page.wait_for_timeout(4200)
    assert phrase.locator('.scramble-visible').inner_text().replace('\n', '') == text
    page.get_by_label('Пароль', exact=True).fill('PaleoDemo2026')
    page.get_by_role('button', name='Войти', exact=True).click()
    expect(page.get_by_role('heading', name='Реестр находок')).to_be_visible()
    expect(page.locator('.scramble-text')).to_have_count(0)
    expect(page.locator('.typewriter')).to_be_visible()
    print('PASS: decode sequence, phrase cycling, stable layout, focus pause, login and login-only scope')

    phone = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    phone.on('pageerror', lambda error: errors.append(str(error)))
    phone.goto(BASE)
    expect(phone.locator('.login-typing')).to_have_attribute('data-phase', 'hold')
    assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth')
    phone.screenshot(path=str(SHOTS / 'mobile.png'))
    phone.get_by_role('button', name='Приостановить анимации', exact=True).tap()
    expect(phone.locator('.login-typing')).to_have_attribute('data-phase', 'hold')
    assert phone.locator('.login-typing .scramble-visible').inner_text().replace('\n', '') == 'Ваши открытия.'
    print('PASS: mobile layout and global animation pause')

    reduced = browser.new_page(reduced_motion='reduce')
    reduced.on('pageerror', lambda error: errors.append(str(error)))
    reduced.goto(BASE)
    expect(reduced.locator('h1 .scramble-text')).to_have_attribute('data-phase', 'hold')
    assert reduced.locator('h1 .scramble-visible').inner_text().replace('\n', '') == 'Вход в реестр'
    assert reduced.locator('.login-typing .scramble-visible').inner_text().replace('\n', '') == 'Ваши открытия.'
    assert not errors, errors
    print('PASS: reduced motion shows readable static text; no JavaScript errors')
    browser.close()
