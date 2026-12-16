import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FormProvider, useForm } from 'react-hook-form'
import type { Field } from '@usebacklit/protocol'
import { BacklitProvider, FieldInput, FieldValue, type ComponentRegistry } from '@usebacklit/ui'
import { createMemoryRouter } from '@usebacklit/ui/memory-router'
import { RecordValue } from '@usebacklit/ui-core'
import designSystemCss from '@usebacklit/ui/styles.css?inline'

/**
 * The components of each extension example, keyed by its folder under
 * `docs/_cases`, such as `extending/dot_variant`.
 */
const exampleComponents = Object.fromEntries(
  Object.entries(
    import.meta.glob<ComponentRegistry>('../docs/_cases/**/components.tsx', {
      eager: true,
      import: 'components',
    })
  ).map(([path, components]) => [
    path.replace('../docs/_cases/', '').replace('/components.tsx', ''),
    components,
  ])
)

/**
 * The router of each preview. The docs site has no router of an app, so the
 * previews keep the location in memory. They share one router, because a new
 * router on each render gives a new `Link`, and React then mounts the preview
 * again.
 */
const router = createMemoryRouter('/')

/**
 * The rules that work only at the level of the document: `@property` and
 * `@font-face`. A shadow root ignores them, so the island adds them to the
 * head once. They style no element, so they do not change the docs pages.
 */
const DOCUMENT_RULES = /@(?:property|font-face)\b[^{]*\{[^}]*\}/g

/** The rest of the stylesheet, with the tokens of `:root` moved to the shadow host. */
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

/** Gives the element a shadow root that holds the stylesheet of the design system. */
function attachShadow(host: HTMLElement): ShadowRoot {
  addDocumentRules()
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(shadowCss)
  root.adoptedStyleSheets = [sheet]
  return root
}

/** Reads the colour mode of the docs site, and follows each change. */
function useDarkMode() {
  const [isDark, setIsDark] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    const read = () => setIsDark(root.dataset.theme === 'dark')
    read()
    const observer = new MutationObserver(read)
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  return isDark
}

function RoleView({ field, value }: { field: Field; value: unknown }) {
  if (field.role !== 'input') {
    return <FieldValue field={field} value={value} />
  }
  return <InputView field={field} value={value} />
}

/**
 * Edits the field in a form. `RecordValue` moves the options of the record
 * onto the field, so the form holds only the plain value, as a form does.
 */
function InputView({ field, value }: { field: Extract<Field, { role: 'input' }>; value: unknown }) {
  const record = new RecordValue(field, value)
  const form = useForm({ defaultValues: { [field.name]: record.value } })
  return (
    <FormProvider {...form}>
      <FieldInput field={record.field} name={field.name} />
    </FormProvider>
  )
}

/**
 * Shows one field in one role, as `ui` renders it. The preview renders in a
 * shadow root, so the styles of the design system and the styles of the docs
 * site do not reach each other.
 */
export default function FieldPreview({
  json,
  example,
}: {
  json: { field: Field; value: unknown }
  /** The folder of an extension example, whose components the preview uses. */
  example?: string | undefined
}) {
  const components = example === undefined ? undefined : exampleComponents[example]
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const [shadow, setShadow] = useState<ShadowRoot | null>(null)
  const isDark = useDarkMode()

  useEffect(() => {
    if (host === null) {
      return
    }
    setShadow(attachShadow(host))
  }, [host])

  return (
    <div ref={setHost} style={{ minHeight: '7rem' }}>
      {shadow === null
        ? null
        : createPortal(
            <div className={isDark ? 'dark' : undefined}>
              <div
                className="flex min-h-28 items-center justify-center bg-background p-6 font-sans text-sm text-foreground antialiased"
                style={{ minHeight: '7rem' }}
              >
                <BacklitProvider
                  router={router}
                  endpoint="/backlit"
                  {...(components && { components })}
                >
                  <RoleView field={json.field} value={json.value} />
                </BacklitProvider>
              </div>
            </div>,
            shadow
          )}
    </div>
  )
}
