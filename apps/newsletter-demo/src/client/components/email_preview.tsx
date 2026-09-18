import { useEffect, useRef, useState } from 'react'
import { useFormInitial, useFormValues, useViewAddress } from '@backlit/ui'

import { fillPlaceholders } from '../../shared/emails/confirmation_template.ts'
import { composeConfirmation, composeNewsletter } from '../../shared/emails/compose.ts'

/** How long the typing has to stop before the preview is built again. */
const SETTLE_MS = 300

/**
 * The unsubscribe link and the confirm link each belong to one recipient, and a
 * preview has none.
 */
const SAMPLE_URL = '#'

/** The resource whose Markdown field is the body of the confirmation email. */
const CONFIRMATION_RESOURCE = 'confirmation_settings'

/** The two frames, by index: one on show, one loading the next document. */
type Frame = 0 | 1

const other = (frame: Frame): Frame => (frame === 0 ? 1 : 0)

/**
 * Reads the settings values that each view with a preview gives as the `emailValues`
 * initial value. They are not in the form values, because no control holds them.
 */
function useEmailValues() {
  const initial = useFormInitial()?.emailValues
  const held: { newsletterName?: unknown; postalAddress?: unknown } =
    typeof initial === 'object' && initial !== null ? initial : {}

  return {
    newsletterName: typeof held.newsletterName === 'string' ? held.newsletterName : '',
    postalAddress: typeof held.postalAddress === 'string' ? held.postalAddress : '',
  }
}

/**
 * The preview of each Markdown field of the app. An app has one preview
 * component, so it selects the email layout from the address of its view
 * ([[0189]]): the confirmation email on its settings page, and the newsletter
 * email in each other location.
 */
export function EmailPreview({ source }: { source: string }) {
  const values = useFormValues()
  const subject = typeof values.subject === 'string' ? values.subject : ''
  const previewText = typeof values.previewText === 'string' ? values.previewText : ''
  const { newsletterName, postalAddress } = useEmailValues()
  const isConfirmation = useViewAddress()?.resource === CONFIRMATION_RESOURCE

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
    // The preview is built after the typing settles, not on every keystroke.
    const timer = setTimeout(() => {
      let html: string
      try {
        // The same functions compose the email that is sent.
        html = isConfirmation
          ? composeConfirmation({
              bodyMarkdown: fillPlaceholders(source, {
                newsletter_name: newsletterName,
                confirm_url: SAMPLE_URL,
              }),
              newsletterName,
              postalAddress,
            })
          : composeNewsletter({
              subject: subject || 'Untitled draft',
              previewText,
              bodyMarkdown: source,
              newsletterName,
              postalAddress,
              unsubscribeUrl: SAMPLE_URL,
            })
      } catch {
        setFailed(true)
        return
      }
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
    }, SETTLE_MS)

    return () => clearTimeout(timer)
  }, [isConfirmation, subject, previewText, source, newsletterName, postalAddress])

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
          title="Email preview"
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
