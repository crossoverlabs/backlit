/*
 * THROWAWAY PROTOTYPE.
 *
 * Plain HTML elements on purpose. The real renderer is all coss components, but
 * nothing here is testing how a form looks — it is testing whether the node tree
 * can drive TanStack Form, whether a reveal can be evaluated against draft
 * state, and whether a zone can be re-produced from a projection.
 */

import { useForm, useStore } from '@tanstack/react-form'
import type { AnyFieldApi } from '@tanstack/react-form'
import { useCallback, useEffect, useRef, useState } from 'react'

import { isRevealed, project, readPath } from './paths.ts'
import type {
  Condition,
  Field,
  FormBlock,
  FormNode,
  FormZoneNode,
  PanelNode,
} from '../protocol.ts'

/** The server-owned content of each zone, replaced whenever one refreshes. */
type ZoneContent = Record<string, FormBlock[]>

/** What each zone's current answer writes to, as the server reported it. */
type ZoneProduces = Record<string, string[]>

/*
 * There is no usable loose type for the form instance, and this is a finding
 * rather than a shortcut.
 *
 * `AnyFormApi` exists but is the core API only — no `.Field`, no `.Subscribe`,
 * which are the React half. `ReactFormExtendedApi` takes twelve type parameters.
 * And the deeper problem: TanStack Form derives valid field names from the
 * *values* type, so with `Record<string, unknown>` — which is all a payload-driven
 * renderer ever has — `DeepKeys` resolves to `never`. No field name type-checks,
 * and the concrete instance is assignable to no loose alias.
 *
 * A renderer is generic and has nothing to be type-safe about, so this costs
 * nothing here. It would matter if the authoring layer tried to share the type.
 */
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
type AnyForm = any

type DraftState = { values: Record<string, unknown> }

// ---------------------------------------------------------------------------
// Walking
// ---------------------------------------------------------------------------

function blocksOf(node: FormNode): (FormBlock | PanelNode)[] {
  return node.slots.content
}

function seedZones(node: FormNode): { content: ZoneContent; produces: ZoneProduces } {
  const content: ZoneContent = {}
  const produces: ZoneProduces = {}

  const visit = (blocks: (FormBlock | PanelNode)[]) => {
    for (const block of blocks) {
      if (block.kind === 'panel') visit(block.slots.content)
      if (block.kind === 'zone') {
        content[block.id] = block.slots.content
        produces[block.id] = block.produces
        visit(block.slots.content)
      }
    }
  }

  visit(blocksOf(node))
  return { content, produces }
}

// ---------------------------------------------------------------------------
// Fields
// ---------------------------------------------------------------------------

function FieldInput({ form, field, prefix }: { form: AnyForm; field: Field; prefix: string }) {
  const name = prefix ? `${prefix}.${field.key}` : field.key

  return (
    // The renderer is generic, so the path is a runtime string and cannot be a
    // literal key of the values type. See findings.
    <form.Field name={name as never}>
      {(api: AnyFieldApi) => {
        const value = api.state.value
        const id = `f-${name}`

        return (
          <div className="field">
            {field.kind === 'boolean' ? (
              <label className="inline" htmlFor={id}>
                <input
                  id={id}
                  type="checkbox"
                  checked={Boolean(value)}
                  onChange={(e) => api.handleChange(e.target.checked as never)}
                />
                <span>{field.label}</span>
              </label>
            ) : (
              <>
                <label htmlFor={id}>{field.label}</label>
                {field.kind === 'enum' ? (
                  <select
                    id={id}
                    value={typeof value === 'string' ? value : ''}
                    onChange={(e) => api.handleChange(e.target.value as never)}
                  >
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
                    type={field.secret ? 'password' : field.format === 'email' ? 'email' : 'text'}
                    value={typeof value === 'string' ? value : ''}
                    onChange={(e) => api.handleChange(e.target.value as never)}
                    onBlur={api.handleBlur}
                  />
                )}
              </>
            )}
            {field.description ? <small>{field.description}</small> : null}
          </div>
        )
      }}
    </form.Field>
  )
}

function FieldRun({
  form,
  fields,
  prefix,
  rows,
}: {
  form: AnyForm
  fields: Field[]
  prefix: string
  rows?: string[][]
}) {
  const paired = new Set((rows ?? []).flat())
  const loose = fields.filter((field) => !paired.has(field.key))

  return (
    <>
      {(rows ?? []).map((row, index) => (
        <div className="row" key={`row-${index}`}>
          {row.map((key) => {
            const field = fields.find((candidate) => candidate.key === key)
            return field ? (
              <FieldInput key={key} form={form} field={field} prefix={prefix} />
            ) : null
          })}
        </div>
      ))}
      {loose.map((field) => (
        <FieldInput key={field.key} form={form} field={field} prefix={prefix} />
      ))}
    </>
  )
}

// ---------------------------------------------------------------------------
// Zones
// ---------------------------------------------------------------------------

/**
 * Watches the paths the zone declared, refetches when any of them changes, and
 * swaps in what came back. The projection is the request body, so this component
 * never sends a value the zone did not ask for.
 */
function ZoneRegion({
  form,
  zone,
  content,
  produces,
  onContent,
}: {
  form: AnyForm
  zone: FormZoneNode
  content: FormBlock[]
  produces: string[]
  onContent: (id: string, blocks: FormBlock[], produces: string[]) => void
}) {
  const [loading, setLoading] = useState(false)
  const [calls, setCalls] = useState(0)
  const latest = useRef(0)
  const mounted = useRef(false)

  /*
   * Held in a ref, not read from props inside the effect's dependency list. Each
   * response brings a fresh `produces` array, so depending on it would re-fire
   * this effect on its own answer — and the first thing the effect does is delete
   * what the zone produced, so the value would be wiped the instant it arrived.
   */
  const producedRef = useRef(produces)
  producedRef.current = produces

  // A stable key over just the declared needs, so the effect fires when those
  // change and never when the rest of the draft does.
  const projected = useStore(form.store, (state: DraftState) =>
    JSON.stringify(project(state.values, zone.needs))
  )

  useEffect(() => {
    const sequence = ++latest.current

    // A need changed, so whatever this zone put on screen is already stale.
    // Clearing it now rather than when the response lands is what lets a
    // downstream zone see an incomplete need and not ask at all — the state
    // belonging to the old country is gone before the city zone looks.
    if (mounted.current) {
      for (const path of producedRef.current) form.deleteField(path)
    }
    mounted.current = true

    // Read live rather than from the render snapshot, so an upstream zone's
    // clearing in this same effect pass is already visible here.
    const values: unknown[] = zone.needs.map((path) => readPath(form.store.state.values, path))
    const filled = values.every((v) => v !== undefined && v !== null && v !== '')

    // A zone with an unfilled need is not asked. This is the whole of the
    // sequencing: `city` does not run until a state has been chosen.
    if (!filled) {
      onContent(zone.id, [], [])
      setLoading(false)
      return
    }

    const body = JSON.stringify(project(form.store.state.values, zone.needs))

    setLoading(true)
    setCalls((count) => count + 1)

    fetch(`/api/orders/create/zone/${zone.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
      .then((response) => response.json())
      .then((fresh: FormZoneNode) => {
        // takeLatest. Without this, a slow country response lands after a fast
        // one and the region shows the wrong options.
        if (sequence !== latest.current) return
        onContent(zone.id, fresh.slots.content, fresh.produces)
      })
      .finally(() => {
        if (sequence === latest.current) setLoading(false)
      })
    // `content` is deliberately not a dependency: it is read only to diff away
    // removed paths, and depending on it would refetch on every swap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projected, zone.id, zone.needs, onContent, form])

  return (
    <div className={`zone${loading ? ' loading' : ''}`}>
      <div className="zone-tag">
        zone <code>{zone.id}</code> needs <code>{zone.needs.join(', ')}</code>
        {loading ? ' — fetching…' : ` — ${calls} request${calls === 1 ? '' : 's'}`}
      </div>
      {content.length === 0 ? (
        <p className="empty">Nothing to ask for at this value.</p>
      ) : (
        <Blocks form={form} blocks={content} zones={{}} produces={{}} onContent={onContent} draftless />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

function Blocks({
  form,
  blocks,
  zones,
  produces,
  onContent,
  draftless,
}: {
  form: AnyForm
  blocks: (FormBlock | PanelNode)[]
  zones: ZoneContent
  produces: ZoneProduces
  onContent: (id: string, next: FormBlock[], produces: string[]) => void
  draftless?: boolean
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
                produces={produces}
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
            <FieldRun form={form} fields={block.fields} prefix="" {...(block.rows ? { rows: block.rows } : {})} />
          ) : block.kind === 'form-group' ? (
            <fieldset>
              <legend>{block.label}</legend>
              <FieldRun form={form} fields={block.fields} prefix={block.key} />
            </fieldset>
          ) : (
            <ZoneRegion
              form={form}
              zone={block}
              content={zones[block.id] ?? block.slots.content}
              produces={produces[block.id] ?? block.produces}
              onContent={onContent}
            />
          )

        // Zone content is produced and carries no reveal of its own, so a nested
        // run renders directly.
        if (draftless || !block.reveal) return <Reveal key={index}>{body}</Reveal>

        return (
          <Gate
            key={index}
            form={form}
            condition={block.reveal}
            {...(block.revealNegated === undefined ? {} : { negated: block.revealNegated })}
          >
            {body}
          </Gate>
        )
      })}
    </>
  )
}

function Reveal({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

/**
 * The whole of client-side conditionality. Subscribes to the draft, evaluates
 * the condition, and renders or does not. No request, no server involvement.
 */
function Gate({
  form,
  condition,
  negated,
  children,
}: {
  form: AnyForm
  condition: Condition
  negated?: boolean
  children: React.ReactNode
}) {
  return (
    <form.Subscribe selector={(state: DraftState) => isRevealed(state.values, condition, negated)}>
      {(revealed: boolean) => <GateBody revealed={revealed}>{children}</GateBody>}
    </form.Subscribe>
  )
}

/**
 * Shows or hides, and never touches the values.
 *
 * A hidden field's value is still a good value — an address is a valid address
 * whether or not the parcel is being shipped today — so hiding keeps it, showing
 * it again brings it back, and it is submitted either way. Deciding what a filled
 * address means alongside `shipPackage: false` is the action's business.
 *
 * This is the opposite of what a zone does with what it produced, and for a
 * reason: when the country changes, the old state is not hidden, it is wrong.
 */
function GateBody({ revealed, children }: { revealed: boolean; children: React.ReactNode }) {
  return revealed ? <>{children}</> : null
}

// ---------------------------------------------------------------------------
// Form
// ---------------------------------------------------------------------------

export function FormRenderer({ node }: { node: FormNode }) {
  const seeded = useState(() => seedZones(node))[0]
  const [zones, setZones] = useState<ZoneContent>(seeded.content)
  const [produces, setProduces] = useState<ZoneProduces>(seeded.produces)
  const [submitted, setSubmitted] = useState<unknown>(null)

  const onContent = useCallback((id: string, next: FormBlock[], nextProduces: string[]) => {
    setZones((current) => ({ ...current, [id]: next }))
    setProduces((current) => ({ ...current, [id]: nextProduces }))
  }, [])

  const form = useForm({
    defaultValues: node.initial,
    onSubmit: async ({ value }) => {
      // No projection. Anything off screen was already deleted from the store,
      // so the store is the payload.
      const response = await fetch('/api/orders/place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value),
      }).then((r) => r.json())
      setSubmitted(response.received)
    },
  })

  const draft = useStore(form.store, (state: DraftState) => state.values)

  return (
    <div className="wrap">
      <header>
        <h1>{node.title}</h1>
        {node.description ? <p className="muted">{node.description}</p> : null}
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
      >
        <Blocks
          form={form}
          blocks={blocksOf(node)}
          zones={zones}
          produces={produces}
          onContent={onContent}
        />
      </form>

      <aside>
        <h3>Store — and the payload, they are the same thing now</h3>
        <pre>{JSON.stringify(draft, null, 2)}</pre>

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
