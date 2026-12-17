import { createRoot } from 'react-dom/client'

import { createTanStackAppWithHashHistory } from '../helpers/tanstack_app.tsx'

/** The app on TanStack Router, in a page of its own with its location in the hash. */
const { App } = createTanStackAppWithHashHistory()
createRoot(document.body.appendChild(document.createElement('div'))).render(<App />)
