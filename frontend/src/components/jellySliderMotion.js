const clamp = (value, min, max) => Math.max(min, Math.min(value, max))

// Jelly Slider on DesignBookmark: tokens.css, plus fallbacks and secondary springs in slider.js.
const springs = {
  follow: [900, 50],
  bubble: [420, 22],
  release: [300, 14],
  glide: [420, 34],
  trail: [260, 18],
  press: [520, 16],
}

const inset = 12
const centerY = 22
const restingDropScale = 0.5

function spring(position, [stiffness, damping]) {
  return {position, target: position, velocity: 0, stiffness, damping}
}

function moveTo(s, target, tuning) {
  s.target = target
  if (tuning) [s.stiffness, s.damping] = tuning
}

function settle(s) {
  s.position = s.target
  s.velocity = 0
}

function advance(s, dt) {
  s.velocity += ((s.target - s.position) * s.stiffness - s.velocity * s.damping) * dt
  s.position += s.velocity * dt
}

function rubberBand(position, min, max) {
  const edge = clamp(position, min, max)
  const excess = position - edge
  return edge + Math.sign(excess) * 18 * (1 - 1 / (1 + Math.abs(excess) * 0.55 / 18))
}

export function createJellyMotion(elements, fraction) {
  const {rail, thumb, drop, bubble, fill} = elements
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  let width = rail.clientWidth
  let frame = null
  let previousTime
  let dragging = false
  let hovered = false
  let keyboardFocused = false
  let paused = false
  const toX = ratio => inset + ratio * Math.max(1, width - 2 * inset)
  const thumbX = spring(toX(fraction), springs.follow)
  const dropX = spring(thumbX.position, springs.trail)
  const dropY = spring(centerY, springs.bubble)
  const dropScale = spring(restingDropScale, springs.bubble)
  const thumbScale = spring(1, springs.press)
  const states = [thumbX, dropX, dropY, dropScale, thumbScale]

  function draw() {
    const stretch = 1 + Math.min(Math.abs(thumbX.velocity) / 2400, 0.4)
    const tilt = clamp((dropX.position - thumbX.position) * 0.9, -28, 28)
    const dropTransform = `translate(${dropX.position}px, ${dropY.position}px) translate(-50%, -50%) rotate(${tilt}deg) scale(${dropScale.position})`
    thumb.style.transform = `translate(${thumbX.position}px, ${centerY}px) translate(-50%, -50%) scale(${stretch * thumbScale.position}, ${thumbScale.position / stretch})`
    drop.style.transform = dropTransform
    bubble.style.transform = dropTransform
    bubble.style.opacity = clamp((dropScale.position - 0.7) / 0.25, 0, 1)
    fill.style.transform = `scaleX(${clamp(thumbX.position / Math.max(1, width), 0, 1)
      * clamp((thumbX.position - inset) / inset, 0, 1)})`
  }

  function tick(now) {
    const dt = Math.min((now - previousTime) / 1000, 1 / 30) / 4
    previousTime = now
    for (let substep = 0; substep < 4; substep++) {
      dropX.target = thumbX.position
      states.forEach(s => advance(s, dt))
    }
    if (states.every(s => Math.abs(s.position - s.target) < 0.015 && Math.abs(s.velocity) < 0.06)) {
      states.forEach(settle)
      frame = null
    } else {
      frame = requestAnimationFrame(tick)
    }
    draw()
  }

  function render() {
    if (preference.matches || paused) {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      thumbX.target = toX(fraction)
      dropX.target = thumbX.target
      thumbScale.target = 1
      states.forEach(settle)
      draw()
    } else if (frame === null) {
      previousTime = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  function syncGesture() {
    const showBubble = dragging || keyboardFocused
    dropY.target = showBubble ? centerY - 38 : centerY
    dropScale.target = showBubble ? 1 : restingDropScale
    thumbScale.target = dragging ? 1.16 : hovered ? 1.08 : 1
    render()
  }

  function pointerPosition(clientX) {
    const box = rail.getBoundingClientRect()
    const localX = (clientX - box.left) * width / (box.width || width || 1)
    const ratio = clamp((localX - inset) / Math.max(1, width - 2 * inset), 0, 1)
    return {ratio, localX}
  }

  const observer = new ResizeObserver(() => {
    width = rail.clientWidth
    thumbX.target = dropX.target = toX(fraction)
    settle(thumbX)
    settle(dropX)
    draw()
  })
  observer.observe(rail)
  preference.addEventListener('change', syncGesture)
  draw()

  return {
    pointerPosition,
    setPaused(value) {
      paused = value
      syncGesture()
    },
    point(localX, ratio) {
      fraction = ratio
      moveTo(thumbX, rubberBand(localX, inset, toX(1)), springs.follow)
      render()
    },
    setValue(ratio) {
      fraction = ratio
      moveTo(thumbX, toX(ratio), springs.glide)
      render()
    },
    drag(active, ratio = fraction) {
      dragging = active
      if (!active) {
        fraction = ratio
        moveTo(thumbX, toX(ratio), springs.release)
      }
      syncGesture()
    },
    hover(active) {
      hovered = active
      syncGesture()
    },
    focus(active) {
      keyboardFocused = active
      syncGesture()
    },
    dispose() {
      observer.disconnect()
      preference.removeEventListener('change', syncGesture)
      if (frame !== null) cancelAnimationFrame(frame)
    },
  }
}
