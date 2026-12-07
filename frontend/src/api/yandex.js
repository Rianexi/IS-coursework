let loading

export function loadYandexMaps(key) {
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    let script
    const timeout = setTimeout(fail, 20000)

    function fail() {
      clearTimeout(timeout)
      script?.remove()
      reject(new Error('Не удалось загрузить Яндекс Карты'))
    }

    function ready() {
      if (!window.ymaps?.ready) { fail(); return }
      window.ymaps.ready(() => {
        clearTimeout(timeout)
        resolve(window.ymaps)
      }, fail)
    }

    if (window.ymaps?.ready) { ready(); return }
    script = document.createElement('script')
    script.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU&apikey=' + encodeURIComponent(key)
    script.async = true
    script.onload = ready
    script.onerror = fail
    document.head.append(script)
  }).catch(error => {
    loading = undefined
    throw error
  })
  return loading
}

export function escapeMapText(value) {
  const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character])
}
