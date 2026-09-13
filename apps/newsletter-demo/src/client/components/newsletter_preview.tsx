import { useEffect, useState } from 'react'
import { useFormValues } from '@backlit/ui'
import { render } from 'react-email'

import { NewsletterEmail } from '../emails/newsletter.tsx'

export function NewsletterPreview({ source }: { source: string }) {
  const values = useFormValues()
  const subject = typeof values.subject === 'string' ? values.subject : ''
  const previewText = typeof values.previewText === 'string' ? values.previewText : ''
  const [preview, setPreview] = useState({ html: '', failed: false })

  useEffect(() => {
    let cancelled = false

    void render(
      <NewsletterEmail subject={subject} previewText={previewText} bodyMarkdown={source} />
    ).then(
      (html) => {
        if (!cancelled) setPreview({ html, failed: false })
      },
      () => {
        if (!cancelled) setPreview({ html: '', failed: true })
      }
    )

    return () => {
      cancelled = true
    }
  }, [subject, previewText, source])

  if (preview.failed) return <p role="alert">The email preview could not be rendered.</p>
  if (!preview.html) return <p role="status">Loading email preview…</p>

  return (
    <iframe
      title="Newsletter email preview"
      className="h-[640px] w-full border-0"
      sandbox=""
      srcDoc={preview.html}
    />
  )
}
