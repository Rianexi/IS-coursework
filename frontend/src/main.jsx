'use client'
import React from 'react'
import {createRoot} from 'react-dom/client'
import {MotionConfig} from 'motion/react'
import '@fontsource/inter/cyrillic-400.css'
import '@fontsource/inter/cyrillic-600.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/playfair-display/cyrillic-500.css'
import '@fontsource/playfair-display/latin-500.css'
import {App} from './app/App.jsx'
import './styles/global.css'

createRoot(document.getElementById('root')).render(<MotionConfig reducedMotion="user"><App/></MotionConfig>)
