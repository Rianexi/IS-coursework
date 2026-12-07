import React, {useEffect, useRef, useState} from 'react'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'
import './scramble-text.css'

const alphabet = Array.from('АБВГДЖЗИКЛМНОПРСТУХЦЧШЭЮЯ0123456789/<>+')
const clamp = value => Math.max(0, Math.min(1, value))

// Every glyph reserves its final width so decoding never moves the form below it.
function letters(phrase, shown, progress = 1) {
  let offset = 0
  return phrase.split(/(\s+)/).map((word, index) => {
    if (/^\s+$/.test(word)) { offset += Array.from(word).length; return word }
    const start = offset
    offset += Array.from(word).length
    return <span className="scramble-word" key={index}>{Array.from(word).map((letter, i) =>
      <span className="scramble-glyph" key={i} data-settled={start + i < progress * Array.from(phrase).length}>
        <span className="scramble-cell">{letter}</span><span className="scramble-ink">{shown[start + i] || letter}</span>
      </span>)}</span>
  })
}

export function ScrambleText({text, phrases, className = '', delay = 0, duration = 850, hold = 3200}) {
  const words = phrases || [text]
  const key = JSON.stringify(words)
  const source = useRef(words)
  source.current = words
  const node = useRef(null)
  const {paused, reduced} = useAnimationPreference()
  const [frame, setFrame] = useState({index: 0, shown: [], progress: 0, phase: 'waiting'})

  useEffect(() => {
    if (reduced) return
    let request
    let last = null
    let elapsed = 0
    let lastPaint = -Infinity
    let index = 0
    let phase = 'waiting'
    let visible = true
    let editing = false
    let frozen = paused
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = null })
    observer.observe(node.current)
    function focus() {
      editing = Boolean(document.activeElement?.closest('input, textarea, select, [contenteditable=true]'))
      last = null
    }
    function visibility() { last = null }
    function preference() { frozen = document.documentElement.dataset.motion === 'paused'; last = null }
    const motionObserver = new MutationObserver(preference)
    motionObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['data-motion']})
    document.addEventListener('focusin', focus)
    document.addEventListener('focusout', focus)
    document.addEventListener('visibilitychange', visibility)
    focus()

    function tick(now) {
      request = requestAnimationFrame(tick)
      const step = last == null ? 0 : Math.min(now - last, 70)
      last = now
      if (frozen || document.hidden || !visible || (editing && phase !== 'waiting' && phase !== 'decode')) return
      elapsed += step
      if (phase === 'waiting' && elapsed >= delay) { phase = 'decode'; elapsed = 0 }
      if (phase === 'decode' && elapsed >= duration) {
        phase = 'hold'; elapsed = 0
        setFrame({index, shown: Array.from(source.current[index]), progress: 1, phase})
        if (source.current.length === 1) { cancelAnimationFrame(request); return }
      }
      if (phase === 'hold' && elapsed >= hold) { phase = 'exit'; elapsed = 0 }
      if (phase === 'exit' && elapsed >= 240) {
        index = (index + 1) % source.current.length
        phase = 'decode'; elapsed = 0
      }
      if (phase === 'waiting' || phase === 'hold' || now - lastPaint < 42) return
      lastPaint = now
      const phrase = Array.from(source.current[index])
      const progress = phase === 'exit' ? 1 - clamp(elapsed / 240) : clamp(elapsed / duration)
      const shown = phrase.map((letter, i) => /\s/.test(letter) || i < Math.floor(progress * phrase.length)
        ? letter : alphabet[Math.floor(Math.random() * alphabet.length)])
      setFrame({index, shown, progress, phase})
    }
    request = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(request); observer.disconnect(); motionObserver.disconnect()
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', focus)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [key, delay, duration, hold, reduced])

  const staticText = reduced || paused
  const phrase = staticText ? words[0] : words[frame.index] || words[0]
  return <span ref={node} className={'scramble-text ' + className} data-phase={staticText ? 'hold' : frame.phase}>
    <span className="sr-only">{words[0]}</span>
    <span className="scramble-layers" aria-hidden="true">
      {words.map(word => <span key={word} className="scramble-reserve">{letters(word, Array.from(word))}</span>)}
      <span className="scramble-visible">{letters(phrase, staticText ? Array.from(phrase) : frame.shown, staticText ? 1 : frame.progress)}</span>
    </span>
  </span>
}
