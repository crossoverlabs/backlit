import { SERVER_RULES } from './rules.js'
import { BACKLIT_JS_PLUGIN, CATEGORIES_OFF, IGNORE_PATTERNS, build } from './shared.js'

/**
 * The oxlint preset for a server package, or for `protocol`. It lints `.ts`
 * files only, as the old ESLint config did. It adds the rules of the package
 * that `name` gives.
 *
 * @example
 * ```ts
 * // oxlint.config.ts
 * import { serverPreset } from '@usebacklit/oxlint-config/server'
 *
 * export default serverPreset('sdk')
 * ```
 */
export function serverPreset(name, overrides = {}) {
  return build(
    {
      categories: CATEGORIES_OFF,
      plugins: ['eslint', 'typescript', 'unicorn'],
      jsPlugins: [BACKLIT_JS_PLUGIN],
      ignorePatterns: [...IGNORE_PATTERNS, '**/*.tsx'],
      rules: SERVER_RULES,
    },
    name,
    overrides
  )
}
