'use client'
import React from 'react'
import {createRoot} from 'react-dom/client'
import {AnimationProvider} from './app/AnimationProvider.jsx'
import '@fontsource/unbounded/cyrillic-600.css'
import '@fontsource/unbounded/latin-600.css'
import '@fontsource/inter/cyrillic-400.css'
import '@fontsource/inter/cyrillic-600.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import {App} from './app/App.jsx'
import './styles/global.css'

createRoot(document.getElementById('root')).render(<AnimationProvider><App/></AnimationProvider>)
