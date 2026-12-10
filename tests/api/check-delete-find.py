"""Creates fixtures; run only on an isolated demo installation."""
import sys
import json
import uuid
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:58081'

with sync_playwright() as p:
    def login(name):
        client = p.request.new_context(base_url=BASE)
        csrf = client.get('/api/csrf').json()
        assert client.post('/api/login', form={'username':name,'password':'PaleoDemo2026'}, headers={csrf['header']:csrf['token']}).status == 204
        return client

    def post(client, path, body):
        csrf=client.get('/api/csrf').json()
        return client.post('/api'+path,data=body,headers={csrf['header']:csrf['token']})

    admin,finder,museum,restorer = [login(n) for n in ['admin','paleontologist','museum_employee','restorer']]
    directory=admin.get('/api/directory').json()
    def membership(login):
        user=next(a['id'] for a in directory['accounts'] if a['login']==login)
        return next(m['id'] for m in directory['memberships'] if m['user_id']==user)
    form={'name':'Deletion check '+uuid.uuid4().hex[:8],'taxon':'Ammonoidea','description':'Scientific history',
          'condition':'Needs restoration','discoverer':membership('paleontologist'),'holder':membership('museum_employee'),
          'date':'2026-01-11','latitude':'55.75','longitude':'37.62','location':'Test'}
    submission=post(finder,'/submissions',form).json()['id']
    form['submission']=submission
    result=post(admin,'/objects',form); assert result.status==200,result.text()
    id=result.json()['id']; path='/objects/'+str(id)
    item=admin.get('/api'+path).json()['object']; confirm={'inventoryNumber':item['inventory_number']}
    assert post(museum,path+'/delete',confirm).status==403
    assert admin.post('/api'+path+'/delete',data=confirm).status==403
    assert post(admin,path+'/delete',{'inventoryNumber':'wrong'}).status==400
    assert admin.get('/api'+path).status==200
    assert post(museum,path+'/change',{'field':'description','value':'Proposal','reason':'Review'}).status==204
    assert post(admin,path+'/delete',confirm).status==400
    change=admin.get('/api'+path).json()['changes'][0]['id']
    assert post(admin,path+'/reject-change',{'id':change,'comment':'Test rejection'}).status==204
    assert post(museum,path+'/request-restoration',{'reason':'Conservation'}).status==204
    assert post(admin,path+'/delete',confirm).status==400
    request=admin.get('/api'+path).json()['restorationRequests'][0]['id']
    assert post(admin,path+'/approve-restoration',{'id':request,'restorer':membership('restorer')}).status==204
    detail=admin.get('/api'+path).json(); movement=detail['movements'][0]['id']; work=detail['restorations'][0]['id']
    assert post(admin,path+'/delete',confirm).status==400
    assert post(museum,path+'/send',{'id':movement}).status==204
    assert post(restorer,path+'/receive',{'id':movement}).status==204
    assert post(admin,path+'/delete',confirm).status==400
    assert post(restorer,path+'/start-restoration',{'id':work,'verified':True,'condition':'Original'}).status==204
    assert post(restorer,path+'/finish-restoration',{'id':work,'work':'Conserved','result':'Stable'}).status==204
    assert post(admin,path+'/delete',confirm).status==400
    assert post(restorer,path+'/return-restoration',{'id':work}).status==204
    movement=admin.get('/api'+path).json()['movements'][0]['id']
    assert post(restorer,path+'/send',{'id':movement}).status==204
    assert post(museum,path+'/receive',{'id':movement}).status==204
    assert post(admin,path+'/delete',confirm).status==204
    for client in (admin,finder,museum,restorer):
        assert client.get('/api'+path).status==404
        assert not any(o['id']==id for o in client.get('/api/objects').json())
    assert post(admin,path+'/delete',confirm).status==404
    messages=finder.get('/api/submissions').json()
    assert next(s for s in messages if s['id']==submission)['deleted'] is True
    assert post(admin,'/objects',form).status==400
    log=admin.get('/api/audit').json()
    assert any(e['entity_type']=='PaleontologicalObject' and e['entity_id']==id and json.loads(e['after_data'] or '{}').get('deleted_at') is not None for e in log)
    print('PASS: role/CSRF/confirmation, pending requests, active transfer and restoration guards, deletion after return, hidden detail/list, retained submission and audit')
