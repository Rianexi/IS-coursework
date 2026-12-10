"""JWT cookies, rotation, replay and logout against an isolated demo installation."""
import base64
import json
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:58081'


def decode(part):
    return json.loads(base64.urlsafe_b64decode(part + '=' * (-len(part) % 4)))


with sync_playwright() as p:
    def client(state=None):
        return p.request.new_context(base_url=BASE, storage_state=state)

    def post(context, path):
        csrf = context.get('/api/csrf').json()
        return context.post('/api' + path, headers={csrf['header']: csrf['token']})

    def login():
        context = client()
        csrf = context.get('/api/csrf').json()
        result = context.post('/api/login', form={'username': 'admin', 'password': 'PaleoDemo2026'},
                              headers={csrf['header']: csrf['token']})
        assert result.status == 204, result.status
        return context

    def cookies(context):
        return {cookie['name']: cookie for cookie in context.storage_state()['cookies']}

    original = login()
    jar = cookies(original)
    assert 'JSESSIONID' not in jar
    access = jar['paleo_access']['value']
    header, claims = map(decode, access.split('.')[:2])
    assert header['alg'] == 'HS256' and claims['token_use'] == 'access'
    assert claims['aud'] in ('paleo-web', ['paleo-web']) and claims['iss'] == 'paleoregistry'
    assert claims['exp'] - claims['iat'] == 900
    for name in ('paleo_access', 'paleo_refresh'):
        assert jar[name]['httpOnly'] and jar[name]['sameSite'] == 'Strict' and jar[name]['path'] == '/api'
    assert original.get('/api/me').status == 200
    captured = original.storage_state()
    tampered = json.loads(json.dumps(captured))
    parts = access.split('.')
    claims['sub'] = '999999'
    parts[1] = base64.urlsafe_b64encode(json.dumps(claims).encode()).decode().rstrip('=')
    for cookie in tampered['cookies']:
        if cookie['name'] == 'paleo_access': cookie['value'] = '.'.join(parts)
    assert client(tampered).get('/api/me').status == 401
    print('PASS: signed JWT claims, HttpOnly/Strict cookies, no JSESSIONID and rejected payload tampering')

    assert post(original, '/refresh').status == 204
    renewed = cookies(original)
    assert renewed['paleo_access']['value'] != access
    assert renewed['paleo_refresh']['value'] != jar['paleo_refresh']['value']
    assert original.get('/api/me').status == 200
    replay = client(captured)
    assert post(replay, '/refresh').status == 401
    assert original.get('/api/me').status == 401
    assert post(original, '/refresh').status == 401
    print('PASS: rotation replaces both tokens; replay commits revocation of the entire token family')

    active = login()
    captured = active.storage_state()
    assert post(active, '/logout').status == 204
    replay = client(captured)
    assert replay.get('/api/me').status == 401
    assert post(replay, '/refresh').status == 401
    print('PASS: logout rejects captured JWT and refresh token, not just the current browser cookies')

    active = login()
    missing_access = active.storage_state()
    missing_access['cookies'] = [c for c in missing_access['cookies'] if c['name'] != 'paleo_access']
    recovering = client(missing_access)
    assert recovering.get('/api/me').status == 401
    assert post(recovering, '/refresh').status == 204
    assert recovering.get('/api/me').status == 200
    assert 'JSESSIONID' not in cookies(recovering)
    post(recovering, '/logout')
    print('PASS: refresh restores access without an HTTP session')
