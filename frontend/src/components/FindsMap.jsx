import React, {useEffect, useRef, useState} from 'react'

let scriptPromise
function yandex(key) {
  if (window.ymaps) return new Promise(resolve => window.ymaps.ready(() => resolve(window.ymaps)))
  if (!scriptPromise) scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = setTimeout(() => reject(new Error('timeout')), 10000)
    script.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU&apikey=' + encodeURIComponent(key)
    script.onerror = () => { clearTimeout(timeout); reject(new Error('script')) }
    script.onload = () => window.ymaps.ready(() => { clearTimeout(timeout); resolve(window.ymaps) })
    document.head.append(script)
  }).catch(error => { scriptPromise = undefined; throw error })
  return scriptPromise
}

export function FindsMap({items, mapsKey, open}) {
  const node = useRef(null)
  const openRef = useRef(open)
  openRef.current = open
  const [error, setError] = useState(false)
  const points = items.filter(o => o.latitude != null && o.longitude != null)
  const signature = JSON.stringify(points.map(o => [o.id, o.latitude, o.longitude]))
  useEffect(() => {
    if (!mapsKey || !node.current || !points.length) return
    let disposed = false
    let map
    setError(false)
    yandex(mapsKey).then(ymaps => {
      if (disposed) return
      map = new ymaps.Map(node.current, {center: [Number(points[0].latitude), Number(points[0].longitude)],
        zoom: points.length === 1 ? 9 : 4, controls: ['zoomControl', 'fullscreenControl']})
      for (const point of points) {
        const marker = new ymaps.Placemark([Number(point.latitude), Number(point.longitude)], {},
          {preset: 'islands#darkGreenDotIcon'})
        marker.events.add('click', () => openRef.current(point.id))
        map.geoObjects.add(marker)
      }
      if (points.length > 1) map.setBounds(map.geoObjects.getBounds(), {checkZoomRange: true, zoomMargin: 30})
    }).catch(() => { if (!disposed) setError(true) })
    return () => { disposed = true; map?.destroy() }
  }, [mapsKey, signature])
  if (!points.length) return <p className="empty">У этих находок пока нет координат.</p>
  return <section aria-label="Карта находок">
    {mapsKey && <div className="map" ref={node} hidden={error}/>}
    {(!mapsKey || error) && <p className="notice">{mapsKey ? 'Яндекс Карты сейчас недоступны. Координаты приведены ниже.' : 'Для встроенной карты требуется ключ Яндекс Карт.'}</p>}
    <ul className="coordinates">{points.map(p => <li key={p.id}>
      <button className="link" onClick={() => open(p.id)}>{p.name}</button>
      <a href={'https://yandex.ru/maps/?pt='+p.longitude+','+p.latitude+'&z=10&l=map'} target="_blank" rel="noreferrer">
        {Number(p.latitude).toFixed(5)}, {Number(p.longitude).toFixed(5)} ↗</a>
    </li>)}</ul>
  </section>
}
