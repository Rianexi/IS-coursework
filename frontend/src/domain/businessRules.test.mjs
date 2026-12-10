import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldRules, isDiscoveryDate, isHttps, objectRules, validateFields, navigation} from './businessRules.js'

test('date and link boundaries', () => {
  assert.equal(isDiscoveryDate('2024-02-29'), true)
  for (const date of ['2025-02-29','2024-02-31','2999-01-01','0000-01-01']) assert.equal(isDiscoveryDate(date), false)
  assert.equal(isHttps('https://example.org/a'), true)
  for (const url of ['javascript:alert(1)','http://example.org','https://user:pass@example.org']) assert.equal(isHttps(url), false)
})
test('input policy and upload validation', () => {
  assert.equal(fieldRules('password','password',false,{autoComplete:'new-password'}).minLength,12)
  assert.equal(fieldRules('password','password',false,{autoComplete:'current-password'}).minLength,undefined)
  assert.equal(fieldRules('latitude','number').min,-90)
  assert.equal(fieldRules('longitude','number').max,180)
  assert.match(validateFields({file:{size:6*1024*1024,type:'image/png'}},{elements:[]}),/5 МБ/)
  assert.match(validateFields({field:'coordinates',value:'91,20'},{elements:[]}),/широту/)
  assert.equal(validateFields({field:'coordinates',value:'55.75,37.61'},{elements:[]}), '')
})
test('role and workflow decisions remain consistent', () => {
  const account={role:'RESTORER',memberships:[{id:7,organization_id:2,organization:'Lab'}]}
  const data={object:{current_user_organization_id:7,current_organization_id:2},restorations:[{restorer_user_organization_id:7}]}
  const rules=objectRules(account,{memberships:[]},data)
  assert.equal(rules.canWork({restorer_user_organization_id:8}),false)
  assert.equal(rules.canWork({restorer_user_organization_id:7}),true)
  assert.equal(rules.canStart({status:'WAITING',restorer_user_organization_id:7}),true)
  assert.equal(rules.canReview({status:'CREATED'}),false)
  assert.equal(rules.canReturn({status:'COMPLETED',return_movement_id:null}),true)
  assert.equal(navigation(account).includes('directory'),false)
})
