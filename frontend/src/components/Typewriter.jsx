import React, {useEffect, useRef, useState} from 'react'
import {useAnimationPreference} from '../app/AnimationProvider.jsx'

const typingSpeed = 68
const deletingSpeed = 36
const holdTime = 2300
const nextWordDelay = 300

export function Typewriter({phrases, className = ''}) {
  const {paused, reduced} = useAnimationPreference()
  const node = useRef(null)
  const [visible, setVisible] = useState(false)
  const [background, setBackground] = useState(false)
  const [editing, setEditing] = useState(false)
  const [frame, setFrame] = useState({index: 0, count: 0, deleting: false})
  const phraseKey = JSON.stringify(phrases)
  const currentPhrases = useRef(phrases)
  currentPhrases.current = phrases

  useEffect(() => {
    setFrame({index: 0, count: 0, deleting: false})
  }, [phraseKey])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(node.current)
    function visibility() { setBackground(document.hidden) }
    function focus() {
      setEditing(Boolean(document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')))
    }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('focusin', focus)
    document.addEventListener('focusout', focus)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', focus)
    }
  }, [])

  useEffect(() => {
    if (reduced || paused || !visible || background || editing) return
    const words = currentPhrases.current
    const letters = Array.from(words[frame.index] || words[0])
    let delay = frame.deleting ? deletingSpeed : typingSpeed
    if (!frame.deleting && frame.count === letters.length) delay = holdTime
    if (frame.deleting && frame.count === 0) delay = nextWordDelay
    const timer = setTimeout(() => setFrame(previous => {
      if (previous.deleting) {
        return previous.count === 0
          ? {index: (previous.index + 1) % words.length, count: 0, deleting: false}
          : {...previous, count: previous.count - 1}
      }
      return previous.count >= letters.length
        ? {...previous, deleting: true}
        : {...previous, count: previous.count + 1}
    }), delay)
    return () => clearTimeout(timer)
  }, [frame, phraseKey, reduced, paused, visible, background, editing])

  const shown = reduced || paused ? phrases[0] :
    Array.from(phrases[frame.index] || phrases[0]).slice(0, frame.count).join('')

  return <span ref={node} className={'typewriter ' + className}
    data-running={!reduced && !paused} aria-hidden="true">
    {phrases.map(phrase => <span className="typewriter-space" key={phrase}>{phrase}<span className="typewriter-cursor">▍</span></span>)}
    <span className="typewriter-visible"><span data-typed-text>{shown}</span><span className="typewriter-cursor">▍</span></span>
  </span>
}
