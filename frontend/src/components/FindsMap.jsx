import React, {useEffect, useRef, useState} from 'react'
import {ArrowUpRight, Focus, LoaderCircle, MapPin, RotateCcw} from 'lucide-react'
import {loadYandexMaps, escapeMapText} from '../api/yandex.js'
import {ErrorMessage} from './ErrorMessage.jsx'
import {JellySlider} from './JellySlider.jsx'
import {attachMapMouseDrag} from './mapMouseDrag.js'
import './finds-map.css'

const linkZoomRange = [0, 19]
const markerColor = '#f78e67'

export function FindsMap({items, mapsKey, open, withZoom = false}) {
  const node = useRef(null)
  const mapHandle = useRef(null)
  const openRef = useRef(open)
  openRef.current = open
  const pointsRef = useRef([])
  const [status, setStatus] = useState('loading')
  const [zoom, setZoom] = useState(null)
  const [linkZoom, setLinkZoom] = useState(10)
  const [retry, setRetry] = useState(0)
  const points = items.filter(point => point.latitude != null && point.longitude != null)
  pointsRef.current = points
  const signature = JSON.stringify(points.map(point => [point.id, point.name, point.inventory_number, point.latitude, point.longitude]))

  useEffect(() => {
    if (!mapsKey || !node.current || !pointsRef.current.length) return
    let disposed = false
    let map
    let detachMouseDrag
    setStatus('loading')
    setZoom(null)

    function syncZoom() {
      if (disposed) return
      const [min, max] = map.zoomRange.getCurrent() ?? linkZoomRange
      const value = Math.max(min, Math.min(max, Math.round(map.getZoom())))
      setZoom(previous => previous?.min === min && previous.max === max && previous.value === value
        ? previous : {min, max, value})
    }

    loadYandexMaps(mapsKey).then(async ymaps => {
      if (disposed) return
      const currentPoints = pointsRef.current
      map = new ymaps.Map(node.current, {
        center: [Number(currentPoints[0].latitude), Number(currentPoints[0].longitude)],
        zoom: currentPoints.length === 1 ? 9 : 4,
        controls: ['zoomControl', 'fullscreenControl'],
        behaviors: ['drag', 'scrollZoom', 'dblClickZoom', 'multiTouch'],
      })
      mapHandle.current = map
      for (const point of currentPoints) {
        const marker = new ymaps.Placemark(
          [Number(point.latitude), Number(point.longitude)],
          {hintContent: escapeMapText(point.inventory_number + ' · ' + point.name)},
          {preset: 'islands#circleDotIcon', iconColor: markerColor},
        )
        marker.events.add('click', () => openRef.current(point.id))
        map.geoObjects.add(marker)
      }
      if (currentPoints.length > 1) {
        await map.setBounds(map.geoObjects.getBounds(), {checkZoomRange: true, zoomMargin: 45, duration: 0})
        if (disposed) return
        if (map.getZoom() > 15) await map.setZoom(15, {duration: 0})
      }
      if (disposed) return
      detachMouseDrag = attachMapMouseDrag(map, node.current)
      map.events.add('boundschange', syncZoom)
      map.zoomRange.events.add('change', syncZoom)
      syncZoom()
      setStatus('ready')
    }).catch(() => {
      if (disposed) return
      mapHandle.current = null
      detachMouseDrag?.()
      map?.destroy()
      map = null
      setStatus('error')
    })

    return () => {
      disposed = true
      mapHandle.current = null
      detachMouseDrag?.()
      map?.destroy()
    }
  }, [mapsKey, signature, retry])

  function changeZoom(value) {
    const map = mapHandle.current
    if (!map) return
    setZoom(previous => previous ? {...previous, value} : previous)
    Promise.resolve(map.setZoom(value, {duration: 0})).catch(() => {
      if (mapHandle.current === map) {
        setZoom(previous => previous?.value === value ? {...previous, value: Math.round(map.getZoom())} : previous)
      }
    })
  }

  async function fitPoints() {
    const map = mapHandle.current
    if (!map) return
    try {
      if (points.length === 1) {
        await map.setCenter([Number(points[0].latitude), Number(points[0].longitude)], 9, {duration: 0})
      } else {
        await map.setBounds(map.geoObjects.getBounds(), {checkZoomRange: true, zoomMargin: 45, duration: 0})
      }
    } catch { /* An interrupted camera request leaves the current map position available. */ }
  }

  if (!points.length) return <p className="empty">У этих находок пока нет координат.</p>
  const ready = Boolean(mapsKey) && status === 'ready'
  const fallback = !mapsKey || status === 'error'

  return <section className="finds-map" aria-label="Карта находок">
    <div className="map-frame">
      {mapsKey && <div className="map" ref={node} aria-label="Яндекс Карты" aria-busy={status === 'loading'}/>}
      {mapsKey && status === 'loading' && <div className="map-message" role="status">
        <LoaderCircle className="spinner" size={23} aria-hidden="true"/><span>Загружаем карту находок…</span>
      </div>}
      {fallback && <div className="map-message" role="status">
        <MapPin size={24} aria-hidden="true"/>
        <ErrorMessage className="map-error">{mapsKey ? 'Карта временно недоступна. Координаты и ссылки на находки доступны ниже.' :
          'Для встроенной карты требуется ключ Яндекс Карт.'}</ErrorMessage>
        {mapsKey && <button className="secondary" onClick={() => setRetry(value => value + 1)}>
          <RotateCcw size={16} aria-hidden="true"/>Повторить загрузку
        </button>}
      </div>}
    </div>
    <div className="map-toolbar">
      <div className="map-summary">
        <span className="map-legend" aria-hidden="true"/>
        <span>Места обнаружения</span><span className="results-count">{points.length}</span>
      </div>
      {ready && <button className="secondary" onClick={fitPoints}>
        <Focus size={17} aria-hidden="true"/>{points.length === 1 ? 'Показать находку' : 'Показать все'}
      </button>}
    </div>
    <div className="map-zoom">
      {ready && zoom && zoom.min < zoom.max
        ? <JellySlider label="Масштаб карты" {...zoom} onChange={changeZoom}/>
        : fallback && withZoom && <JellySlider label="Масштаб при открытии карты"
            min={linkZoomRange[0]} max={linkZoomRange[1]} value={linkZoom} onChange={setLinkZoom}/>}
    </div>
    <ul className="map-find-list">{points.map(point => <li key={point.id}>
      <button className="map-find" onClick={() => open(point.id)}>
        <MapPin size={18} aria-hidden="true"/>
        <span><span className="inventory">{point.inventory_number}</span><strong>{point.name}</strong></span>
      </button>
      <a className="map-coordinate" aria-label={'Открыть место обнаружения «' + point.name + '» в Яндекс Картах'}
        href={'https://yandex.ru/maps/?pt=' + point.longitude + ',' + point.latitude + '&z=' + (ready ? zoom?.value ?? 10 : linkZoom) + '&l=map'}
        target="_blank" rel="noreferrer">
        {Number(point.latitude).toFixed(5)}, {Number(point.longitude).toFixed(5)}
        <ArrowUpRight size={16} aria-hidden="true"/>
      </a>
    </li>)}</ul>
  </section>
}
