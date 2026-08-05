/*
 * THROWAWAY PROTOTYPE — the React Hook Form version.
 *
 * Built to answer two questions at once: does a repeater work, and does RHF's
 * `shouldUnregister` give zone invalidation for free.
 *
 * `shouldUnregister: true` is deliberately on, even though RHF's own docs say to
 * avoid combining it with `useFieldArray`. That combination is the thing under
 * test, so it is turned on rather than avoided.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { Control, UseFormRegister } from 'react-hook-form'

import { isRevealed, nestPaths } from '../paths.ts'
import type {
  Condition,
  DatalistNode,
  Field,
  FormBlock,
  FormNode,
  FormRepeaterNode,
  FormZoneNode,
  PanelNode,
} from '../../protocol.ts'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Draft = Record<string, any>
/* eslint-enable @typescript-eslint/no-explicit-any */

type ZoneContent = Record<string, FormBlock[]>

type Wiring = {
  register: UseFormRegister<Draft>
  control: Control<Draft>
}

// ---------------------------------------------------------------------------
// Fields
// ---------------------------------------------------------------------------

/**
 * One input, registered by its full path. Uncontrolled — RHF holds a ref and the
 * initial value comes from the form's `defaultValues`, so nothing is passed here.
 *
 * A number registers with `valueAsNumber` so the store holds a number rather than
 * the string the DOM has. There is no equivalent for a checkbox, which is the gap
 * this is partly here to show.
 */
function FieldInput({ wiring, field, prefix }: { wiring: Wiring; field: Field; prefix: string }) {
  const name = prefix ? `${prefix}.${field.key}` : field.key
  const id = `f-${name}`

  if (field.kind === 'boolean') {
    return (
      <div className="field">
        <label className="inline" htmlFor={id}>
          <input id={id} type="checkbox" {...wiring.register(name)} />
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
        <select id={id} {...wiring.register(name)}>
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
          type={
            field.kind === 'number'
              ? 'number'
              : field.secret
                ? 'password'
                : field.format === 'email'
                  ? 'email'
                  : 'text'
          }
          {...wiring.register(name, field.kind === 'number' ? { valueAsNumber: true } : {})}
        />
      )}
      {field.description ? <small>{field.description}</small> : null}
    </div>
  )
}

function FieldRun({
  wiring,
  fields,
  prefix,
  rows,
}: {
  wiring: Wiring
  fields: Field[]
  prefix: string
  rows?: string[][]
}) {
  const paired = new Set((rows ?? []).flat())

  return (
    <>
      {(rows ?? []).map((row, index) => (
        <div className="row" key={`row-${index}`}>
          {row.map((key) => {
            const field = fields.find((candidate) => candidate.key === key)
            return field ? (
              <FieldInput key={key} wiring={wiring} field={field} prefix={prefix} />
            ) : null
          })}
        </div>
      ))}
      {fields
        .filter((field) => !paired.has(field.key))
        .map((field) => (
          <FieldInput key={field.key} wiring={wiring} field={field} prefix={prefix} />
        ))}
    </>
  )
}

/**
 * Read-only key/value rows. No `register`, no `useWatch`, no `name` — so these
 * fields are invisible to the form and cannot reach the payload however they are
 * keyed. Sharing a key with a real input would be a display, not a collision.
 */
function Datalist({ block }: { block: DatalistNode }) {
  return (
    <dl className="datalist">
      {block.fields.map((field) => (
        <div key={field.key}>
          <dt>{field.label}</dt>
          <dd>{String(block.data[field.key] ?? '—')}</dd>
        </div>
      ))}
    </dl>
  )
}

// ---------------------------------------------------------------------------
// Reveal
// ---------------------------------------------------------------------------

/**
 * Subscribes to just the paths the condition names and hides without unmounting,
 * so a hidden field keeps its value and is still submitted.
 */
function Reveal({
  control,
  condition,
  negated,
  scope,
  children,
}: {
  control: Control<Draft>
  condition: Condition
  negated?: boolean
  /** Prefix the condition's paths are relative to — a row, for a repeater. */
  scope?: string
  children: React.ReactNode
}) {
  const paths = Object.keys(condition).map((path) => (scope ? `${scope}.${path}` : path))
  const values = useWatch({ control, name: paths })

  const scoped: Record<string, unknown> = {}
  Object.keys(condition).forEach((path, index) => {
    scoped[path] = values[index]
  })

  return <div hidden={!isRevealed(scoped, condition, negated)}>{children}</div>
}

// ---------------------------------------------------------------------------
// Repeater
// ---------------------------------------------------------------------------

/**
 * Rows of fields addressed by index. Each row's conditional is evaluated against
 * that row, which is what `scope` on `Reveal` is for.
 */
function Repeater({ wiring, block }: { wiring: Wiring; block: FormRepeaterNode }) {
  const { fields, append, remove } = useFieldArray({ control: wiring.control, name: block.key })

  const blank = Object.fromEntries(
    block.fields.map((field) => [field.key, field.kind === 'boolean' ? false : ''])
  )

  return (
    <fieldset>
      <legend>{block.label}</legend>

      {fields.map((row, index) => (
        <div className="repeater-row" key={row.id}>
          <span className="row-index">{index + 1}</span>
          <div className="row-body">
            {block.fields.map((field) => {
              const condition = block.rowReveal?.[field.key]
              const input = (
                <FieldInput wiring={wiring} field={field} prefix={`${block.key}.${index}`} />
              )

              return condition ? (
                <Reveal
                  key={field.key}
                  control={wiring.control}
                  condition={condition}
                  scope={`${block.key}.${index}`}
                >
                  {input}
                </Reveal>
              ) : (
                <div key={field.key}>{input}</div>
              )
            })}
          </div>
          <button type="button" className="ghost" onClick={() => remove(index)}>
            Remove
          </button>
        </div>
      ))}

      <button type="button" className="ghost" onClick={() => append(blank)}>
        {block.addLabel}
      </button>
    </fieldset>
  )
}

// ---------------------------------------------------------------------------
// Zones
// ---------------------------------------------------------------------------

function ZoneRegion({
  wiring,
  zone,
  content,
  onContent,
}: {
  wiring: Wiring
  zone: FormZoneNode
  content: FormBlock[]
  onContent: (id: string, blocks: FormBlock[]) => void
}) {
  const [loading, setLoading] = useState(false)
  const [calls, setCalls] = useState(0)
  const latest = useRef(0)

  const watched = useWatch({ control: wiring.control, name: zone.needs })

  const values: Record<string, unknown> = {}
  zone.needs.forEach((path, index) => {
    values[path] = watched[index]
  })

  const filled = zone.needs.every((path) => {
    const value = values[path]
    if (Array.isArray(value)) return true
    return value !== undefined && value !== null && value !== ''
  })

  // `useWatch` returns values keyed by the literal path, so they have to be nested
  // before they go out — the server declared its needs against a nested shape.
  const body = filled ? JSON.stringify(nestPaths(values)) : ''

  useEffect(() => {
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
        <Blocks wiring={wiring} blocks={content} zones={{}} onContent={onContent} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

function Blocks({
  wiring,
  blocks,
  zones,
  onContent,
}: {
  wiring: Wiring
  blocks: (FormBlock | PanelNode)[]
  zones: ZoneContent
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
                wiring={wiring}
                blocks={block.slots.content}
                zones={zones}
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
              wiring={wiring}
              fields={block.fields}
              prefix=""
              {...(block.rows ? { rows: block.rows } : {})}
            />
          ) : block.kind === 'form-group' ? (
            <fieldset>
              <legend>{block.label}</legend>
              <FieldRun wiring={wiring} fields={block.fields} prefix={block.key} />
            </fieldset>
          ) : block.kind === 'form-repeater' ? (
            <Repeater wiring={wiring} block={block} />
          ) : block.kind === 'datalist' ? (
            <Datalist block={block} />
          ) : (
            <ZoneRegion
              wiring={wiring}
              zone={block}
              content={zones[block.id] ?? block.slots.content}
              onContent={onContent}
            />
          )

        return block.reveal ? (
          <Reveal
            key={index}
            control={wiring.control}
            condition={block.reveal}
            {...(block.revealNegated === undefined ? {} : { negated: block.revealNegated })}
          >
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
  const [zones, setZones] = useState<ZoneContent>({})
  const [submitted, setSubmitted] = useState<unknown>(null)

  const { register, control, handleSubmit, watch } = useForm<Draft>({
    defaultValues: node.initial as Draft,
    // The combination RHF's docs warn against, on purpose.
    shouldUnregister: true,
  })

  const onContent = useCallback((id: string, next: FormBlock[]) => {
    setZones((current) => ({ ...current, [id]: next }))
  }, [])

  /*
   * For the panel only, and checked to be exactly that: with this swapped for a
   * non-subscribing read, unregistering still cleared a zone's fields. What
   * notices an unmount is each zone's own `useWatch` over its needs, which the
   * design requires anyway rather than adding for the occasion.
   */
  const live = watch()

  return (
    <div className="wrap">
      <header>
        <h1>{node.title}</h1>
        {node.description ? <p className="muted">{node.description}</p> : null}
      </header>

      <form
        onSubmit={handleSubmit(async (values) => {
          const response = await fetch('/api/orders/place', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(values),
          }).then((r) => r.json())
          setSubmitted(response.received)
        })}
      >
        <Blocks
          wiring={{ register, control }}
          blocks={node.slots.content}
          zones={zones}
          onContent={onContent}
        />
      </form>

      <aside>
        <h3>RHF store — what submit would send</h3>
        <pre>{JSON.stringify(live, null, 2)}</pre>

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
