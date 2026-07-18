import { createRoot } from 'react-dom/client'

// Framework7 core (lite bundle = no charts/gauges, which we don't need) + React plugin
import Framework7 from 'framework7/lite-bundle'
import Framework7React from 'framework7-react'

// Framework7 styles + iOS-style icon font. Must be imported before our own CSS.
import 'framework7/css/bundle'
import 'framework7-icons'

// Self-hosted fonts (offline-friendly): Inter for UI, Space Grotesk for numerals/headings.
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/600.css'
import '@fontsource/space-grotesk/700.css'

import './css/app.css'
import App from './app.jsx'

// Register the React plugin BEFORE the first render, or F7 components won't init.
Framework7.use(Framework7React)

createRoot(document.getElementById('root')).render(<App />)
