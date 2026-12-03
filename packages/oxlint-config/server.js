import { SERVER_RULES } from './rules.js'
import { CATEGORIES_OFF, IGNORE_PATTERNS, merge } from './shared.js'

/**
 * The oxlint preset for a server package. It lints `.ts` files only, as the
 * old ESLint config did.
 *
 * @example
 * ```ts
 * // oxlint.config.ts
 * import { serverPreset } from '@backlit/oxlint-config/server'
 *
 * export default serverPreset()
 * ```
 */
export function serverPreset(overrides = {}) {
  return merge(
    {
      categories: CATEGORIES_OFF,
      plugins: ['eslint', 'typescript', 'unicorn'],
      ignorePatterns: [...IGNORE_PATTERNS, '**/*.tsx'],
      rules: SERVER_RULES,
    },
    overrides
  )
}
