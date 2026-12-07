import React, {useId, useLayoutEffect, useRef} from 'react'
import {createJellyMotion} from './jellySliderMotion.js'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'
import './jelly-slider.css'

const scale = Array.from({length: 21}, (_, index) => index / 20)

export function JellySlider({label, min, max, step = 1, value, onChange,
  formatValue = String, formatTick = formatValue}) {
  const id = useId()
  const {paused} = useAnimationPreference()
  const filter = `jelly-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const rail = useRef(null)
  const thumb = useRef(null)
  const drop = useRef(null)
  const bubble = useRef(null)
  const fill = useRef(null)
  const motion = useRef(null)
  const activePointer = useRef(null)
  const latestValue = useRef(value)
  const initialRatio = useRef((value - min) / (max - min))

  const range = max - min
  const ratio = (value - min) / range
  const toRatio = next => (next - min) / range

  useLayoutEffect(() => {
    motion.current = createJellyMotion({
      rail: rail.current, thumb: thumb.current, drop: drop.current,
      bubble: bubble.current, fill: fill.current,
    }, initialRatio.current)
    return () => motion.current.dispose()
  }, [])

  useLayoutEffect(() => {
    motion.current.setPaused(paused)
  }, [paused])

  useLayoutEffect(() => {
    if (value !== latestValue.current) {
      latestValue.current = value
      motion.current.setValue(ratio)
    }
  }, [value, ratio])

  useLayoutEffect(() => {
    motion.current.setValue((latestValue.current - min) / (max - min))
  }, [min, max])

  function select(next) {
    if (next === latestValue.current) return
    latestValue.current = next
    onChange(next)
  }

  function updatePointer(event) {
    const {localX, ratio: pointerRatio} = motion.current.pointerPosition(event.clientX)
    const next = Math.min(max, min + Math.round(pointerRatio * range / step) * step)
    motion.current.point(localX, toRatio(next))
    select(next)
  }

  function start(event) {
    if (event.button !== 0 || activePointer.current !== null) return
    activePointer.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.focus({preventScroll: true})
    motion.current.focus(false)
    motion.current.drag(true)
    updatePointer(event)
  }

  function stop(event) {
    if (event.pointerId !== activePointer.current) return
    activePointer.current = null
    motion.current.drag(false, toRatio(latestValue.current))
  }

  function keyDown(event) {
    const deltas = {ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step,
      PageUp: step * 2, PageDown: -step * 2}
    let next
    if (event.key === 'Home') next = min
    else if (event.key === 'End') next = max
    else if (Object.hasOwn(deltas, event.key)) next = Math.min(max, Math.max(min, latestValue.current + deltas[event.key]))
    else return
    event.preventDefault()
    motion.current.focus(true)
    motion.current.setValue(toRatio(next))
    select(next)
  }

  return <div className="jelly-slider">
    <div className="jelly-slider-label">
      <span id={`${id}-label`}>{label}</span>
      <span className="jelly-slider-value" aria-hidden="true">{formatValue(value)}</span>
    </div>
    <div className="jelly-slider-body">
      <svg className="jelly-slider-filter" width="0" height="0" aria-hidden="true">
        <defs><filter id={filter} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur"/>
          <feColorMatrix in="blur" type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="merged"/>
          <feComposite in="SourceGraphic" in2="merged" operator="atop"/>
        </filter></defs>
      </svg>
      <div className="jelly-slider-rail" ref={rail} role="slider" tabIndex={0}
        aria-labelledby={`${id}-label`} aria-valuemin={min} aria-valuemax={max}
        aria-valuenow={value} aria-valuetext={formatValue(value)}
        onPointerDown={start} onPointerMove={event => {
          if (event.pointerId === activePointer.current) updatePointer(event)
        }}
        onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
        onPointerEnter={event => motion.current.hover(event.pointerType === 'mouse')}
        onPointerLeave={() => motion.current.hover(false)}
        onFocus={event => motion.current.focus(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => motion.current.focus(false)} onKeyDown={keyDown}>
        <div className="jelly-slider-track"><div ref={fill}/></div>
        <div className="jelly-slider-goo" style={{filter: `url(#${filter})`}} aria-hidden="true">
          <span className="jelly-slider-drop" ref={drop}/>
          <span className="jelly-slider-thumb" ref={thumb}/>
        </div>
        <span className="jelly-slider-bubble" ref={bubble} aria-hidden="true">{formatValue(value)}</span>
      </div>
      <div className="jelly-slider-scale" aria-hidden="true">
        {scale.map((tick, index) => <span key={tick}
          className={`${index % 5 === 0 ? 'major' : ''}${tick <= ratio && ratio > 0 ? ' passed' : ''}`}
          style={{'--tick': tick}}>
          {index % 5 === 0 && <span>{formatTick(Math.round(min + tick * range))}</span>}
        </span>)}
      </div>
    </div>
  </div>
}
