/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '@backlit/contract'

import { E_MISSING_FIELD_REMAPPER } from './errors.ts'
import type { OnDefect, Remapper } from './types.ts'

/**
 * The default conversion for every built-in field kind.
 *
 * Each one takes whatever the adapter handed back and returns what the protocol
 * expects for that kind. `null` and `undefined` both come back as `null`, since
 * an empty value is data rather than a mistake. Anything that cannot be
 * converted goes to `onDefect`, which reports it and returns `undefined` so the
 * key is left off the row.
 *
 * `group` is the one that reads differently. It is handed the whole record
 * rather than a value at its own key, because its children are what read from
 * the record, and it assembles them into the object that travels under its key.
 * It converts those children with the conversions below, so an override passed
 * to a single block does not reach inside a group — `registerRemapper` is the
 * one that does, since it replaces the conversion everything shares.
 */
export const fieldsRemappers: Remapper = {
  text(value, _field, onDefect) {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'string') {
      return value
    }

    if (typeof value === 'number') {
      return Number.isFinite(value)
        ? String(value)
        : onDefect('expected a string, got a non-finite number')
    }

    if (typeof value === 'bigint') {
      return String(value)
    }

    return onDefect(`expected a string, got ${typeof value}`)
  },

  number(value, _field, onDefect) {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : onDefect('expected a finite number')
    }

    if (typeof value === 'bigint') {
      const widened = Number(value)
      return Number.isSafeInteger(widened)
        ? widened
        : onDefect('bigint is outside the safe integer range')
    }

    if (typeof value === 'string') {
      const trimmed = value.trim()

      if (trimmed === '') {
        return onDefect('expected a number, got an empty string')
      }

      const parsed = Number(trimmed)
      return Number.isFinite(parsed)
        ? parsed
        : onDefect(`expected a number, got ${JSON.stringify(value)}`)
    }

    return onDefect(`expected a number, got ${typeof value}`)
  },

  boolean(value, _field, onDefect) {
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

    return onDefect(`expected a boolean, got ${JSON.stringify(value)}`)
  },

  date(value, _field, onDefect) {
    if (value === null || value === undefined) {
      return null
    }

    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? onDefect('got an invalid Date') : value.toISOString()
    }

    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        return onDefect('expected an epoch timestamp, got a non-finite number')
      }

      const fromEpoch = new Date(value)
      return Number.isNaN(fromEpoch.getTime())
        ? onDefect('epoch timestamp is out of range')
        : fromEpoch.toISOString()
    }

    if (typeof value === 'string') {
      const parsed = new Date(value)
      return Number.isNaN(parsed.getTime())
        ? onDefect(`expected a parseable date, got ${JSON.stringify(value)}`)
        : parsed.toISOString()
    }

    return onDefect(`expected a date, got ${typeof value}`)
  },

  enum(value, field, onDefect) {
    if (value === null || value === undefined) {
      return null
    }

    if (field.cardinality === 'many') {
      if (!Array.isArray(value)) {
        return onDefect(`expected an array of enum values, got ${typeof value}`)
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
          return onDefect(`${JSON.stringify(member)} is not one of the allowed options`)
        }

        members.push(candidate)
      }

      return members
    }

    const candidate =
      typeof value === 'string' ? value : typeof value === 'number' ? String(value) : undefined

    if (candidate === undefined || !field.options.some((o) => o.value === candidate)) {
      return onDefect(`${JSON.stringify(value)} is not one of the allowed options`)
    }

    return candidate
  },

  ref(value, field, onDefect) {
    if (value === null || value === undefined) {
      return null
    }

    const { displayKey, linkIdentifier } = field.target

    if (field.cardinality === 'many') {
      if (!Array.isArray(value)) {
        return onDefect(`expected an array of related records, got ${typeof value}`)
      }

      const records: Record<string, unknown>[] = []

      for (const member of value) {
        if (typeof member !== 'object' || member === null || Array.isArray(member)) {
          return onDefect('expected a related record object')
        }

        const record = member as Record<string, unknown>

        if (!(displayKey in record) || !(linkIdentifier in record)) {
          return onDefect(`related record is missing "${displayKey}" or "${linkIdentifier}"`)
        }

        records.push(record)
      }

      return records
    }

    if (typeof value !== 'object' || Array.isArray(value)) {
      return onDefect(`expected a related record object, got ${typeof value}`)
    }

    const record = value as Record<string, unknown>

    if (!(displayKey in record) || !(linkIdentifier in record)) {
      return onDefect(`related record is missing "${displayKey}" or "${linkIdentifier}"`)
    }

    return record
  },

  has(value, field, onDefect) {
    if (value === null || value === undefined) {
      return null
    }

    const { displayKey, linkIdentifier } = field.target

    if (field.cardinality === 'many') {
      if (!Array.isArray(value)) {
        return onDefect(`expected an array of related records, got ${typeof value}`)
      }

      const records: Record<string, unknown>[] = []

      for (const member of value) {
        if (typeof member !== 'object' || member === null || Array.isArray(member)) {
          return onDefect('expected a related record object')
        }

        const record = member as Record<string, unknown>

        if (!(displayKey in record) || !(linkIdentifier in record)) {
          return onDefect(`related record is missing "${displayKey}" or "${linkIdentifier}"`)
        }

        records.push(record)
      }

      return records
    }

    if (typeof value !== 'object' || Array.isArray(value)) {
      return onDefect(`expected a related record object, got ${typeof value}`)
    }

    const record = value as Record<string, unknown>

    if (!(displayKey in record) || !(linkIdentifier in record)) {
      return onDefect(`related record is missing "${displayKey}" or "${linkIdentifier}"`)
    }

    return record
  },

  group(value, field, onDefect) {
    if (value === null || value === undefined) {
      return null
    }

    if (typeof value !== 'object' || Array.isArray(value)) {
      return onDefect(`expected a record to read the grouped fields from, got ${typeof value}`)
    }

    return remapData(field.fields, value as Record<string, unknown>, (member, _raw, reason) =>
      onDefect(`"${member.key}": ${reason}`)
    )
  },
}

/**
 * Changes how a field kind is converted everywhere.
 *
 * Use it for quirks of the data source rather than of one table — an adapter
 * that returns epoch seconds, or `'Y'` and `'N'` for booleans — so every table
 * gets the fix without repeating `useRemapper`. It works for built-in kinds and
 * for kinds a host added, and `useRemapper` still overrides it on one table.
 *
 * A remapper normalises and never formats ([[0084]]). What it returns is the
 * kind's canonical wire value — `1234.5`, never `"$1,234"` — because the same
 * value a datalist displays is what seeds an edit form's controls, so a
 * formatting remapper registered here would put its formatting inside every
 * input and then inside every submission. Presentation is the renderer's,
 * made at paint from the hints on the field.
 *
 * A kind that was added to `Fields` but never registered here throws when a
 * value of that kind is converted, which is what catches the gap.
 */
export function registerRemapper<Kind extends Field['kind']>(
  kind: Kind,
  coerce: Remapper[Kind]
): void {
  ;(fieldsRemappers as Record<string, unknown>)[kind] = coerce
}

/**
 * Converts one value against its field, and is the whole of conversion. Given a
 * field and a raw value it returns what should be sent, or `undefined` when the
 * value was reported through `onDefect`.
 *
 * It assumes nothing about where the value came from or what the caller does
 * with the result. A field kind with no conversion registered throws, since that
 * is a gap in the setup rather than bad data.
 */
export function coerceField(
  field: Field,
  value: unknown,
  onDefect: OnDefect,
  remappers: Remapper = fieldsRemappers
): unknown {
  const coerce = remappers[field.kind] as
    ((value: unknown, field: Field, onDefect: OnDefect) => unknown) | undefined

  if (typeof coerce !== 'function') {
    throw new E_MISSING_FIELD_REMAPPER([field.kind, field.key])
  }

  return coerce(value, field, onDefect)
}

/**
 * Converts a form's input values against the fields it shows — the same
 * conversions as `remapData`, read the way a form's data is shaped rather than
 * the way a record is ([[0084]]). The object mirrors the submission, and it
 * differs from a record on three rules:
 *
 * - It is legitimately partial. A create form opens with almost nothing, so a
 *   key that is absent is skipped rather than reported.
 * - A group is read at its own key, not from the record whole. A group
 *   submits nested, so its children already sit inside the object at its key
 *   and are converted there.
 * - A key with no declared field passes through untouched. It is payload
 *   rather than display — a server-injected default that never renders — so
 *   there is no field kind to coerce it toward.
 *
 * A value that cannot be converted is reported and left off, same as a record.
 */
export function remapFormInput(
  fields: Field[],
  input: Record<string, unknown>,
  onDefect: (field: Field, value: unknown, reason: string) => void,
  remappers: Remapper = fieldsRemappers
): Record<string, unknown> {
  const converted: Record<string, unknown> = { ...input }

  for (const field of fields) {
    if (!Object.hasOwn(input, field.key)) {
      continue
    }

    const raw = input[field.key]

    if (field.kind === 'group') {
      if (raw === null || raw === undefined) {
        converted[field.key] = null
        continue
      }

      if (typeof raw !== 'object' || Array.isArray(raw)) {
        onDefect(field, raw, `expected an object at the group's key, got ${typeof raw}`)
        delete converted[field.key]
        continue
      }

      converted[field.key] = remapFormInput(
        field.fields,
        raw as Record<string, unknown>,
        onDefect,
        remappers
      )
      continue
    }

    const value = coerceField(
      field,
      raw,
      (reason) => {
        onDefect(field, raw, reason)
        return undefined
      },
      remappers
    )

    if (value === undefined) {
      delete converted[field.key]
    } else {
      converted[field.key] = value
    }
  }

  return converted
}

/**
 * Converts a whole record against the fields that describe it, and is what any
 * block holding fields and data runs at emit. A table runs it once per row, a
 * datalist once for its record, and a group once for its children.
 *
 * Only the declared fields are read, so anything else on the record is ignored.
 * Two things count as a defect, and both leave the key off rather than failing
 * the block: a field missing from the record, and a value that could not be
 * converted.
 *
 * A group is the one field not read at its own key, since its children are what
 * read from the record. It is handed the record whole and returns the object
 * that travels under its key. That rule lives here so there is one copy of it.
 *
 * `onDefect` is given the field a defect came from, so a caller reports as much
 * about it as it has somewhere to put.
 */
export function remapData(
  fields: Field[],
  record: Record<string, unknown>,
  onDefect: (field: Field, value: unknown, reason: string) => void,
  remappers: Remapper = fieldsRemappers
): Record<string, unknown> {
  const converted: Record<string, unknown> = {}

  for (const field of fields) {
    const grouped = field.kind === 'group'

    if (!grouped && !Object.hasOwn(record, field.key)) {
      onDefect(field, undefined, 'the field is missing from the record')
      continue
    }

    const raw = grouped ? record : record[field.key]
    const value = coerceField(
      field,
      raw,
      (reason) => {
        onDefect(field, raw, reason)
        return undefined
      },
      remappers
    )

    if (value !== undefined) {
      converted[field.key] = value
    }
  }

  return converted
}
