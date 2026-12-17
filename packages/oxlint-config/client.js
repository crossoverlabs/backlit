import { CLIENT_RULES, SERVER_RULES } from './rules.js'
import { CATEGORIES_OFF, CLIENT_JS_PLUGINS, IGNORE_PATTERNS, build } from './shared.js'

/**
 * Apply the React rules and the rules for the named package to TypeScript
 * and TSX files. Type-aware rules require `oxlint-tsgolint` and a
 * `tsconfig.json` that includes each file.
 *
 * @example
 * ```ts
 * // oxlint.config.ts
 * import { clientPreset } from '@usebacklit/oxlint-config/client'
 *
 * export default clientPreset('ui')
 * ```
 */
export function clientPreset(name, overrides = {}) {
  return build(
    {
      categories: CATEGORIES_OFF,
      plugins: ['eslint', 'typescript', 'unicorn', 'react', 'vitest'],
      jsPlugins: CLIENT_JS_PLUGINS,
      settings: {
        'react-x': { version: 'detect', importSource: 'react', polymorphicPropName: 'as' },
      },
      options: { typeAware: true },
      env: { browser: true },
      ignorePatterns: IGNORE_PATTERNS,
      rules: { ...SERVER_RULES, ...CLIENT_RULES },
      overrides: [
        {
          /**
           * `expect(client.getView)` reads a mock and does not call it, so
           * `unbound-method` reports a false finding.
           */
          files: ['tests/**'],
          rules: { 'typescript/unbound-method': 'off' },
        },
      ],
    },
    name,
    overrides
  )
}
