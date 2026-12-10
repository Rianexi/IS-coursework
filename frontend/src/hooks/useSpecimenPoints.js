import {useEffect, useRef} from 'react'

const W = 480, H = 320
const random = seed => { const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }
const colors = ['#9d7160', '#dc9b7d', '#ffc3a0', '#ffe6d2', '#fff8ec']

export function useSpecimenPoints(canvasRef, source, active, frozen, cycle = 0) {
  const freeze = useRef(frozen), control = useRef(null)
  useEffect(() => { freeze.current = frozen; control.current?.() }, [frozen])
  useEffect(() => {
    const canvas = canvasRef.current
    if (!active || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let disposed = false, request = null, previous = null, time = 0, visible = true, ratio = 1
    let points = [], links = [], pointer = null, yaw = 0, pitch = 0
    const image = new Image()
    function draw(dt = 0) {
      const width = canvas.clientWidth, height = canvas.clientHeight
      const scale = Math.min(width / W, height / H) * .94
      const entrance = Math.min(1, time / 1.8)
      yaw += ((pointer ? (pointer.x - W/2) / W * .38 : Math.sin(time * .32) * .085) - yaw) * Math.min(1, dt * 5)
      pitch += ((pointer ? (pointer.y - H/2) / H * -.22 : Math.cos(time * .26) * .035) - pitch) * Math.min(1, dt * 5)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height)
      const scan = (time * 44) % (W + 140) - 70
      for (const p of points) {
        let tx = p.ox, ty = p.oy
        if (pointer) {
          const dx = tx - pointer.x, dy = ty - pointer.y, distance = Math.hypot(dx, dy)
          if (distance < 68 && distance > .01) {
            const force = (1 - distance / 68) ** 2
            tx += (dx / distance * 48 - dy / distance * 17) * force
            ty += (dy / distance * 48 + dx / distance * 17) * force
          }
        }
        p.vx += ((tx - p.x) * 110 - p.vx * 17) * dt
        p.vy += ((ty + Math.sin(time * .9 + p.seed * 5) * .6 - p.y) * 110 - p.vy * 17) * dt
        p.x += p.vx * dt; p.y += p.vy * dt
        const x = p.x - W/2, y = p.y - H/2, z = p.z + Math.sin(time * .65 + p.seed * 7) * 2
        const rx = x * Math.cos(yaw) + z * Math.sin(yaw), rz = z * Math.cos(yaw) - x * Math.sin(yaw)
        const perspective = 530 / (530 - rz)
        p.sx = width/2 + rx * scale * perspective
        p.sy = height/2 + (y * Math.cos(pitch) - rz * Math.sin(pitch)) * scale * perspective
        p.radius = (.45 + p.light * .85) * scale * perspective
        p.highlight = Math.max(0, 1 - Math.abs(p.ox - scan) / 22) * entrance
      }
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#d9936c'
      ctx.globalAlpha = .12 * entrance; ctx.lineWidth = .55 * scale; ctx.beginPath()
      for (const [a,b] of links) if (Math.hypot(a.sx - b.sx, a.sy - b.sy) < 11 * scale) {
        ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy)
      }
      ctx.stroke()
      for (let group = 0; group < colors.length; group++) {
        ctx.fillStyle = colors[group]; ctx.globalAlpha = .4 + entrance * .48; ctx.beginPath()
        for (const p of points) if (p.group === group) {
          ctx.moveTo(p.sx + p.radius, p.sy); ctx.arc(p.sx, p.sy, p.radius, 0, Math.PI * 2)
        }
        ctx.fill()
      }
      ctx.fillStyle = '#ffe3bd'; ctx.beginPath(); ctx.globalAlpha = .26
      for (const p of points) if (p.highlight > .3) {
        const r = p.radius * (1.3 + p.highlight)
        ctx.moveTo(p.sx + r, p.sy); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2)
      }
      ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
    }
    function frame(now) {
      request = null
      if (disposed || freeze.current || !visible || document.hidden) { previous = null; return }
      const dt = previous == null ? 0 : Math.min((now - previous) / 1000, 1 / 30)
      previous = now; time += dt; draw(dt); request = requestAnimationFrame(frame)
    }
    function wake() {
      if (request != null) cancelAnimationFrame(request)
      request = null; previous = null
      if (!disposed && !freeze.current && visible && !document.hidden && points.length) request = requestAnimationFrame(frame)
    }
    control.current = wake
    function resize() {
      ratio = Math.min(devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(canvas.clientWidth * ratio); canvas.height = Math.round(canvas.clientHeight * ratio); draw()
    }
    function move(event) {
      if (freeze.current || event.pointerType !== 'mouse') return
      const bounds = canvas.getBoundingClientRect(), scale = Math.min(bounds.width / W, bounds.height / H) * .94
      pointer = {x:(event.clientX - bounds.left - bounds.width/2) / scale + W/2,
        y:(event.clientY - bounds.top - bounds.height/2) / scale + H/2}
    }
    function leave() { pointer = null }
    image.onload = () => {
      if (disposed) return
      const buffer = document.createElement('canvas'); buffer.width = W; buffer.height = H
      const sampling = buffer.getContext('2d', {willReadFrequently:true})
      sampling.drawImage(image, 0, 0, W, H)
      const pixels = sampling.getImageData(0, 0, W, H).data, grid = new Map()
      for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) {
        const i = (y * W + x) * 4, light = (pixels[i] * .3 + pixels[i+1] * .59 + pixels[i+2] * .11) / 255
        if (light < .18) continue
        const seed = random(x + y * W), angle = seed * Math.PI * 2, radius = 70 + random(x * 7 + y) * 180
        const p = {ox:x, oy:y, x:freeze.current ? x : W/2 + Math.cos(angle) * radius,
          y:freeze.current ? y : H/2 + Math.sin(angle) * radius * .7,
          z:(light - .45) * 55 + seed * 12, vx:0, vy:0, seed, light, group:Math.min(4, Math.floor(light * 5))}
        points.push(p); grid.set(x + ',' + y, p)
        const neighbour = grid.get((x-3) + ',' + y)
        if (neighbour && random(x * 3 + y) > .84) links.push([p, neighbour])
      }
      if (freeze.current) time = 2
      resize(); wake(); canvas.dataset.pointsReady = 'true'
    }
    const sizeObserver = new ResizeObserver(resize); sizeObserver.observe(canvas)
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake() }); observer.observe(canvas)
    canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave)
    document.addEventListener('visibilitychange', wake); image.src = source
    return () => {
      disposed = true; control.current = null; delete canvas.dataset.pointsReady
      if (request != null) cancelAnimationFrame(request)
      image.onload = null; sizeObserver.disconnect(); observer.disconnect()
      canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [canvasRef, source, active, cycle])
}
