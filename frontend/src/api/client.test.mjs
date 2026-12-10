import test from 'node:test'
import assert from 'node:assert/strict'
import {api} from './client.js'

const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

test('concurrent 401 responses share one refresh and retry with fresh CSRF', async () => {
  const original = globalThis.fetch
  let refreshed = false, rotations = 0, actions = 0
  globalThis.fetch = async (url, options) => {
    if (url === '/api/csrf') return json({header: 'X-XSRF-TOKEN', token: 'csrf'})
    if (url === '/api/refresh') {
      rotations++
      assert.equal(options.headers['X-XSRF-TOKEN'], 'csrf')
      await Promise.resolve()
      refreshed = true
      return new Response(null, {status: 204})
    }
    if (!refreshed) return json({}, 401)
    actions++
    return json({ok: true})
  }
  try {
    const results = await Promise.all([api('/one', {value: 1}), api('/two', {value: 2})])
    assert.deepEqual(results, [{ok: true}, {ok: true}])
    assert.equal(rotations, 1)
    assert.equal(actions, 2)
  } finally { globalThis.fetch = original }
})

test('failed refresh is bounded and login failures do not refresh', async () => {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async url => {
    calls.push(url)
    return url === '/api/csrf' ? json({header: 'X-XSRF-TOKEN', token: 'csrf'}) : json({}, 401)
  }
  try {
    await assert.rejects(api('/me'), error => error.status === 401)
    assert.deepEqual(calls, ['/api/me', '/api/csrf', '/api/refresh'])
    calls.length = 0
    await assert.rejects(api('/login', {username: 'wrong'}, true), error => error.status === 401)
    assert.deepEqual(calls, ['/api/csrf', '/api/login'])
  } finally { globalThis.fetch = original }
})
