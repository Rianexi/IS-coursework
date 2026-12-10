import React, {useRef, useState} from 'react'
import {motion, useMotionValue, useSpring, useTransform} from 'motion/react'
import {Box, Grip, RotateCcw} from 'lucide-react'
import scan from '../assets/specimen-scan.webp'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'
import {useSpecimenPoints} from '../hooks/useSpecimenPoints.js'
import './specimen-scan.css'

export function SpecimenScan({className = ''}) {
  const [mode, setMode] = useState('surface')
  const [cycle, setCycle] = useState(0)
  const canvas = useRef(null)
  const {paused, reduced} = useAnimationPreference()
  const frozen = paused || reduced
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const smoothX = useSpring(x, {stiffness: 160, damping: 24})
  const smoothY = useSpring(y, {stiffness: 160, damping: 24})
  const rotateY = useTransform(smoothX, [-1, 1], [-5, 5])
  const rotateX = useTransform(smoothY, [-1, 1], [4, -4])
  useSpecimenPoints(canvas, scan, mode === 'points', frozen, cycle)

  function move(event) {
    if (frozen || event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    x.set((event.clientX - bounds.left) / bounds.width * 2 - 1)
    y.set((event.clientY - bounds.top) / bounds.height * 2 - 1)
  }

  return <figure className={'specimen-scan ' + className} data-mode={mode}>
    <div className="specimen-stage" onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0) }}>
      <motion.div className="specimen-surface" style={frozen ? {} : {rotateX, rotateY}}>
        <img src={scan} alt="" fetchPriority="high"/>
      </motion.div>
      <canvas ref={canvas} className="specimen-points" aria-hidden="true"/>
    </div>
    <div className="specimen-controls" role="group" aria-label="Вид иллюстрации">
      <button type="button" aria-pressed={mode === 'surface'} onClick={() => setMode('surface')}>
        <Box size={15} aria-hidden="true"/>Образец
      </button>
      <button type="button" aria-pressed={mode === 'points'} onClick={() => setMode('points')}>
        <Grip size={15} aria-hidden="true"/>Облако точек
      </button>
      {mode === 'points' && <button type="button" className="scan-replay" aria-label="Пересобрать облако точек" onClick={() => setCycle(value => value + 1)}><RotateCcw size={15} aria-hidden="true"/>Пересобрать</button>}
    </div>
    <figcaption>Иллюстрация черепа трицератопса</figcaption>
  </figure>
}
