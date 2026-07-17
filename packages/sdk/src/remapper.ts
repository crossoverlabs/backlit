/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Remapper } from './types.ts'

export const defaultRemapper: Remapper = {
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
}
