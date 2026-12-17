import { SERVER_RULES } from './rules.js'
import { BACKLIT_JS_PLUGIN, CATEGORIES_OFF, IGNORE_PATTERNS, build } from './shared.js'

/**
 * Apply the server rules and the rules for the named package to TypeScript
 * files. This preset excludes TSX files.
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
