import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * A tiny read-only query language over the JSON data files. `from('products')`
 * loads a collection from disk and returns a chainable query: filter with
 * `where`, order with `sort`, window with `limit`/`offset`, project with
 * `select`, and pull results with `all`/`first`/`count`. It is the playground's
 * stand-in for a database — enough to exercise the resolvers against realistic
 * data on disk, without pulling in a real one.
 */

type Row = Record<string, unknown>
type Direction = 'asc' | 'desc'
type Operator = '=' | '!=' | '>' | '>=' | '<' | '<=' | 'in' | 'like'
type Condition = { field: string; op: Operator; value: unknown }

// Collections are read once and memoised: the data is static for the process.
const collections = new Map<string, Row[]>()

function load(collection: string): Row[] {
  const cached = collections.get(collection)
  if (cached) {
    return cached
  }

  const path = fileURLToPath(new URL(`./${collection}.json`, import.meta.url))
  const rows = JSON.parse(readFileSync(path, 'utf8')) as Row[]
  collections.set(collection, rows)
  return rows
}

// Orders two scalars: numbers numerically, everything else by string. ISO date
// strings sort chronologically under a string compare, so dates need no special
// case.
function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b
  }
  return String(a).localeCompare(String(b))
}

function matches(row: Row, { field, op, value }: Condition): boolean {
  const actual = row[field]
  switch (op) {
    case '=':
      return actual === value
    case '!=':
      return actual !== value
    case '>':
      return compare(actual, value) > 0
    case '>=':
      return compare(actual, value) >= 0
    case '<':
      return compare(actual, value) < 0
    case '<=':
      return compare(actual, value) <= 0
    case 'in':
      return Array.isArray(value) && value.includes(actual)
    case 'like':
      return String(actual).toLowerCase().includes(String(value).toLowerCase())
  }
  return false
}

class Query {
  #rows: Row[]
  #conditions: Condition[] = []
  #order: { field: string; dir: Direction } | undefined
  #limit: number | undefined
  #offset = 0
  #projection: string[] | undefined

  constructor(rows: Row[]) {
    this.#rows = rows
  }

  /**
   * Adds a filter. Two forms: `where('status', 'active')` is equality, and
   * `where('price', '>', 50)` names an operator. Conditions are combined with AND.
   */
  where(field: string, ...rest: [unknown] | [Operator, unknown]): this {
    const [op, value] = (rest.length === 1 ? ['=', rest[0]] : rest) as [Operator, unknown]
    this.#conditions.push({ field, op, value })
    return this
  }

  sort(field: string, dir: Direction = 'asc'): this {
    this.#order = { field, dir }
    return this
  }

  limit(count: number): this {
    this.#limit = count
    return this
  }

  offset(count: number): this {
    this.#offset = count
    return this
  }

  select(...fields: string[]): this {
    this.#projection = fields
    return this
  }

  #resolve(): Row[] {
    let rows = this.#rows.filter((row) =>
      this.#conditions.every((condition) => matches(row, condition))
    )

    if (this.#order) {
      const { field, dir } = this.#order
      const sign = dir === 'desc' ? -1 : 1
      rows = [...rows].sort((a, b) => sign * compare(a[field], b[field]))
    }

    const end = this.#limit === undefined ? undefined : this.#offset + this.#limit
    rows = rows.slice(this.#offset, end)

    if (this.#projection) {
      const keys = this.#projection
      rows = rows.map((row) => Object.fromEntries(keys.map((key) => [key, row[key]])))
    }

    return rows
  }

  all(): Row[] {
    return this.#resolve()
  }

  first(): Row | undefined {
    return this.#resolve()[0]
  }

  count(): number {
    return this.#resolve().length
  }
}

export function from(collection: string): Query {
  return new Query(load(collection))
}
