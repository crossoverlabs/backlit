import { builtinRemappers, remappers } from '@backlit/sdk'

/** The database driver returns booleans as "t" or "f". */
const STORED_BOOLEANS: Record<string, boolean> = { t: true, f: false }

/** Normalizes "t" and "f" to booleans, and leaves all other values for the built-in remapper. */
function fromDriver(value: unknown): unknown {
  return typeof value === 'string' ? (STORED_BOOLEANS[value] ?? value) : value
}

remappers.registerRemappers('summary', {
  boolean: (value, ...rest) => builtinRemappers.summary.boolean(fromDriver(value), ...rest),
})

remappers.registerRemappers('detail', {
  boolean: (value, ...rest) => builtinRemappers.detail.boolean(fromDriver(value), ...rest),
})

remappers.registerRemappers('input', {
  boolean: (value, ...rest) => builtinRemappers.input.boolean(fromDriver(value), ...rest),
})
