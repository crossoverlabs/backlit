import globals from 'globals'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import eslintReact from '@eslint-react/eslint-plugin'

import { GLOBAL_IGNORE_LIST, PLUGINS_LIST, RULES_LIST } from './server.js'

/**
 * The strict React config. Its type-aware rules need type information, so
 * `configClient` turns on the project service of the parser. Each package
 * sets `tsconfigRootDir`, and its tsconfig must include every linted file.
 */
const reactPreset = eslintReact.configs['strict-type-checked']

/**
 * Default list of files to include. Extends the server list with TSX,
 * which would otherwise go unlinted entirely.
 */
export const CLIENT_INCLUDE_LIST = ['**/*.ts', '**/*.tsx']

/**
 * List of test files. Some type-aware rules report false findings in tests.
 */
export const CLIENT_TESTS_LIST = ['tests/**']

/**
 * Default set of plugins to apply to the config
 */
export const CLIENT_PLUGINS_LIST = {
  ...PLUGINS_LIST,
  ...reactPreset.plugins,
  'react-hooks': reactHooks,
}

/**
 * The React team's preset, including the React Compiler rules
 * (purity, immutability, refs, set-state-in-effect, and friends).
 */
const hooksPreset = reactHooks.configs.recommended

/**
 * Both plugins implement most of the same rules under matching names
 * (@eslint-react/purity vs react-hooks/purity, and so on). Left alone they
 * would report every violation twice, so @eslint-react's twin is switched off
 * wherever the React team ships its own version.
 *
 * Derived rather than hard-coded: a fixed list would silently start
 * double-reporting as soon as either plugin adds a rule.
 */
const SUPERSEDED_BY_REACT_HOOKS = Object.fromEntries(
  Object.keys(hooksPreset.rules)
    .map((rule) => `@eslint-react/${rule.split('/').pop()}`)
    .filter((rule) => rule in reactPreset.rules)
    .map((rule) => [rule, 'off'])
)

/**
 * The rules of the strict type-checked preset of typescript-eslint. The
 * repository rules come after these rules, so a repository rule has priority.
 */
const TYPE_CHECKED_RULES = Object.assign(
  {},
  ...tseslint.configs.strictTypeChecked.map((config) => config.rules ?? {})
)

/**
 * Default list of rules to apply
 */
export const CLIENT_RULES_LIST = {
  ...TYPE_CHECKED_RULES,
  ...RULES_LIST,
  ...reactPreset.rules,
  ...SUPERSEDED_BY_REACT_HOOKS,
  ...hooksPreset.rules,

  /**
   * An effect that only calculates state from props or state causes one
   * extra render. Calculate the value during render.
   */
  'react-hooks/no-deriving-state-in-effects': 'error',

  /**
   * A one-line arrow function such as `() => setOpen(true)` is correct
   * React code. The rule still reports other uses of a void result.
   */
  '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],

  /**
   * A number or a boolean gives correct text in a template string. The rule
   * still reports `undefined`, `null`, and objects.
   */
  '@typescript-eslint/restrict-template-expressions': [
    'error',
    { allowNumber: true, allowBoolean: true },
  ],
}

/**
 * Configures ESLint to use an opinionated config tailored for
 * a React codebase.
 *
 * You may pass additional config blocks as multiple
 * arguments to this function.
 *
 * @example
 * ```js
 * configClient()
 *
 * configClient({
 *   files: CLIENT_INCLUDE_LIST,
 *   rules: {
 *   }
 * })
 * ```
 */
export function configClient(...configBlocksToMerge) {
  return tseslint.config(
    { ignores: GLOBAL_IGNORE_LIST },
    tseslint.configs.base,
    { name: 'Plugins list', plugins: CLIENT_PLUGINS_LIST },
    {
      name: 'Client defaults',
      files: CLIENT_INCLUDE_LIST,
      languageOptions: {
        globals: globals.browser,
        parserOptions: { projectService: true },
      },
      settings: reactPreset.settings,
      rules: CLIENT_RULES_LIST,
    },
    {
      /**
       * `expect(client.getView)` reads a mock and does not call it, so
       * `unbound-method` reports a false finding.
       */
      name: 'Client tests',
      files: CLIENT_TESTS_LIST,
      rules: {
        '@typescript-eslint/unbound-method': 'off',
      },
    },
    ...configBlocksToMerge
  )
}
