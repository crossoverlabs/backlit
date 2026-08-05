/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, HasField, RefField } from '@backlit/contract'

import { remapLookedUpRef } from './utils.ts'
import { E_MISSING_FIELD_REMAPPER } from './errors.ts'
import type { Remapper, ReportDefect } from './types.ts'

/**
 * The keys a relation's value must supply, the union over everything the
 * field declared — both hints usually exist together, and each contributes
 * what it reads: the display text for every context, a link target's
 * `argsKeys` to build its address, and a lookup target's pick keys so a
 * record seeding a picker carries what taking it writes ([[0099]]). A
 * lookup's fill keys are not here on purpose: fills happen on selection,
 * never on a form opening over values its siblings already hold.
 */
function neededKeys(field: RefField | HasField): string[] {
  const keys = new Set([field.displayKey])

  // The display hint is a link on both relation kinds.
  if (field.displayHint !== undefined) {
    for (const key of field.displayHint.argsKeys) {
      keys.add(key)
    }
  }

  const inputHint = 'inputHint' in field ? field.inputHint : undefined

  // A has in a form shows as links, so its input hint reads like a display one.
  if (inputHint?.kind === 'link') {
    for (const key of inputHint.argsKeys) {
      keys.add(key)
    }
  }

  // A ref edited through a picker: the pick's material rides beside the display.
  if (inputHint?.kind === 'lookup') {
    keys.add(inputHint.pick)
  }

  return [...keys]
}

/**
 * Remaps one related value — ready display text, or the related record
 * trimmed to the keys the field declares ([[0095]]).
 *
 * A scalar is accepted as the display text itself, but only when no target
 * needs keys off a record: a link cannot be built from text, so a scalar
 * under a field with a link target is refused. A record missing a needed key
 * is refused whole — a link to nowhere is worse than an empty value, and the
 * defect says why.
 */
function remapRelated(value: unknown, field: RefField | HasField, report: ReportDefect): unknown {
  const keys = neededKeys(field)
  const linked =
    field.displayHint !== undefined ||
    ('inputHint' in field && field.inputHint !== undefined && field.inputHint.kind === 'link')

  if (typeof value === 'string') {
    return linked ? report('a link needs the related record, got display text') : value
  }

  if (typeof value === 'number' || typeof value === 'bigint') {
    return linked ? report('a link needs the related record, got display text') : String(value)
  }

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return report(`expected a related record, got ${typeof value}`)
  }

  const record = value as Record<string, unknown>
  const trimmed: Record<string, unknown> = {}

  for (const key of keys) {
    if (!(key in record)) {
      return report(`related record is missing "${key}"`)
    }
    trimmed[key] = record[key]
  }

  return trimmed
}

/**
 * Remaps a relation's value, one or many. Members of a set are judged one by
 * one, and one bad member refuses the set — half a list of links is a list
 * that lies about what exists.
 */
function remapRelation(value: unknown, field: RefField | HasField, report: ReportDefect): unknown {
  if (value === null || value === undefined) {
    return null
  }

  if (field.cardinality === 'many' || field.kind === 'has') {
    if (!Array.isArray(value)) {
      return report(`expected an array of related records, got ${typeof value}`)
    }

    const members: unknown[] = []

    for (const member of value) {
      const remapped = remapRelated(member, field, report)
      if (remapped === undefined) {
        return undefined
      }
      members.push(remapped)
    }

    return members
  }

  return remapRelated(value, field, report)
}

/**
 * The default remapper for every built-in field kind.
 *
 * Each entry takes whatever the adapter handed back and returns what the
 * protocol expects for that kind. `null` and `undefined` both come back as
 * `null`, since an empty value is data rather than a mistake. Anything that
 * cannot be remapped goes to `report`, which reports it and returns
 * `undefined` so the key is left off the row.
 *
 * `group` is the one that reads differently. It is handed the whole record
 * rather than a value at its own name, because its children are what read from
 * the record, and it assembles them into the object that travels under its
 * name. It remaps those children with the entries below, so an override passed
 * to a single block does not reach inside a group — `registerRemapper` is the
 * one that does, since it replaces the remapping everything shares.
 */
export const defaultRemapper: Remapper = {
  text(value, _field, report) {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'string') {
      return value
    }

    if (typeof value === 'number') {
      return Number.isFinite(value)
        ? String(value)
        : report('expected a string, got a non-finite number')
    }

    if (typeof value === 'bigint') {
      return String(value)
    }

    return report(`expected a string, got ${typeof value}`)
  },

  number(value, _field, report) {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : report('expected a finite number')
    }

    if (typeof value === 'bigint') {
      const widened = Number(value)
      return Number.isSafeInteger(widened)
        ? widened
        : report('bigint is outside the safe integer range')
    }

    if (typeof value === 'string') {
      const trimmed = value.trim()

      if (trimmed === '') {
        return report('expected a number, got an empty string')
      }

      const parsed = Number(trimmed)
      return Number.isFinite(parsed)
        ? parsed
        : report(`expected a number, got ${JSON.stringify(value)}`)
    }

    return report(`expected a number, got ${typeof value}`)
  },

  boolean(value, _field, report) {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'boolean') {
      return value
    }

    if (value === 0 || value === 1) {
      return value === 1
    }

    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase()

      if (normalized === 'true' || normalized === '1') {
        return true
      }

      if (normalized === 'false' || normalized === '0') {
        return false
      }
    }

    return report(`expected a boolean, got ${JSON.stringify(value)}`)
  },

  date(value, _field, report) {
    if (value === null || value === undefined) {
      return null
    }

    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? report('got an invalid Date') : value.toISOString()
    }

    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        return report('expected an epoch timestamp, got a non-finite number')
      }

      const fromEpoch = new Date(value)
      return Number.isNaN(fromEpoch.getTime())
        ? report('epoch timestamp is out of range')
        : fromEpoch.toISOString()
    }

    if (typeof value === 'string') {
      const parsed = new Date(value)
      return Number.isNaN(parsed.getTime())
        ? report(`expected a parseable date, got ${JSON.stringify(value)}`)
        : parsed.toISOString()
    }

    return report(`expected a date, got ${typeof value}`)
  },

  enum(value, field, report) {
    if (value === null || value === undefined) {
      return null
    }

    if (field.cardinality === 'many') {
      if (!Array.isArray(value)) {
        return report(`expected an array of enum values, got ${typeof value}`)
      }

      const members: string[] = []

      for (const member of value) {
        const candidate =
          typeof member === 'string'
            ? member
            : typeof member === 'number'
              ? String(member)
              : undefined

        if (candidate === undefined || !field.options.some((o) => o.value === candidate)) {
          return report(`${JSON.stringify(member)} is not one of the allowed options`)
        }

        members.push(candidate)
      }

      return members
    }

    const candidate =
      typeof value === 'string' ? value : typeof value === 'number' ? String(value) : undefined

    if (candidate === undefined || !field.options.some((o) => o.value === candidate)) {
      return report(`${JSON.stringify(value)} is not one of the allowed options`)
    }

    return candidate
  },

  ref(value, field, report) {
    return remapRelation(value, field, report)
  },

  has(value, field, report) {
    return remapRelation(value, field, report)
  },

  group(value, field, report) {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value !== 'object' || Array.isArray(value)) {
      return report(`expected a record to read the grouped fields from, got ${typeof value}`)
    }

    return remapData(field.fields, value as Record<string, unknown>, (member, _raw, reason) =>
      report(`"${member.name}": ${reason}`)
    )
  },
}

/**
 * The kinds that remap differently when the value is a form input's
 * ([[0084]], [[0099]]). A form's value is what submits, so a ref edited
 * through a picker opens from a selected option — the record split into
 * `{ value, label }`, or the store's own scalar as it is — where a display
 * context reads the trimmed record. A kind with no entry here remaps the
 * same in both flavours, and `registerRemapper` takes an `input` entry to
 * add one.
 */
export const formRemappers: Partial<Remapper> = {
  ref(value, field, report) {
    return field.inputHint?.kind === 'lookup'
      ? remapLookedUpRef(value, field, field.inputHint, report)
      : remapRelation(value, field, report)
  },
}

/**
 * Changes how a field kind is remapped everywhere.
 *
 * Use it for quirks of the data source rather than of one block — an adapter
 * that returns epoch seconds, or `'Y'` and `'N'` for booleans — so every block
 * gets the fix without repeating `useRemapper`. It works for built-in kinds and
 * for kinds a host added, and `useRemapper` still overrides it on one block.
 *
 * A remapper remaps and never formats ([[0084]]). What it returns is the
 * kind's canonical wire value — `1234.5`, never `"$1,234"` — because the same
 * value a datalist displays is what seeds an edit form's controls, so a
 * formatting remapper registered here would put its formatting inside every
 * input and then inside every payload. Presentation is the renderer's,
 * made at paint from the hints on the field.
 *
 * A kind that was added to `Fields` but never registered here throws when a
 * value of that kind is remapped, which is what catches the gap.
 *
 * A plain function remaps the kind the same everywhere. A kind whose form
 * value differs from its displayed one — the way a looked-up ref's does —
 * registers the split instead: `display` is the everywhere entry, `input`
 * the one a form's initial values run through ([[0099]]).
 */
export function registerRemapper<Kind extends Field['kind']>(
  kind: Kind,
  remap: Remapper[Kind] | { display?: Remapper[Kind]; input?: Remapper[Kind] }
): void {
  if (typeof remap === 'function') {
    ;(defaultRemapper as Record<string, unknown>)[kind] = remap
    delete (formRemappers as Record<string, unknown>)[kind]
    return
  }

  if (remap.display !== undefined) {
    ;(defaultRemapper as Record<string, unknown>)[kind] = remap.display
  }

  if (remap.input !== undefined) {
    ;(formRemappers as Record<string, unknown>)[kind] = remap.input
  }
}

/**
 * Remaps one value against its field, and is the whole of remapping. Given a
 * field and a raw value it returns what should be sent, or `undefined` when the
 * value was reported through `report`.
 *
 * It assumes nothing about where the value came from or what the caller does
 * with the result. A field kind with no remapper registered throws, since that
 * is a gap in the setup rather than bad data.
 */
export function remapField(
  field: Field,
  value: unknown,
  report: ReportDefect,
  remappers: Remapper = defaultRemapper
): unknown {
  const remap = remappers[field.kind] as
    ((value: unknown, field: Field, report: ReportDefect) => unknown) | undefined

  if (typeof remap !== 'function') {
    throw new E_MISSING_FIELD_REMAPPER([field.kind, field.name])
  }

  return remap(value, field, report)
}

/**
 * Remaps a form's input values against the fields it shows — the same
 * remapping as `remapData`, read the way a form's data is shaped rather than
 * the way a record is ([[0084]]). The object mirrors the payload, and it
 * differs from a record on three rules:
 *
 * - It is legitimately partial. A create form opens with almost nothing, so a
 *   key that is absent is skipped rather than reported.
 * - A group is read at its own name, not from the record whole. A group
 *   submits nested, so its children already sit inside the object at its name
 *   and are remapped there.
 * - A key with no declared field passes through untouched. It is payload
 *   rather than display — a server-injected default that never renders — so
 *   there is no field kind to remap it toward.
 *
 * A value that cannot be remapped is reported and left off, same as a record.
 */
export function remapFormInput(
  fields: Field[],
  input: Record<string, unknown>,
  onDefect: (field: Field, value: unknown, reason: string) => void,
  remappers: Remapper = defaultRemapper
): Record<string, unknown> {
  const remapped: Record<string, unknown> = { ...input }

  for (const field of fields) {
    if (!Object.hasOwn(input, field.name)) {
      continue
    }

    const raw = input[field.name]

    if (field.kind === 'group') {
      if (raw === null || raw === undefined) {
        remapped[field.name] = null
        continue
      }

      if (typeof raw !== 'object' || Array.isArray(raw)) {
        onDefect(field, raw, `expected an object at the group's name, got ${typeof raw}`)
        delete remapped[field.name]
        continue
      }

      remapped[field.name] = remapFormInput(
        field.fields,
        raw as Record<string, unknown>,
        onDefect,
        remappers
      )
      continue
    }

    const value = remapField(
      field,
      raw,
      (reason) => {
        onDefect(field, raw, reason)
        return undefined
      },
      remappers
    )

    if (value === undefined) {
      delete remapped[field.name]
    } else {
      remapped[field.name] = value
    }
  }

  return remapped
}

/**
 * Remaps a whole record against the fields that describe it, and is what any
 * block holding fields and data runs at emit. A table runs it once per row, a
 * datalist once for its record, and a group once for its children.
 *
 * Only the declared fields are read, so anything else on the record is ignored.
 * Two things count as a defect, and both leave the key off rather than failing
 * the block: a field missing from the record, and a value that could not be
 * remapped.
 *
 * A group is the one field not read at its own name, since its children are
 * what read from the record. It is handed the record whole and returns the
 * object that travels under its name. That rule lives here so there is one
 * copy of it.
 *
 * `onDefect` is given the field a defect came from, so a caller reports as much
 * about it as it has somewhere to put.
 */
export function remapData(
  fields: Field[],
  record: Record<string, unknown>,
  onDefect: (field: Field, value: unknown, reason: string) => void,
  remappers: Remapper = defaultRemapper
): Record<string, unknown> {
  const remapped: Record<string, unknown> = {}

  for (const field of fields) {
    const grouped = field.kind === 'group'

    if (!grouped && !Object.hasOwn(record, field.name)) {
      onDefect(field, undefined, 'the field is missing from the record')
      continue
    }

    const raw = grouped ? record : record[field.name]
    const value = remapField(
      field,
      raw,
      (reason) => {
        onDefect(field, raw, reason)
        return undefined
      },
      remappers
    )

    if (value !== undefined) {
      remapped[field.name] = value
    }
  }

  return remapped
}
