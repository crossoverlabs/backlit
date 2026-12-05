import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FormProvider, useForm } from 'react-hook-form'
import type { Field, FieldRole } from '@backlit/protocol'
import { BacklitProvider, FieldInput, FieldValue, type ComponentRegistry } from '@backlit/ui'
import designSystemCss from '@backlit/design-system/styles.css?inline'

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

function RoleView({ field, value, role }: { field: Field; value: unknown; role: string }) {
  const form = useForm({ defaultValues: { [field.name]: value } })
  if (role !== 'input') {
    return <FieldValue field={field} value={value} role={role as Exclude<FieldRole, 'input'>} />
  }
  return (
    <FormProvider {...form}>
      <FieldInput field={field} name={field.name} />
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
  role,
  example,
}: {
  json: { field: Field; value: unknown }
  role: string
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
              <div className="flex min-h-28 items-center justify-center bg-background p-6 font-sans text-sm text-foreground antialiased">
                <BacklitProvider {...(components && { components })}>
                  <RoleView field={json.field} value={json.value} role={role} />
                </BacklitProvider>
              </div>
            </div>,
            shadow
          )}
    </div>
  )
}
