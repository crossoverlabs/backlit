import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Block } from '@usebacklit/protocol'
import { BacklitProvider, Slot, type BlockRegistry } from '@usebacklit/ui'
import { createMemoryRouter } from '@usebacklit/ui/memory-router'
import designSystemCss from '@usebacklit/ui/styles.css?inline'

/**
 * Custom block registries for extension examples, keyed by folder under
 * `docs/_cases`, such as `extending/note_block`.
 */
const exampleBlocks = Object.fromEntries(
  Object.entries(
    import.meta.glob<BlockRegistry>('../docs/_cases/extending/**/blocks.tsx', {
      eager: true,
      import: 'blocks',
    })
  ).map(([path, blocks]) => [
    path.replace('../docs/_cases/', '').replace('/blocks.tsx', ''),
    blocks,
  ])
)

/**
 * Shared in-memory router so previews keep stable `Link` identity across renders.
 */
const router = createMemoryRouter('/')

/**
 * Document-level at-rules (`@property`, `@font-face`) must be attached to
 * `document.head` once because shadow roots ignore them.
 */
const DOCUMENT_RULES = /@(?:property|font-face)\b[^{]*\{[^}]*\}/g

const shadowCss = designSystemCss.replace(DOCUMENT_RULES, '').replaceAll(':root', ':host')

function addDocumentRules() {
  const id = 'backlit-design-system-document-rules'
  if (document.getElementById(id) !== null) {
    return
  }
  const style = document.createElement('style')
  style.id = id
  style.textContent = (designSystemCss.match(DOCUMENT_RULES) ?? []).join('\n')
  document.head.append(style)
}

/** Install the design system stylesheet in the preview’s shadow root. */
function attachShadow(host: HTMLElement): ShadowRoot {
  addDocumentRules()
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(shadowCss)
  root.adoptedStyleSheets = [sheet]
  return root
}

/** Keep the preview in sync with the docs site’s color theme. */
function useDarkMode() {
  const [isDark, setIsDark] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    const syncTheme = () => setIsDark(root.dataset.theme === 'dark')
    syncTheme()
    const observer = new MutationObserver(syncTheme)
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  return isDark
}

/**
 * Render a serialized block inside a shadow root so design-system styles stay
 * isolated from the surrounding documentation page.
 */
export default function BlockPreview({
  node,
  examplePath,
}: {
  node: Block
  /** Folder of an extension example whose custom block components the preview mounts. */
  examplePath?: string | undefined
}) {
  const customBlocks = examplePath === undefined ? undefined : exampleBlocks[examplePath]
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const [shadowRoot, setShadowRoot] = useState<ShadowRoot | null>(null)
  const isDark = useDarkMode()

  useEffect(() => {
    if (host === null) {
      return
    }
    setShadowRoot(attachShadow(host))
  }, [host])

  return (
    <div ref={setHost} style={{ minHeight: '7rem' }}>
      {shadowRoot === null
        ? null
        : createPortal(
            <div className={isDark ? 'dark' : undefined}>
              <div
                className="flex min-h-28 items-center justify-center bg-background p-6 font-sans text-sm text-foreground antialiased"
                style={{ minHeight: '7rem' }}
              >
                <div className="w-full max-w-xl">
                  <BacklitProvider
                    router={router}
                    endpoint="/backlit"
                    {...(customBlocks !== undefined ? { blocks: customBlocks } : {})}
                  >
                    <Slot nodes={[node]} />
                  </BacklitProvider>
                </div>
              </div>
            </div>,
            shadowRoot
          )}
    </div>
  )
}
