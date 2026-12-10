import React, {useEffect, useRef, useState} from 'react'
import {LoaderCircle, Upload} from 'lucide-react'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'
import './hold-submit.css'

// DesignBookmark tokens.css / hold.js: release 260/14, morph 320/20,
// press 520/20, shake 700/9; 1200 ms hold and 1700 ms confirmation.
const spring = (x, k, c) => ({x, v: 0, t: x, k, c})
const step = (s, dt) => { s.v += (-s.k * (s.x - s.t) - s.c * s.v) * dt; s.x += s.v * dt }

export function HoldSubmitButton({label, successLabel, onConfirm, onDone}) {
  const button = useRef(null), engine = useRef(null)
  const callbacks = useRef({onConfirm, onDone})
  callbacks.current = {onConfirm, onDone}
  const {paused, reduced} = useAnimationPreference()
  const quiet = useRef(false)
  quiet.current = paused || reduced
  const [mode, setMode] = useState('idle')

  useEffect(() => {
    let active = true, frame, last = null, timer
    let phase = 'idle', elapsed = 0
    const fill = spring(0, 260, 14), width = spring(280, 320, 20)
    const press = spring(1, 520, 20), shake = spring(0, 700, 9)
    const change = value => { phase = value; setMode(value) }
    function stop() {
      if (phase !== 'holding') return
      change('idle'); elapsed = 0; press.t = 1; fill.t = 0
      shake.v += 260 * Math.min(1, fill.x * 2 + .3)
    }
    function reset() {
      width.k = 320 * .8; width.t = 280
      fill.x = fill.v = fill.t = 0
      change('idle')
    }
    async function confirm() {
      change('pending'); width.k = 320; width.t = 56; press.t = 1; press.v += 2.5
      let outcome
      try { outcome = await callbacks.current.onConfirm() }
      catch { outcome = null } // Form owns validation and server error messages.
      if (!active) return
      if (!outcome) { reset(); return }
      change('done')
      timer = setTimeout(() => {
        reset()
        callbacks.current.onDone?.(outcome)
      }, 1700)
    }
    engine.current = {
      start() {
        if (phase !== 'idle' || !button.current.form.reportValidity()) return false
        fill.x = fill.v = fill.t = 0; elapsed = 0
        press.t = .96; change('holding'); return true
      }, stop,
    }
    function tick(now) {
      if (!active || !button.current) return
      const dt = last == null ? 0 : Math.min((now - last) / 1000, 1 / 30)
      last = now
      for (let i = 0; i < 4; i++) {
        if (phase === 'holding') {
          elapsed += dt / 4
          fill.x = fill.t = Math.min(1, elapsed / 1.2); fill.v = 0
          if (elapsed >= 1.2) confirm()
        } else if (quiet.current) { fill.x = fill.t; fill.v = 0 }
        else step(fill, dt / 4)
        for (const value of [width, press, shake]) {
          if (quiet.current) { value.x = value.t; value.v = 0 }
          else step(value, dt / 4)
        }
      }
      const node = button.current
      if (!active || !node) return
      node.style.setProperty('--hold-width', width.x + 'px')
      node.style.setProperty('--hold-fill', Math.max(0, fill.x) * 100 + '%')
      node.style.transform = quiet.current ? 'none' : `translateX(${shake.x}px) scale(${press.x})`
      frame = requestAnimationFrame(tick)
    }
    const hide = () => { if (document.hidden) stop() }
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', hide)
    frame = requestAnimationFrame(tick)
    return () => {
      active = false; clearTimeout(timer); cancelAnimationFrame(frame); engine.current = null
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])

  const busy = mode === 'pending' || mode === 'done'
  return <div className="hold-submit-wrap">
    <button ref={button} type="button" className="hold-submit" data-mode={mode}
      aria-label={mode === 'done' ? successLabel : label} aria-disabled={busy} aria-busy={mode === 'pending'}
      aria-description="Удерживайте кнопку мышью, пальцем, клавишей Enter или пробелом 1,2 секунды."
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return
        event.preventDefault()
        event.currentTarget.focus({preventScroll: true})
        if (engine.current?.start()) event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        const box = event.currentTarget.getBoundingClientRect()
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) engine.current?.stop()
      }}
      onPointerUp={() => engine.current?.stop()} onPointerCancel={() => engine.current?.stop()}
      onLostPointerCapture={() => engine.current?.stop()} onBlur={() => engine.current?.stop()}
      onKeyDown={event => {
        if (event.key === 'Escape') engine.current?.stop()
        if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) engine.current?.start() }
      }}
      onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); engine.current?.stop() } }}
      onContextMenu={event => event.preventDefault()}>
      <span className="hold-submit-label"><Upload size={18}/>{label}</span>
      <span className="hold-submit-fill" aria-hidden="true"/>
      <span className="hold-submit-label hold-submit-inverse" aria-hidden="true"><Upload size={18}/>{label}</span>
      {mode === 'pending' && <LoaderCircle className="hold-submit-spinner spinner" size={23} aria-hidden="true"/>}
      <svg className="hold-submit-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
    </button>
    <span className="hold-submit-caption" role="status">{mode === 'done' ? successLabel : mode === 'pending' ? 'Отправляем данные…' : mode === 'holding' ? 'Продолжайте удерживать…' : 'Удерживайте 1,2 секунды для отправки'}</span>
  </div>
}
