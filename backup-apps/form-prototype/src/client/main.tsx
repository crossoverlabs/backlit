import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'

import './styles.css'
import { FormRenderer } from './rhf/renderer.tsx'
import type { FormNode } from '../protocol.ts'

function App() {
  const [node, setNode] = useState<FormNode | null>(null)

  useEffect(() => {
    fetch('/api/orders/create')
      .then((response) => response.json())
      .then(setNode)
  }, [])

  if (!node) return <p className="wrap">Loading the form node…</p>
  return <FormRenderer node={node} />
}

createRoot(document.getElementById('root')!).render(<App />)
