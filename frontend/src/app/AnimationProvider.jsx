'use client'
import React, {createContext, useContext, useEffect, useState} from 'react'
import {MotionConfig, useReducedMotion} from 'motion/react'
import {Pause, Play} from 'lucide-react'

const AnimationContext = createContext({paused: false, reduced: false})

export function AnimationProvider({children}) {
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.motion = paused || reduced ? 'paused' : 'active'
    return () => { delete document.documentElement.dataset.motion }
  }, [paused, reduced])

  return <AnimationContext.Provider value={{paused, reduced, setPaused}}>
    <MotionConfig reducedMotion={paused ? 'always' : 'user'}>
      {children}
    </MotionConfig>
  </AnimationContext.Provider>
}

export function useAnimationPreference() {
  return useContext(AnimationContext)
}

export function AnimationToggle() {
  const {paused, reduced, setPaused} = useAnimationPreference()
  const label = reduced ? 'Сокращение движения включено в системе' :
    paused ? 'Включить анимации' : 'Приостановить анимации'
  const Icon = paused || reduced ? Play : Pause
  return <button className="animation-toggle icon-button" type="button" aria-label={label}
    title={label} aria-pressed={paused || reduced} disabled={reduced} onClick={() => setPaused(!paused)}>
    <Icon size={16} aria-hidden="true"/>
  </button>
}
