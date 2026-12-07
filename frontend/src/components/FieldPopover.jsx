import React, {useLayoutEffect, useRef, useState} from 'react'
import {createPortal} from 'react-dom'
import {motion} from 'motion/react'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'

export function FieldPopover({anchor, onClose, children, className = '', ...props}) {
  const panel = useRef(null)
  const [position, setPosition] = useState(null)
  const {paused, reduced} = useAnimationPreference()
  useLayoutEffect(() => {
    function place() {
      const box = anchor.current.getBoundingClientRect()
      const width = Math.min(className.includes('calendar') ? 320 : box.width, innerWidth - 24)
      const below = innerHeight - box.bottom - 12
      const above = box.top - 12
      const height = Math.min(panel.current.scrollHeight, 380)
      const up = below < height && above > below
      setPosition({left: Math.max(12, Math.min(box.left, innerWidth - width - 12)), width,
        ...(up ? {bottom: innerHeight - box.top + 6} : {top: box.bottom + 6}),
        maxHeight: Math.max(100, (up ? above : below) - 6), transformOrigin: up ? 'bottom' : 'top'})
    }
    function outside(event) {
      if (!panel.current.contains(event.target) && !anchor.current.contains(event.target)) onClose(false)
    }
    function escape(event) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(true) }
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(anchor.current)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape, true)
    }
  }, [anchor, onClose, className])
  return createPortal(<motion.div ref={panel} {...props}
    className={'field-popover ' + className} style={{...position, visibility: position ? 'visible' : 'hidden'}}
    initial={paused || reduced ? false : {opacity: 0, scaleY: .96, y: -7}}
    animate={{opacity: 1, scaleY: 1, y: 0}}
    transition={{duration: paused || reduced ? 0 : .22, ease: [.22, 1, .36, 1]}}>
    {children}
  </motion.div>, document.body)
}
