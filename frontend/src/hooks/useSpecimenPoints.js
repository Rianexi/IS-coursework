import {useEffect} from 'react'

// Sample the project's own illustration into an interactive point reconstruction.
export function useSpecimenPoints(canvasRef, source, active, frozen) {
  useEffect(() => {
    const canvas = canvasRef.current
    if (!active || !canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    let disposed = false
    let request = null
    let previous
    let points = []
    let pointer = null
    let visible = true
    let pixelRatio = 1
    const image = new Image()
    const sampleWidth = 480
    const sampleHeight = 320

    function draw() {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.clearRect(0, 0, width, height)
      const size = Math.min(width / sampleWidth, height / sampleHeight)
      const offsetX = (width - sampleWidth * size) / 2
      const offsetY = (height - sampleHeight * size) / 2
      for (const point of points) {
        context.fillStyle = point.color
        context.beginPath()
        context.arc(offsetX + point.x * size, offsetY + point.y * size, point.radius * size, 0, Math.PI * 2)
        context.fill()
      }
    }

    function frame(now) {
      const dt = Math.min((now - previous) / 1000, 1 / 30)
      previous = now
      let unsettled = false
      for (const point of points) {
        let targetX = point.originX
        let targetY = point.originY
        if (pointer) {
          const dx = point.originX - pointer.x
          const dy = point.originY - pointer.y
          const distance = Math.hypot(dx, dy)
          if (distance < 55 && distance > 0) {
            const push = (1 - distance / 55) * 18
            targetX += dx / distance * push
            targetY += dy / distance * push
          }
        }
        point.vx += ((targetX - point.x) * 95 - point.vx * 18) * dt
        point.vy += ((targetY - point.y) * 95 - point.vy * 18) * dt
        point.x += point.vx * dt
        point.y += point.vy * dt
        unsettled ||= Math.abs(targetX - point.x) + Math.abs(targetY - point.y) + Math.abs(point.vx) + Math.abs(point.vy) > 0.1
      }
      draw()
      request = unsettled && visible && !document.hidden ? requestAnimationFrame(frame) : null
    }

    function wake() {
      if (frozen || !visible || document.hidden || request !== null || !points.length) return
      previous = performance.now()
      request = requestAnimationFrame(frame)
    }

    function resize() {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(canvas.clientWidth * pixelRatio)
      canvas.height = Math.round(canvas.clientHeight * pixelRatio)
      draw()
    }

    function move(event) {
      if (event.pointerType !== 'mouse' || frozen) return
      const bounds = canvas.getBoundingClientRect()
      const size = Math.min(bounds.width / sampleWidth, bounds.height / sampleHeight)
      pointer = {
        x: (event.clientX - bounds.left - (bounds.width - sampleWidth * size) / 2) / size,
        y: (event.clientY - bounds.top - (bounds.height - sampleHeight * size) / 2) / size,
      }
      wake()
    }

    function leave() { pointer = null; wake() }
    function visibility() {
      if (document.hidden && request !== null) {
        cancelAnimationFrame(request)
        request = null
      } else wake()
    }

    image.onload = () => {
      if (disposed) return
      const buffer = document.createElement('canvas')
      buffer.width = sampleWidth
      buffer.height = sampleHeight
      const sampling = buffer.getContext('2d', {willReadFrequently: true})
      sampling.drawImage(image, 0, 0, sampleWidth, sampleHeight)
      const pixels = sampling.getImageData(0, 0, sampleWidth, sampleHeight).data
      for (let y = 0; y < sampleHeight; y += 4) {
        for (let x = 0; x < sampleWidth; x += 4) {
          const index = (y * sampleWidth + x) * 4
          const brightness = pixels[index] * .3 + pixels[index + 1] * .59 + pixels[index + 2] * .11
          if (brightness < 46) continue
          const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
          const random = seed - Math.floor(seed)
          points.push({
            originX: x, originY: y, x: frozen ? x : x + (random - .5) * 95,
            y: frozen ? y : y + (random - .5) * 70, vx: 0, vy: 0,
            radius: .75 + brightness / 255,
            color: `rgba(255, ${Math.round(142 + brightness * .4)}, ${Math.round(110 + brightness * .5)}, ${.35 + brightness / 400})`,
          })
        }
      }
      resize()
      wake()
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible && request !== null) { cancelAnimationFrame(request); request = null }
      else wake()
    })
    intersectionObserver.observe(canvas)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)
    document.addEventListener('visibilitychange', visibility)
    image.src = source

    return () => {
      disposed = true
      image.onload = null
      if (request !== null) cancelAnimationFrame(request)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [canvasRef, source, active, frozen])
}
