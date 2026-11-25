'use client'
import React from 'react'
import {motion, useReducedMotion} from 'motion/react'
import {motionTokens} from '../app/motion.js'

export function Reveal({children, className, delay = 0, distance = 12, slow = false}) {
  const reduced = useReducedMotion()
  return <motion.div className={className ? 'reveal ' + className : 'reveal'}
    initial={reduced ? false : {opacity: 0, y: distance}}
    animate={{opacity: 1, y: 0}}
    transition={{
      duration: reduced ? 0 : slow ? motionTokens.slow : motionTokens.normal,
      delay: reduced ? 0 : delay,
      ease: motionTokens.ease,
    }}>
    {children}
  </motion.div>
}
