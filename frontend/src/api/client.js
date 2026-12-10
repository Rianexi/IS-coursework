let refreshTask

async function renewAccess() {
  if (!refreshTask) {
    const renew = async () => {
      const csrf = await api('/csrf')
      const response = await fetch('/api/refresh', {
        method: 'POST', headers: {[csrf.header]: csrf.token},
      })
      return response.ok
    }
    // Serialize refresh across tabs sharing the same HttpOnly cookies.
    refreshTask = (globalThis.navigator?.locks
      ? navigator.locks.request('paleo-refresh', renew) : renew()).finally(() => { refreshTask = undefined })
  }
  return refreshTask
}

async function request(path, body, form = false, retried = false) {
  const options = {headers: {'Accept': 'application/json'}}
  if (body !== undefined) {
    const csrf = await api('/csrf')
    options.method = 'POST'
    options.headers[csrf.header] = csrf.token
    if (!(body instanceof FormData)) options.headers['Content-Type'] = form ? 'application/x-www-form-urlencoded' : 'application/json'
    options.body = body instanceof FormData ? body : form ? new URLSearchParams(body) : JSON.stringify(body)
  }
  const response = await fetch('/api' + path, options)
  if (response.status === 401 && !retried && !['/login', '/csrf', '/refresh'].includes(path) && await renewAccess()) {
    return request(path, body, form, true)
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    const error = new Error(payload.message || ({401:'Войдите в систему или проверьте логин и пароль',
      403:'У вас нет доступа к этому действию',404:'Запись не найдена'})[response.status] || 'Не удалось выполнить запрос')
    error.status = response.status
    if (response.status === 401 && !['/login', '/csrf', '/refresh'].includes(path)) {
      globalThis.window?.dispatchEvent(new Event('paleo-auth-expired'))
    }
    throw error
  }
  return response
}

export async function api(path, body, form = false) {
  const response = await request(path, body, form)
  return response.status === 204 ? null : response.json()
}

export async function downloadAttachment(path, filename) {
  const response = await request(path)
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
