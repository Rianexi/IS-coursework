import React from 'react'
import {motion} from 'motion/react'
import {CircleAlert} from 'lucide-react'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'
import './errors.css'

export function ErrorMessage({children, className = 'error', id, role = 'alert'}) {
  const {paused, reduced} = useAnimationPreference()
  return <motion.span id={id} role={role} className={'error-message ' + className}
    initial={paused || reduced ? false : {opacity: 0, y: -5, scale: .985}}
    animate={{opacity: 1, y: 0, scale: 1}}
    transition={{duration: paused || reduced ? 0 : .3, ease: [.22, 1, .36, 1]}}>
    <CircleAlert size={16} aria-hidden="true"/><span>{children}</span>
  </motion.span>
}

export function animateInvalid(element) {
  if (document.documentElement.dataset.motion === 'paused' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const target = element.hidden ? element.parentElement.querySelector('.picker-trigger') : element
  if (!target?.animate) return
  target.getAnimations().filter(animation => animation.id === 'field-error').forEach(animation => animation.cancel())
  target.animate([{transform:'translateX(0)'},{transform:'translateX(-3px)'},{transform:'translateX(3px)'},
    {transform:'translateX(-1px)'},{transform:'translateX(0)'}], {duration:360, easing:'ease-out', id:'field-error'})
}
