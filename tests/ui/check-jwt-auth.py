"""Check automatic JWT renewal and logout in real Chrome without changing collection data."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from support import chrome_path

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8080'

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome_path(), headless=True)
    context = browser.new_context(reduced_motion='reduce')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(BASE)
    page.get_by_label('Логин', exact=True).fill('admin')
    page.get_by_label('Пароль', exact=True).fill('PaleoDemo2026')
    page.get_by_role('button', name='Войти', exact=True).click()
    expect(page.get_by_role('heading', name='Реестр находок')).to_be_visible()
    jar = {c['name']: c for c in context.cookies()}
    assert 'JSESSIONID' not in jar
    assert jar['paleo_access']['httpOnly'] and jar['paleo_refresh']['httpOnly']
    assert 'paleo_access' not in page.evaluate('document.cookie')
    assert 'paleo_refresh' not in page.evaluate('document.cookie')
    old_refresh = jar['paleo_refresh']['value']
    context.clear_cookies(name='paleo_access')
    refreshes = []
    page.on('response', lambda response: refreshes.append(response.status) if response.url.endswith('/api/refresh') else None)
    page.reload()
    expect(page.get_by_role('heading', name='Реестр находок')).to_be_visible()
    assert refreshes == [204], refreshes
    jar = {c['name']: c for c in context.cookies()}
    assert jar['paleo_refresh']['value'] != old_refresh and 'paleo_access' in jar
    # If smoke fixtures exist, check a real attachment after access expiry too.
    for item in context.request.get(BASE + '/api/objects').json():
        detail = context.request.get(BASE + '/api/objects/' + str(item['id'])).json()
        materials = [m for m in detail['media'] if m.get('original_name')]
        if not materials:
            continue
        material = materials[0]
        page.get_by_label('Поиск', exact=True).fill(item['inventory_number'])
        page.get_by_role('button', name='Найти', exact=True).click()
        page.get_by_role('button', name=item['name'], exact=True).click()
        page.get_by_role('button', name='Материалы', exact=True).click()
        link = page.get_by_role('link', name=material['original_name'] + ' ↓', exact=True)
        expect(link).to_be_visible()
        context.clear_cookies(name='paleo_access')
        with page.expect_download() as downloaded:
            link.click()
        file = downloaded.value
        expected = context.request.get(BASE + '/api/objects/' + str(item['id']) + '/attachments/' + str(material['id'])).body()
        assert Path(file.path()).read_bytes() == expected
        print('PASS: protected attachment download renews JWT and preserves file bytes')
        break
    page.get_by_role('button', name='Выйти', exact=True).click()
    expect(page.get_by_role('heading', name='Вход в реестр')).to_be_visible()
    assert not {'paleo_access', 'paleo_refresh', 'JSESSIONID'} & {c['name'] for c in context.cookies()}
    assert not errors, errors
    print('PASS: JWT cookies stay outside JavaScript; page reload renews access once and logout clears authentication')
    browser.close()
