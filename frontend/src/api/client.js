export async function api(path, body, form = false) {
  const options = {headers: {'Accept': 'application/json'}}
  if (body !== undefined) {
    const csrf = await api('/csrf')
    options.method = 'POST'
    options.headers[csrf.header] = csrf.token
    if (!(body instanceof FormData)) options.headers['Content-Type'] = form ? 'application/x-www-form-urlencoded' : 'application/json'
    options.body = body instanceof FormData ? body : form ? new URLSearchParams(body) : JSON.stringify(body)
  }
  const response = await fetch('/api' + path, options)
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    const error = new Error(payload.message || ({401:'Войдите в систему или проверьте логин и пароль',
      403:'У вас нет доступа к этому действию',404:'Запись не найдена'})[response.status] || 'Не удалось выполнить запрос')
    error.status = response.status
    throw error
  }
  return response.status === 204 ? null : response.json()
}
