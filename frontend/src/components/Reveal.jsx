'use client'
import React from 'react'
import {motion} from 'motion/react'
import {motionTokens} from '../app/motion.js'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'

export function Reveal({children, className, delay = 0, distance = 12, slow = false}) {
  const {paused, reduced: preference} = useAnimationPreference()
  const reduced = paused || preference
  return <motion.div className={className ? 'reveal ' + className : 'reveal'}
    initial={reduced ? false : {opacity: 0, y: distance}}
    animate={{opacity: 1, y: 0}}
    exit={{opacity: 0, y: reduced ? 0 : -6, transition: {duration: reduced ? 0 : motionTokens.fast}}}
    transition={{
      duration: reduced ? 0 : slow ? motionTokens.slow : motionTokens.normal,
      delay: reduced ? 0 : delay,
      ease: motionTokens.ease,
    }}>
    {children}
  </motion.div>
}
