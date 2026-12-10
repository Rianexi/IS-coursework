"""Hold confirmation, validation and async outcomes; POSTs are intercepted, no collection writes."""
import sys
from playwright.sync_api import sync_playwright, expect
from support import chrome_path, REPORTS

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8080'
SHOTS = REPORTS / 'hold-submit'
SHOTS.mkdir(parents=True, exist_ok=True)


def open_form(page, login='admin'):
    page.goto(BASE, wait_until='networkidle')
    page.get_by_label('Логин', exact=True).fill(login)
    page.get_by_label('Пароль', exact=True).fill('PaleoDemo2026')
    page.get_by_role('button', name='Войти', exact=True).click()
    page.locator('.station-bar nav').get_by_role('button', name='Новые находки', exact=True).click()


def fill_form(page):
    for label, value in {'Название находки': 'Проверка удержания', 'Таксон': 'Ammonoidea',
                         'Место обнаружения': 'Ульяновская область', 'Широта': '54.31', 'Долгота': '48.40',
                         'Описание': 'Проверка формы', 'Состояние': 'Требует осмотра'}.items():
        page.get_by_label(label, exact=True).fill(value)
    for name in ['Палеонтолог и организация находки', 'Ответственный сотрудник и организация']:
        select = page.get_by_role('combobox', name=name, exact=True)
        if select.count():
            select.click()
            page.get_by_role('option').nth(1).click()
    page.get_by_role('button', name='Дата обнаружения', exact=True).click()
    page.get_by_role('button', name='Сегодня', exact=True).click()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome_path(), headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    open_form(page)
    requests = []
    page.route('**/api/objects', lambda route: requests.append(route) if route.request.method == 'POST' else route.continue_())
    button = page.get_by_role('button', name='Зарегистрировать', exact=True)
    button.click()
    assert not requests
    expect(button).to_have_attribute('data-mode', 'idle')
    assert not page.locator('input[name=name]').evaluate('(e)=>e.validity.valid')
    fill_form(page)
    button.scroll_into_view_if_needed()
    box = button.bounding_box()
    page.mouse.move(box['x'] + box['width']/2, box['y'] + box['height']/2)
    page.mouse.down()
    page.wait_for_timeout(450)
    page.screenshot(path=str(SHOTS / 'holding.png'))
    page.mouse.up()
    page.wait_for_timeout(350)
    expect(button).to_have_attribute('data-mode', 'idle')
    assert not requests
    page.get_by_label('Название находки', exact=True).press('Enter')
    assert not requests
    button.focus()
    page.keyboard.down('Space')
    page.wait_for_timeout(300)
    page.keyboard.up('Space')
    assert not requests
    page.keyboard.down('Enter')
    expect(button).to_have_attribute('data-mode', 'pending', timeout=5000)
    page.keyboard.up('Enter')
    assert len(requests) == 1
    assert requests[0].request.post_data_json['name'] == 'Проверка удержания'
    page.screenshot(path=str(SHOTS / 'pending.png'))
    requests[0].fulfill(status=400, content_type='application/json', body='{"message":"Повторите отправку"}')
    expect(button).to_have_attribute('data-mode', 'idle')
    expect(page.get_by_role('alert')).to_contain_text('Повторите отправку')
    assert not page.locator('[data-mode=done]').count()
    page.wait_for_timeout(400)
    button.focus()
    page.keyboard.down('Space')
    expect(button).to_have_attribute('data-mode', 'pending', timeout=5000)
    page.keyboard.up('Space')
    assert len(requests) == 2
    existing = page.request.get(BASE + '/api/objects').json()[0]
    requests[1].fulfill(status=200, json={'id': existing['id']})
    expect(page.locator('.hold-submit')).to_have_attribute('data-mode', 'done')
    page.wait_for_timeout(450)
    page.screenshot(path=str(SHOTS / 'success.png'))
    expect(page.get_by_role('heading', name=existing['name'], exact=True)).to_be_visible(timeout=5000)
    print('PASS: validation, short release, Enter bypass prevention, keyboard hold, one POST, error retry and success navigation')

    phone = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True, reduced_motion='reduce')
    phone.on('pageerror', lambda error: errors.append(error.stack))
    open_form(phone, 'paleontologist')
    fill_form(phone)
    sent = []
    phone.route('**/api/submissions', lambda route: sent.append(route) if route.request.method == 'POST' else route.continue_())
    control = phone.get_by_role('button', name='Отправить администратору', exact=True)
    control.scroll_into_view_if_needed()
    box = control.bounding_box()
    cdp = phone.context.new_cdp_session(phone)
    point = {'x': box['x']+box['width']/2, 'y':box['y']+box['height']/2, 'id':1}
    cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[point]})
    expect(control).to_have_attribute('data-mode','pending',timeout=5000)
    cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
    assert len(sent)==1
    sent[0].fulfill(status=200,json={'id':999999})
    expect(phone.locator('.hold-submit')).to_have_attribute('data-mode','done')
    assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth')
    phone.screenshot(path=str(SHOTS / 'mobile.png'))
    assert not errors, errors
    print('PASS: touch hold, mobile fit and reduced motion; no database writes or JavaScript errors')
    browser.close()
