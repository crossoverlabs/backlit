/*
 * THROWAWAY PROTOTYPE — the React Hook Form version.
 *
 * This revision consumes the structured condition grammar at every level:
 * section, panel, run of fields, one field — reveal and enable both.
 *
 * `shouldUnregister` is now `false`, reversed from the last revision: a
 * concealed block unmounts, its values stay in the draft to keep feeding
 * conditions, and what a hidden field must NOT do — submit — is handled by
 * projecting the payload through the same condition evaluation at submit
 * time. Stale zone values are dropped by `produces` bookkeeping instead.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { Control, UseFormRegister, UseFormSetValue } from 'react-hook-form'

import { isMet, nestPaths, projectSubmittable, visibleData } from '../paths.ts'
import type {
  Condition,
  DatalistNode,
  Field,
  FormBlock,
  FormContent,
  FormNode,
  FormRepeaterNode,
  FormZoneNode,
} from '../../protocol.ts'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Draft = Record<string, any>
/* eslint-enable @typescript-eslint/no-explicit-any */

type ZoneContent = Record<string, FormBlock[]>

type Wiring = {
  register: UseFormRegister<Draft>
  setValue: UseFormSetValue<Draft>
  control: Control<Draft>
  /** Evaluates a condition against the visible data of the current render. */
  judge: (condition: Condition, scope?: string) => boolean
}

// ---------------------------------------------------------------------------
// Conditions
// ---------------------------------------------------------------------------

/**
 * The gate every conditioned thing renders through. `judge` evaluates against
 * the visible data — the masked bag — so a concealed controller takes its
 * dependents down with it. Concealed unmounts; the store keeps the value as
 * memory only. Disabled renders greyed inside a disabled fieldset.
 *
 * The whole tree re-renders on every draft change (the form watches all
 * values), so a gate needs no subscription of its own here. The real client
 * subscribes each gate to the transitive closure of its condition's paths,
 * which is computable statically because the dependency graph is acyclic.
 */
function Gate({
  wiring,
  reveal,
  enable,
  scope,
  children,
}: {
  wiring: Wiring
  reveal?: Condition
  enable?: Condition
  scope?: string
  children: React.ReactNode
}) {
  if (reveal && !wiring.judge(reveal, scope)) return null
  if (enable && !wiring.judge(enable, scope)) {
    return (
      <fieldset disabled className="disabled-gate">
        {children}
      </fieldset>
    )
  }
  return <>{children}</>
}

// ---------------------------------------------------------------------------
// Fields
// ---------------------------------------------------------------------------

/**
 * One input, registered by its full path. Uncontrolled — RHF holds a ref and
 * the initial value comes from the form's `defaultValues`.
 */
function FieldInput({ wiring, field, prefix }: { wiring: Wiring; field: Field; prefix: string }) {
  const name = prefix ? `${prefix}.${field.key}` : field.key
  const id = `f-${name}`

  if (field.kind === 'hidden') {
    return <input id={id} type="hidden" {...wiring.register(name)} />
  }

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

/**
 * A field with its own conditions renders through the gate; a plain field
 * skips it. `scope` makes a repeater row's field read against the row.
 */
function GatedField({ wiring, field, prefix, scope }: {
  wiring: Wiring
  field: Field
  prefix: string
  scope?: string
}) {
  const input = <FieldInput wiring={wiring} field={field} prefix={prefix} />

  if (!field.reveal && !field.enable) return input
  return (
    <Gate
      wiring={wiring}
      {...(field.reveal ? { reveal: field.reveal } : {})}
      {...(field.enable ? { enable: field.enable } : {})}
      {...(scope === undefined ? {} : { scope })}
    >
      {input}
    </Gate>
  )
}

function FieldRun({
  wiring,
  fields,
  prefix,
  scope,
  rows,
}: {
  wiring: Wiring
  fields: Field[]
  prefix: string
  /** Conditions inside a repeater row read against the row. */
  scope?: string
  rows?: string[][]
}) {
  const paired = new Set((rows ?? []).flat())
  const draw = (field: Field) => (
    <GatedField
      key={field.key}
      wiring={wiring}
      field={field}
      prefix={prefix}
      {...(scope === undefined ? {} : { scope })}
    />
  )

  return (
    <>
      {(rows ?? []).map((row, index) => (
        <div className="row" key={`row-${index}`}>
          {row.map((key) => {
            const field = fields.find((candidate) => candidate.key === key)
            return field ? draw(field) : null
          })}
        </div>
      ))}
      {fields.filter((field) => !paired.has(field.key)).map(draw)}
    </>
  )
}

/** Read-only key/value rows. Never registered, never in the payload. */
function Datalist({ block }: { block: DatalistNode }) {
  return (
    <dl className="datalist">
      {block.fields.map((field) => (
        <div key={field.key}>
          <dt>{field.kind === 'hidden' ? field.key : field.label}</dt>
          <dd>{String(block.data[field.key] ?? '—')}</dd>
        </div>
      ))}
    </dl>
  )
}

// ---------------------------------------------------------------------------
// Repeater
// ---------------------------------------------------------------------------

/**
 * Rows of fields addressed by index. A field's condition inside a row is
 * evaluated against that row — same grammar, the row as the root.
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
            <FieldRun
              wiring={wiring}
              fields={block.fields}
              prefix={`${block.key}.${index}`}
              scope={`${block.key}.${index}`}
            />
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
  /** What the previous answer produced, to drop what the next one does not. */
  const produced = useRef<string[]>(zone.produces)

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

  const body = filled ? JSON.stringify(nestPaths(values)) : ''

  /**
   * Whether the current run of the effect was caused by a change to the
   * zone's needs, as opposed to the first run on mount. Only a change makes
   * the produced values stale — clearing on mount would wipe an edit form's
   * initial values.
   */
  const previousBody = useRef<string | undefined>(undefined)

  const { setValue } = wiring
  useEffect(() => {
    const sequence = ++latest.current
    const changed = previousBody.current !== undefined && previousBody.current !== body
    previousBody.current = body

    /*
     * The cascade-clear rule: the moment a needed path changes, every value
     * this zone produced is invalid, and clears RIGHT AWAY — before the
     * refetch answers. Clearing means setting the field's empty value, not
     * removing the field: the store then pushes the empty value into any
     * input still mounted, so nothing can donate a stale DOM value back.
     * (Removal was the earlier, wrong implementation of this rule.)
     */
    if (changed) {
      for (const path of produced.current) setValue(path, '')
    }

    if (body === '') {
      onContent(zone.id, [])
      setLoading(false)
      if (changed) produced.current = []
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
        produced.current = fresh.produces
        onContent(zone.id, fresh.slots.content)
      })
      .finally(() => {
        if (sequence === latest.current) setLoading(false)
      })
  }, [body, zone.id, onContent, setValue])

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
  blocks: FormContent[]
  zones: ZoneContent
  onContent: (id: string, next: FormBlock[]) => void
}) {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.kind === 'form-submit') {
          return (
            <button className="submit" key={`submit-${index}`} type="submit">
              {block.label}
            </button>
          )
        }

        const body =
          block.kind === 'section' ? (
            <section className="band">
              <h2>{block.title}</h2>
              {block.description ? <p className="muted">{block.description}</p> : null}
              <Blocks
                wiring={wiring}
                blocks={block.slots.content}
                zones={zones}
                onContent={onContent}
              />
            </section>
          ) : block.kind === 'panel' ? (
            <section className="panel">
              <h3>{block.title}</h3>
              {block.description ? <p className="muted">{block.description}</p> : null}
              <Blocks
                wiring={wiring}
                blocks={block.slots.content}
                zones={zones}
                onContent={onContent}
              />
            </section>
          ) : block.kind === 'form-fields' ? (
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

        return block.reveal || block.enable ? (
          <Gate
            key={index}
            wiring={wiring}
            {...(block.reveal ? { reveal: block.reveal } : {})}
            {...(block.enable ? { enable: block.enable } : {})}
          >
            {body}
          </Gate>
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

/** The tree as it stands right now: zone shells swapped for fetched content. */
function withZoneContent(blocks: FormContent[], zones: ZoneContent): FormContent[] {
  return blocks.map((block) => {
    if (block.kind === 'section' || block.kind === 'panel') {
      return {
        ...block,
        slots: { content: withZoneContent(block.slots.content, zones) },
      } as FormContent
    }
    if (block.kind === 'zone') {
      return { ...block, slots: { content: zones[block.id] ?? block.slots.content } }
    }
    return block
  })
}

export function FormRenderer({ node }: { node: FormNode }) {
  const [zones, setZones] = useState<ZoneContent>({})
  const [submitted, setSubmitted] = useState<unknown>(null)

  const { register, setValue, control, handleSubmit, watch } = useForm<Draft>({
    defaultValues: node.initial as Draft,
    // Values survive unmounting, but only as memory for a field's return —
    // logically a concealed value does not exist: conditions and submission
    // both read the visible data.
    shouldUnregister: false,
  })

  const onContent = useCallback((id: string, next: FormBlock[]) => {
    setZones((current) => ({ ...current, [id]: next }))
  }, [])

  const live = watch()
  const effective = withZoneContent(node.slots.content, zones)
  // The one dataset conditions read, recomputed per render.
  const bag = visibleData(effective, live)
  const judge = (condition: Condition, scope?: string) => isMet(condition, bag, scope)
  // The same projection submit runs, kept on screen so the draft/payload
  // difference is visible while interacting.
  const payload = projectSubmittable(effective, live)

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
            body: JSON.stringify(projectSubmittable(effective, values)),
          }).then((r) => r.json())
          setSubmitted(response.received)
        })}
      >
        <Blocks
          wiring={{ register, setValue, control, judge }}
          blocks={node.slots.content}
          zones={zones}
          onContent={onContent}
        />
      </form>

      <aside>
        <h3>Draft — everything the form holds</h3>
        <pre>{JSON.stringify(live, null, 2)}</pre>

        <h3>Payload — what submit sends</h3>
        <pre>{JSON.stringify(payload, null, 2)}</pre>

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
