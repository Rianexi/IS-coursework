"""Run against a running site: python scripts/check-map-interactions.py URL.

Requires Playwright and Chrome; MAP_TEST_USER / MAP_TEST_PASSWORD override demo login.
"""
import os
import sys
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8080'


def open_map(page):
    page.goto(BASE, wait_until='networkidle')
    page.get_by_label('Логин', exact=True).fill(os.getenv('MAP_TEST_USER', 'admin'))
    page.get_by_label('Пароль', exact=True).fill(os.getenv('MAP_TEST_PASSWORD', 'PaleoDemo2026'))
    page.get_by_role('button', name='Войти', exact=True).click()
    page.locator('.station-bar nav').get_by_role('button', name='Карта находок', exact=True).click()
    slider = page.get_by_role('slider', name='Масштаб карты', exact=True)
    expect(slider).to_be_visible(timeout=35000)
    page.locator('.map').scroll_into_view_if_needed()
    return slider


def zoom(slider):
    return int(slider.get_attribute('aria-valuenow'))


def reset(page):
    page.get_by_role('button', name='Показать все', exact=True).click()
    page.wait_for_timeout(700)
    page.locator('.map').scroll_into_view_if_needed()


def marker_position(page):
    return page.locator('.map [class*="placemark-overlay"]').first.bounding_box()


def map_position(page):
    box = page.locator('.map').bounding_box()
    return box['x'] + box['width'] * .4, box['y'] + box['height'] * .65


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.getenv('CHROME_PATH', 'C:/Program Files/Google/Chrome/Application/chrome.exe'),
        headless=True,
    )
    errors = []
    page = browser.new_page(viewport={'width': 1440, 'height': 1100},
                            has_touch=os.getenv('MAP_TEST_TOUCH_DESKTOP') == '1',
                            reduced_motion='no-preference')
    page.on('pageerror', lambda error: errors.append(str(error)))
    slider = open_map(page)
    page.wait_for_timeout(800)
    before = marker_position(page)
    x, y = map_position(page)
    page.mouse.move(x, y)
    page.mouse.down(button='left')
    page.mouse.move(x + 120, y - 50, steps=20)
    expect(page.locator('.map')).to_have_attribute('data-mouse-dragging', 'true')
    page.mouse.up(button='left')
    expect(page.locator('.map')).not_to_have_attribute('data-mouse-dragging', 'true')
    page.wait_for_timeout(1000)
    after = marker_position(page)
    assert abs(after['x'] - before['x']) > 70, (before, after)
    print('PASS: mouse drag moves geographic markers')

    # Release outside the map, then start a second drag in the opposite direction.
    reset(page)
    before = marker_position(page)
    x, y = map_position(page)
    page.mouse.move(x, y)
    page.mouse.down(button='left')
    page.mouse.move(x + 60, page.locator('.map').bounding_box()['y'] - 15, steps=20)
    expect(page.locator('.map')).to_have_attribute('data-mouse-dragging', 'true')
    page.mouse.up(button='left')
    expect(page.locator('.map')).not_to_have_attribute('data-mouse-dragging', 'true')
    page.wait_for_timeout(400)
    after = marker_position(page)
    assert abs(after['y'] - before['y']) > 100, (before, after)
    reset(page)
    before = marker_position(page)
    x, y = map_position(page)
    page.mouse.move(x, y)
    page.mouse.down(button='left')
    page.mouse.move(x - 100, y + 40, steps=20)
    page.mouse.up(button='left')
    page.wait_for_timeout(400)
    after = marker_position(page)
    assert after['x'] < before['x'] - 70, (before, after)
    print('PASS: release beyond map and repeated reverse drag')

    reset(page)
    x, y = map_position(page)
    page.mouse.move(x, y)
    before = zoom(slider)
    page.mouse.wheel(0, -180)
    page.wait_for_function('(old) => Number(document.querySelector(".map-zoom [role=slider]").getAttribute("aria-valuenow")) > old', arg=before)
    before = zoom(slider)
    page.wait_for_timeout(600)
    page.mouse.wheel(0, 180)
    page.wait_for_function('(old) => Number(document.querySelector(".map-zoom [role=slider]").getAttribute("aria-valuenow")) < old', arg=before)
    print('PASS: wheel zoom in and out synchronizes Jelly Slider')

    page.wait_for_timeout(600)
    before = zoom(slider)
    page.locator('.map [class*="zoom__plus"]').click()
    expect(slider).to_have_attribute('aria-valuenow', str(before + 1))
    page.locator('.map [class*="zoom__minus"]').click()
    expect(slider).to_have_attribute('aria-valuenow', str(before))
    page.wait_for_timeout(600)
    page.mouse.dblclick(*map_position(page))
    expect(slider).to_have_attribute('aria-valuenow', str(before + 1))
    print('PASS: native +/- buttons and double click zoom')

    page.wait_for_timeout(600)
    before = marker_position(page)
    x, y = map_position(page)
    page.mouse.move(x, y)
    page.mouse.down(button='left')
    page.mouse.move(x + 95, y + 30, steps=20)
    expect(page.locator('.map')).to_have_attribute('data-mouse-dragging', 'true')
    page.mouse.up(button='left')
    page.wait_for_timeout(400)
    after = marker_position(page)
    assert after['x'] > before['x'] + 65, (before, after)
    print('PASS: dragging still works after wheel and double click zoom')

    phone = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True,
                             has_touch=True, reduced_motion='reduce')
    phone.on('pageerror', lambda error: errors.append(str(error)))
    phone_slider = open_map(phone)
    phone.wait_for_timeout(800)
    cdp = phone.context.new_cdp_session(phone)
    x, y = map_position(phone)

    def touch(kind, points):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [
            {'x': px, 'y': py, 'id': index + 1} for index, (px, py) in enumerate(points)]})

    before = marker_position(phone)
    touch('touchStart', [(x, y)])
    for step in range(1, 16):
        touch('touchMove', [(x + step * 6, y - step * 2)])
        phone.wait_for_timeout(20)
    touch('touchEnd', [])
    phone.wait_for_timeout(800)
    after = marker_position(phone)
    assert abs(after['x'] - before['x']) > 50, (before, after)
    print('PASS: single finger drag')

    reset(phone)
    before = zoom(phone_slider)
    x, y = map_position(phone)
    touch('touchStart', [(x - 20, y), (x + 20, y)])
    for spread in range(24, 94, 4):
        touch('touchMove', [(x - spread, y), (x + spread, y)])
        phone.wait_for_timeout(30)
    touch('touchEnd', [])
    phone.wait_for_function('(old) => Number(document.querySelector(".map-zoom [role=slider]").getAttribute("aria-valuenow")) > old', arg=before)
    assert not errors, errors
    assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print('PASS: two finger pinch zoom; no JavaScript errors or horizontal overflow')
    browser.close()
