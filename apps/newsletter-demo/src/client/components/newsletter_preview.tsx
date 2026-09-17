import { useEffect, useRef, useState } from 'react'
import { useFormValues } from '@backlit/ui'
import { render } from 'react-email'

import { NewsletterEmail } from '../emails/newsletter.tsx'

/** How long the typing has to stop before the preview is built again. */
const SETTLE_MS = 300

/** The wordmark this host serves, as an address the email can reach. */
const LOGO_URL = new URL('/raven.svg', window.location.origin).href

/** The two frames, by index: one on show, one loading the next document. */
type Frame = 0 | 1

const other = (frame: Frame): Frame => (frame === 0 ? 1 : 0)

export function NewsletterPreview({ source }: { source: string }) {
  const values = useFormValues()
  const subject = typeof values.subject === 'string' ? values.subject : ''
  const previewText = typeof values.previewText === 'string' ? values.previewText : ''

  // Two frames hold two documents. The email pulls its fonts and its images
  // over the network, so a document paints its heading, then reflows as each
  // one arrives. Showing a frame while that happens is the flicker, so the
  // next document loads in the frame that is not on show and takes its place
  // only once it has finished.
  const [documents, setDocuments] = useState<[string, string]>(['', ''])
  const [shown, setShown] = useState<Frame>(0)
  const [failed, setFailed] = useState(false)
  const awaiting = useRef<Frame | null>(null)
  // Both are read inside the effect and neither should restart it. Depending on
  // the frame on show would build the email again every time the two swap.
  const showing = useRef<Frame>(0)
  const built = useRef('')
  showing.current = shown

  useEffect(() => {
    let cancelled = false

    // The preview is built after the typing settles, not on every keystroke.
    const timer = setTimeout(() => {
      void render(
        <NewsletterEmail
          subject={subject}
          previewText={previewText}
          bodyMarkdown={source}
          logoUrl={LOGO_URL}
        />
      ).then(
        (html) => {
          if (cancelled) return
          setFailed(false)

          // An edit that changes nothing in the output leaves both frames
          // alone, so nothing loads and nothing moves.
          if (html === built.current) return
          built.current = html

          const next = other(showing.current)
          awaiting.current = next
          setDocuments((held) => {
            const staged: [string, string] = [...held]
            staged[next] = html
            return staged
          })
        },
        () => {
          if (!cancelled) setFailed(true)
        }
      )
    }, SETTLE_MS)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [subject, previewText, source])

  /** Puts a frame on show once the document it was given has loaded. */
  const settle = (frame: Frame) => {
    if (awaiting.current !== frame || documents[frame] === '') {
      return
    }

    awaiting.current = null
    setShown(frame)
  }

  const status = failed
    ? 'The email preview could not be rendered.'
    : documents[shown] === ''
      ? 'Loading email preview…'
      : undefined

  // Every state fills the same box. The pane around the preview takes its
  // height from what it holds, so a message where the frame goes would move
  // the whole row, and move it back when the frame returns.
  return (
    <div className="relative h-[640px] w-full">
      {([0, 1] as const).map((frame) => (
        <iframe
          key={frame}
          title="Newsletter email preview"
          // The frame carries the page's own background. A document that loads
          // paints its background first, so a frame with none flashes white.
          className={`absolute inset-0 h-full w-full border-0 bg-background ${
            shown === frame && status === undefined ? 'visible' : 'invisible'
          }`}
          sandbox=""
          srcDoc={documents[frame]}
          onLoad={() => settle(frame)}
        />
      ))}
      {status === undefined ? null : (
        <p
          role={failed ? 'alert' : 'status'}
          className="absolute inset-0 grid place-items-center text-muted-foreground text-sm"
        >
          {status}
        </p>
      )}
    </div>
  )
}
