// Keep mouse dragging independent of the API's mouse/touch device detection.
// Touch gestures and map controls continue to use Yandex's native handlers.
export function attachMapMouseDrag(map, container) {
  const surface = map.panes.get('events').getElement()
  const view = container.ownerDocument.defaultView
  let gesture = null
  let suppressClick = false

  function finish() {
    if (!gesture) return
    const {pointerId, nativeDrag} = gesture
    gesture = null
    delete container.dataset.mouseDragging
    if (surface.hasPointerCapture(pointerId)) surface.releasePointerCapture(pointerId)
    if (nativeDrag) map.behaviors.enable('drag')
  }

  function down(event) {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return
    finish()
    suppressClick = false
    gesture = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      center: map.getGlobalPixelCenter(),
      zoom: map.getZoom(),
      nativeDrag: map.behaviors.isEnabled('drag'),
      moved: false,
    }
    // Disable only for this mouse gesture so two handlers cannot move the camera.
    map.behaviors.disable('drag')
  }

  function move(event) {
    if (!gesture || event.pointerId !== gesture.pointerId) return
    if (!(event.buttons & 1)) { finish(); return }
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (!gesture.moved && Math.hypot(dx, dy) < 4) return
    if (!gesture.moved) {
      gesture.moved = true
      suppressClick = true
      surface.setPointerCapture(event.pointerId)
      container.dataset.mouseDragging = 'true'
    }
    event.preventDefault()
    // A zoom change during a drag starts a fresh pixel coordinate frame.
    if (map.getZoom() !== gesture.zoom) { finish(); return }
    Promise.resolve(map.setGlobalPixelCenter(
      [gesture.center[0] - dx, gesture.center[1] - dy], gesture.zoom, {duration: 0},
    )).catch(() => { /* An interrupted camera update can be superseded by the next move. */ })
  }

  function up(event) {
    if (event.pointerId === gesture?.pointerId) finish()
  }

  function click(event) {
    if (suppressClick && event.detail !== 0) {
      suppressClick = false
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }

  function preventImageDrag(event) { event.preventDefault() }

  surface.addEventListener('pointerdown', down, true)
  view.addEventListener('pointermove', move, {capture: true, passive: false})
  view.addEventListener('pointerup', up, true)
  view.addEventListener('pointercancel', up, true)
  surface.addEventListener('lostpointercapture', up)
  surface.addEventListener('click', click, true)
  surface.addEventListener('dragstart', preventImageDrag)
  view.addEventListener('blur', finish)

  return () => {
    finish()
    surface.removeEventListener('pointerdown', down, true)
    view.removeEventListener('pointermove', move, true)
    view.removeEventListener('pointerup', up, true)
    view.removeEventListener('pointercancel', up, true)
    surface.removeEventListener('lostpointercapture', up)
    surface.removeEventListener('click', click, true)
    surface.removeEventListener('dragstart', preventImageDrag)
    view.removeEventListener('blur', finish)
  }
}
