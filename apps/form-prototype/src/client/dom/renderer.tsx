/*
 * THROWAWAY PROTOTYPE — the DOM-is-the-state version.
 *
 * Compare with ../renderer.tsx, which kept a store. Everything that file needed
 * — `produces`, `deleteField`, path bookkeeping, refs to stop an effect eating
 * its own answer — is absent here, because the questions those answered cannot
 * be asked. A value exists exactly when its input is in the document.
 *
 * The two behaviours that took a thread to pin down are now the difference
 * between two ways of not showing something:
 *
 *   reveal off  -> the inputs stay in the document, hidden. Values kept, submitted.
 *   zone answer -> the old inputs leave the document. Values gone.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

import { nest, useFormValues } from './form_state.ts'
import { isRevealed, project, readPath } from '../paths.ts'
import type { Field, FormBlock, FormNode, FormZoneNode, PanelNode } from '../../protocol.ts'

/** The server-owned content of each zone, replaced whenever one refreshes. */
type ZoneContent = Record<string, FormBlock[]>

// ---------------------------------------------------------------------------
// Fields
// ---------------------------------------------------------------------------

/**
 * An uncontrolled input. The server's value seeds it and the DOM owns it after
 * that, so nothing here reads or writes a value on render.
 */
function FieldInput({ field, prefix, seed }: { field: Field; prefix: string; seed: unknown }) {
  const name = prefix ? `${prefix}.${field.key}` : field.key
  const id = `f-${name}`
  const initial = typeof seed === 'string' ? seed : ''

  if (field.kind === 'boolean') {
    return (
      <div className="field">
        <label className="inline" htmlFor={id}>
          {/*
           * An unchecked checkbox is absent from FormData entirely, so `false`
           * would arrive as a missing key rather than a value. The hidden input
           * before it supplies the false, the checkbox overrides it when ticked,
           * and last-one-wins does the rest. Rails has done this for twenty years.
           */}
          <input type="hidden" name={name} value="false" />
          <input id={id} name={name} type="checkbox" defaultChecked={Boolean(seed)} value="true" />
          <span>{field.label}</span>
        </label>
        {field.description ? <small>{field.description}</small> : null}
      </div>
    )
  }

  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      {field.kind === 'enum' ? (
        <select id={id} name={name} defaultValue={initial}>
          <option value="">Choose…</option>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          name={name}
          type={field.secret ? 'password' : field.format === 'email' ? 'email' : 'text'}
          defaultValue={initial}
        />
      )}
      {field.description ? <small>{field.description}</small> : null}
    </div>
  )
}

function FieldRun({
  fields,
  prefix,
  rows,
  initial,
}: {
  fields: Field[]
  prefix: string
  rows?: string[][]
  initial: Record<string, unknown>
}) {
  const paired = new Set((rows ?? []).flat())
  const seedOf = (field: Field) =>
    readPath(initial, prefix ? `${prefix}.${field.key}` : field.key)

  return (
    <>
      {(rows ?? []).map((row, index) => (
        <div className="row" key={`row-${index}`}>
          {row.map((key) => {
            const field = fields.find((candidate) => candidate.key === key)
            return field ? (
              <FieldInput key={key} field={field} prefix={prefix} seed={seedOf(field)} />
            ) : null
          })}
        </div>
      ))}
      {fields
        .filter((field) => !paired.has(field.key))
        .map((field) => (
          <FieldInput key={field.key} field={field} prefix={prefix} seed={seedOf(field)} />
        ))}
    </>
  )
}

// ---------------------------------------------------------------------------
// Zones
// ---------------------------------------------------------------------------

/**
 * Asks the server again whenever the paths it declared change, and only once all
 * of them have a value.
 *
 * There is nothing to invalidate. Swapping the content unmounts the old inputs,
 * so the values they held are gone from the form the moment React commits — which
 * is also how a downstream zone finds its own need unfilled and stays quiet.
 */
function ZoneRegion({
  form,
  zone,
  content,
  initial,
  onContent,
}: {
  form: HTMLFormElement | null
  zone: FormZoneNode
  content: FormBlock[]
  initial: Record<string, unknown>
  onContent: (id: string, blocks: FormBlock[]) => void
}) {
  const [loading, setLoading] = useState(false)
  const [calls, setCalls] = useState(0)
  const latest = useRef(0)

  // A string so the comparison is by value: the request body when every need is
  // filled, and empty when one is not.
  const body = useFormValues(form, (values) => {
    const filled = zone.needs.every((path) => {
      const value = readPath(values, path)
      return value !== undefined && value !== null && value !== ''
    })
    return filled ? JSON.stringify(project(values, zone.needs)) : ''
  })

  useEffect(() => {
    if (body === undefined) return

    const sequence = ++latest.current

    if (body === '') {
      onContent(zone.id, [])
      setLoading(false)
      return
    }

    setLoading(true)
    setCalls((count) => count + 1)

    fetch(`/api/orders/create/zone/${zone.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
      .then((response) => response.json())
      .then((fresh: FormZoneNode) => {
        // takeLatest, so a slow answer cannot land on top of a fresh one.
        if (sequence !== latest.current) return
        onContent(zone.id, fresh.slots.content)
      })
      .finally(() => {
        if (sequence === latest.current) setLoading(false)
      })
  }, [body, zone.id, onContent])

  return (
    <div className={`zone${loading ? ' loading' : ''}`}>
      <div className="zone-tag">
        zone <code>{zone.id}</code> needs <code>{zone.needs.join(', ')}</code>
        {loading ? ' — fetching…' : ` — ${calls} request${calls === 1 ? '' : 's'}`}
      </div>
      {content.length === 0 ? (
        <p className="empty">Nothing to ask for at this value.</p>
      ) : (
        <Blocks form={form} blocks={content} zones={{}} initial={initial} onContent={onContent} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Reveal
// ---------------------------------------------------------------------------

/**
 * Hides without removing. The inputs stay in the document, so their values stay
 * in the form and are submitted — hiding a shipping address does not throw it
 * away, and showing it again brings back what was typed.
 */
function Reveal({
  form,
  block,
  children,
}: {
  form: HTMLFormElement | null
  block: { reveal?: Record<string, unknown>; revealNegated?: boolean }
  children: React.ReactNode
}) {
  const revealed = useFormValues(form, (values) =>
    isRevealed(values, block.reveal, block.revealNegated)
  )

  // `hidden` rather than not rendering. That is the whole distinction.
  return <div hidden={revealed === false}>{children}</div>
}

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

function Blocks({
  form,
  blocks,
  zones,
  initial,
  onContent,
}: {
  form: HTMLFormElement | null
  blocks: (FormBlock | PanelNode)[]
  zones: ZoneContent
  initial: Record<string, unknown>
  onContent: (id: string, next: FormBlock[]) => void
}) {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.kind === 'panel') {
          return (
            <section className="panel" key={`panel-${index}`}>
              <h2>{block.title}</h2>
              {block.description ? <p className="muted">{block.description}</p> : null}
              <Blocks
                form={form}
                blocks={block.slots.content}
                zones={zones}
                initial={initial}
                onContent={onContent}
              />
            </section>
          )
        }

        if (block.kind === 'form-submit') {
          return (
            <button className="submit" key={`submit-${index}`} type="submit">
              {block.label}
            </button>
          )
        }

        const body =
          block.kind === 'form-fields' ? (
            <FieldRun
              fields={block.fields}
              prefix=""
              initial={initial}
              {...(block.rows ? { rows: block.rows } : {})}
            />
          ) : block.kind === 'form-group' ? (
            <fieldset>
              <legend>{block.label}</legend>
              <FieldRun fields={block.fields} prefix={block.key} initial={initial} />
            </fieldset>
          ) : (
            <ZoneRegion
              form={form}
              zone={block}
              content={zones[block.id] ?? block.slots.content}
              initial={initial}
              onContent={onContent}
            />
          )

        return block.reveal ? (
          <Reveal key={index} form={form} block={block}>
            {body}
          </Reveal>
        ) : (
          <div key={index}>{body}</div>
        )
      })}
    </>
  )
}

// ---------------------------------------------------------------------------
// Form
// ---------------------------------------------------------------------------

export function FormRenderer({ node }: { node: FormNode }) {
  const [form, setForm] = useState<HTMLFormElement | null>(null)
  const [zones, setZones] = useState<ZoneContent>({})
  const [submitted, setSubmitted] = useState<unknown>(null)

  const onContent = useCallback((id: string, next: FormBlock[]) => {
    setZones((current) => ({ ...current, [id]: next }))
  }, [])

  // The payload is simply what is in the form. No projection, no store to read.
  const values = useFormValues(form, (current) => JSON.stringify(current, null, 2))

  return (
    <div className="wrap">
      <header>
        <h1>{node.title}</h1>
        {node.description ? <p className="muted">{node.description}</p> : null}
      </header>

      <form
        ref={setForm}
        onSubmit={(event) => {
          event.preventDefault()
          const payload = nest(new FormData(event.currentTarget))
          void fetch('/api/orders/place', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
            .then((response) => response.json())
            .then((result) => setSubmitted(result.received))
        }}
      >
        <Blocks
          form={form}
          blocks={node.slots.content}
          zones={zones}
          initial={node.initial}
          onContent={onContent}
        />
      </form>

      <aside>
        <h3>What is in the form — this is the payload</h3>
        <pre>{values ?? '{}'}</pre>

        {submitted ? (
          <>
            <h3>Server received</h3>
            <pre>{JSON.stringify(submitted, null, 2)}</pre>
          </>
        ) : null}
      </aside>
    </div>
  )
}
