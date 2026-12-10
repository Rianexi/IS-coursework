"""Browser checks for styled form controls. Requires Playwright and local Chrome.

Run against the demo site: python tests/ui/check-field-pickers.py http://localhost:8080
Creation requests are intercepted so this check does not add database records.
"""
from support import chrome_path, REPORTS
import re
import sys
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080'
SHOTS = REPORTS / 'picker-check'
SHOTS.mkdir(parents=True, exist_ok=True)


def login(page):
    page.goto(BASE, wait_until='networkidle')
    page.get_by_label('Логин', exact=True).fill('admin')
    page.get_by_label('Пароль', exact=True).fill('PaleoDemo2026')
    page.get_by_role('button', name='Войти', exact=True).click()
    expect(page.get_by_role('heading', name='Реестр находок')).to_be_visible()


def select(page, label, index=1):
    trigger = page.get_by_role('combobox', name=label, exact=True)
    trigger.click()
    page.get_by_role('option').nth(index).click()
    expect(trigger).to_have_attribute('aria-expanded', 'false')


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome_path(), headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 1100})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    login(page)
    field = page.get_by_role('combobox', name='Статус', exact=True)
    field.focus()
    field.press('ArrowDown')
    expect(page.get_by_role('listbox')).to_be_visible()
    field.press('ArrowDown')
    field.press('Enter')
    assert page.locator('select[name=status]').input_value()
    page.get_by_role('button', name='Сбросить фильтры', exact=True).click()
    expect(page.locator('select[name=status]')).to_have_value('')
    field.click()
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS / 'filters-desktop.png'))
    field.press('Escape')
    expect(field).to_be_focused()
    print('PASS: keyboard select, escape, form reset and styled listbox')

    page.locator('.station-bar nav').get_by_role('button', name='Новые находки', exact=True).click()
    expect(page.get_by_role('heading', name='Новые находки')).to_be_visible()
    select(page, 'Палеонтолог и организация находки')
    holder = page.get_by_role('combobox', name='Ответственный сотрудник и организация', exact=True)
    holder.click()
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS / 'select-desktop.png'))
    page.get_by_role('option').nth(1).click()

    date = page.get_by_role('button', name='Дата обнаружения', exact=True)
    date.click()
    dialog = page.get_by_role('dialog', name='Дата обнаружения — календарь')
    expect(dialog).to_be_visible()
    dialog.locator('.calendar-period').click()
    dialog.locator('.calendar-period').click()
    # Reach a leap year directly through the custom year and month views.
    dialog.get_by_role('button', name='2024', exact=True).click()
    dialog.get_by_role('button', name='Февраль', exact=True).click()
    dialog.get_by_role('button', name=re.compile('^29 февраля 2024')).click()
    expect(page.locator('input[name=date]')).to_have_value('2024-02-29')
    expect(date).to_be_focused()
    date.click()
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS / 'calendar-desktop.png'))
    day = dialog.get_by_role('button', name=re.compile('^29 февраля 2024'))
    day.press('ArrowRight')
    expect(dialog.get_by_role('button', name=re.compile('^1 марта 2024'))).to_be_focused()
    page.keyboard.press('Escape')
    expect(date).to_be_focused()
    expect(page.locator('input[name=date]')).to_have_value('2024-02-29')
    print('PASS: leap day, year/month navigation, calendar keyboard and ISO form value')

    values = {'Название находки': 'Проверка элементов формы', 'Таксон': 'Ammonoidea',
              'Место обнаружения': 'Тестовое местонахождение', 'Широта': '55.75', 'Долгота': '37.61',
              'Описание': 'Проверка интерфейса', 'Состояние': 'Хорошее'}
    for label, value in values.items():
        page.get_by_label(label, exact=True).fill(value)
    # Required custom selects must block submission with an inline error.
    select(page, 'Ответственный сотрудник и организация', 0)
    page.get_by_role('button', name='Зарегистрировать', exact=True).click()
    expect(holder).to_have_attribute('aria-invalid', 'true')
    expect(page.get_by_role('listbox')).to_be_visible()
    page.get_by_role('option').nth(1).click()
    payloads = []

    def intercept(route):
        if route.request.method == 'POST':
            payloads.append(route.request.post_data_json)
            route.fulfill(status=400, content_type='application/json', body='{"message":"Проверка формы завершена"}')
        else:
            route.continue_()

    page.route('**/api/objects', intercept)
    page.get_by_role('button', name='Зарегистрировать', exact=True).focus()
    page.keyboard.down('Space')
    page.wait_for_timeout(1600)
    page.keyboard.up('Space')
    expect(page.get_by_role('alert')).to_contain_text('Проверка формы завершена')
    assert payloads[0]['date'] == '2024-02-29', payloads
    assert payloads[0]['holder'] and payloads[0]['discoverer'], payloads
    print('PASS: required validation and real form serialization; no database writes')

    page.locator('.station-bar nav').get_by_role('button', name='Справочники', exact=True).click()
    page.locator('.table-wrap').first.get_by_role('button').first.click()
    page.locator('summary').filter(has_text='Редактировать организацию').click()
    stored = page.locator('select[name=type]')
    original = stored.input_value()
    assert original
    stored.evaluate('(control) => control.form.reset()')
    expect(stored).to_have_value(original)
    select(page, 'Тип', 0)
    stored.evaluate('(control) => control.form.reset()')
    expect(stored).to_have_value(original)
    print('PASS: existing initial select value survives form reset')

    phone = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    phone.on('pageerror', lambda error: errors.append(str(error)))
    login(phone)
    phone.locator('.station-bar nav').get_by_role('button', name='Новые находки', exact=True).click()
    phone.get_by_role('combobox', name='Ответственный сотрудник и организация', exact=True).click()
    expect(phone.get_by_role('listbox')).to_be_visible()
    phone.wait_for_timeout(300)
    phone.screenshot(path=str(SHOTS / 'select-mobile.png'))
    phone.get_by_role('option').nth(1).tap()
    phone.get_by_role('button', name='Дата обнаружения', exact=True).tap()
    expect(phone.get_by_role('dialog')).to_be_visible()
    phone.wait_for_timeout(300)
    phone.screenshot(path=str(SHOTS / 'calendar-mobile.png'))
    box = phone.get_by_role('dialog').bounding_box()
    assert box['x'] >= 0 and box['x'] + box['width'] <= 391, box
    phone.get_by_role('button', name='Сегодня', exact=True).tap()
    assert phone.locator('input[name=date]').input_value()
    assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert page.evaluate('getComputedStyle(document.documentElement).scrollbarColor') != 'auto'
    assert not errors, errors
    print('PASS: mobile touch, viewport positioning, styled scrollbar, no JavaScript errors')
    browser.close()
