"""Destructive fixtures: run only against an isolated demo test database.

python tests/api/check-security.py http://localhost:58081
Creates and disables its own temporary user; never changes the demo accounts.
"""
import sys
import uuid
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:58081'

with sync_playwright() as p:
    def client():
        return p.request.new_context(base_url=BASE)

    def post(context, path, body):
        csrf = context.get('/api/csrf').json()
        return context.post('/api'+path, data=body, headers={csrf['header']:csrf['token']})

    def login(context, username, password='PaleoDemo2026'):
        csrf = context.get('/api/csrf').json()
        return context.post('/api/login', form={'username':username,'password':password},
                            headers={csrf['header']:csrf['token']})

    anon=client()
    assert anon.get('/api/objects').status==401
    admin=client()
    assert login(admin,'admin').status==204
    assert admin.post('/api/logout').status==403
    assert admin.get('/api/me').status==200
    assert admin.get('/api/objects?'+urlencode({'q':"' OR 1=1 --"})).json()==[]
    assert admin.get('/api/me').headers.get('content-security-policy')
    print('PASS: authentication, CSRF, parameterized search and security headers')

    directory=admin.get('/api/directory').json()
    login_name='security-'+uuid.uuid4().hex[:12]
    fields={'login':login_name,'name':'Security check','role':'MUSEUM_EMPLOYEE',
            'password':'InitialPassword2026!','organization':directory['organizations'][0]['id'],'position':'Test'}
    created=post(admin,'/directory/account',fields)
    assert created.status==200, created.text()
    user_id=created.json()['id']
    first,second=client(),client()
    assert login(first,login_name,fields['password']).status==204
    assert login(second,login_name,fields['password']).status==204
    assert first.get('/api/audit').status==403
    assert post(first,'/directory/organization',{}).status==403
    fields.update(id=user_id,password='ChangedPassword2026!')
    assert post(admin,'/directory/account',fields).status==200
    assert first.get('/api/me').status==401
    assert second.get('/api/me').status==401
    assert post(first,'/refresh',{}).status==401
    assert post(second,'/refresh',{}).status==401
    new=client()
    assert login(new,login_name,'InitialPassword2026!').status==401
    assert login(new,login_name,fields['password']).status==204
    print('PASS: password change revokes both token families and accepts only the new password')
    fields.update(password='',role='PALEONTOLOGIST')
    assert post(admin,'/directory/account',fields).status==200
    assert new.get('/api/me').status==401
    assert post(new,'/refresh',{}).status==401
    assert login(new,login_name,'ChangedPassword2026!').status==204
    fields.update(active=False)
    assert post(admin,'/directory/account',fields).status==200
    assert new.get('/api/me').status==401
    assert post(new,'/refresh',{}).status==401
    assert login(new,login_name,'ChangedPassword2026!').status==401
    print('PASS: role change and account blocking revoke existing tokens')

    probe=client()
    csrf=probe.get('/api/csrf').json()
    target='probe-'+uuid.uuid4().hex
    for attempt in range(9):
        response=probe.post('/api/login',form={'username':target,'password':'wrong'},
            headers={csrf['header']:csrf['token'],'X-Forwarded-For':f'203.0.113.{attempt}'})
        assert response.status==(401 if attempt<8 else 429), (attempt,response.status)
    assert int(response.headers['retry-after'])>0
    print('PASS: ninth login attempt is throttled; spoofed client headers do not bypass the limit')
    assert post(admin,'/logout',{}).status==204
    assert admin.get('/api/me').status==401
    print('PASS: logout invalidates authentication')
