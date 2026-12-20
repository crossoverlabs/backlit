/**
 * The rules of each Backlit package, on top of its preset. `docs/lint-rules.md`
 * at the root of the repository describes each rule. The globs are relative to
 * the package, because oxlint reads them relative to its config file.
 */

/** Match test file suffixes in every subdirectory of `tests/`. */
const TEST_FILES = ['tests/**/*.spec.ts', 'tests/**/*.test.ts', 'tests/**/*.test.tsx']

/** The imports that a test cannot make, for each package. */
const TEST_BANNED_PATHS = [
  'sinon',
  'jest-mock',
  '@jest/globals',
  '@testing-library/react',
  '@testing-library/user-event',
].map((name) => ({
  name,
  message:
    'Use the test tools listed in your package’s `.beacon/docs/server/testing.md` or `.beacon/docs/ui/testing.md`.',
}))

/** The router libraries that `ui-core` gets through a provider. */
const ROUTER_LIBRARIES = [
  'react-router',
  'react-router-dom',
  '@tanstack/react-router',
  'next/router',
  'next/navigation',
  'wouter',
]

/** A `no-restricted-imports` pattern for a Backlit package and its subpaths. */
const backlitPackages = (names) =>
  names.flatMap((name) => [`@usebacklit/${name}`, `@usebacklit/${name}/*`])

/**
 * The import restrictions come from `docs/packages.md` in backlit-hub.
 * They also apply to type imports.
 */
const IMPORT_RESTRICTIONS = {
  'protocol': {
    message: 'Use relative imports or import from `@poppinss/types`.',
    patterns: [{ group: ['**', '!./**', '!../**', '!@poppinss/types'] }],
  },
  'foundation': {
    message: 'Import only `protocol` from Backlit packages.',
    patterns: [{ group: backlitPackages(['sdk', 'design-system', 'ui-core', 'ui']) }],
  },
  'sdk': {
    message: 'Limit Backlit imports in `sdk` to `protocol` and `foundation`.',
    patterns: [{ group: backlitPackages(['design-system', 'ui-core', 'ui']) }],
  },
  'design-system': {
    message: 'Do not import other Backlit packages in `design-system`.',
    patterns: [{ group: ['@usebacklit/*'] }],
  },
  'ui-core': {
    message:
      'Limit Backlit imports in `ui-core` to `protocol`. Access the router through a provider.',
    patterns: [
      {
        group: [
          ...backlitPackages(['foundation', 'sdk', 'design-system', 'ui']),
          ...ROUTER_LIBRARIES,
        ],
      },
    ],
  },
  'ui': {
    message: 'Limit Backlit imports in `ui` to `protocol`, `ui-core` and `design-system`.',
    patterns: [{ group: backlitPackages(['foundation', 'sdk']) }],
  },
}

/** The `no-restricted-imports` options of a package, with the test bans when `isTestFile` is true. */
function restrictedImports(name, isTestFile) {
  const { message, patterns } = IMPORT_RESTRICTIONS[name]
  return [
    'error',
    {
      paths: isTestFile ? TEST_BANNED_PATHS : [],
      patterns: patterns.map((pattern) => ({ ...pattern, message })),
    },
  ]
}

/** Source rules shared by foundation and sdk. */
const SERVER_CODE = {
  'backlit/no-top-level-functions': 'error',
  'backlit/no-utility-modules': 'error',
  'typescript/no-extraneous-class': 'error',
}

/** The extra config of each package. */
const PACKAGE_CONFIG = {
  'protocol': {
    src: {
      'backlit/protocol-json-only': 'error',
      'backlit/protocol-types-only': 'error',
    },
  },
  'foundation': {
    src: SERVER_CODE,
  },
  'sdk': {
    src: {
      ...SERVER_CODE,
      'backlit/no-top-level-functions': ['error', { allowBlockBuilders: true }],
      'backlit/types-in-types-folder': 'error',
    },
    overrides: [{ files: ['src/types/**'], rules: { 'backlit/types-in-types-folder': 'off' } }],
  },
  'design-system': {
    overrides: [{ files: ['src/components/**'], rules: { 'backlit/design-system-slot': 'error' } }],
  },
  'ui-core': {
    src: {
      'backlit/no-markup': 'error',
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'location', 'history', 'fetch'].map((name) => ({
          name,
          message: `\`ui-core\` gets the router, the \`Link\` component, the fetch client, notifications and translations through providers. Do not use \`${name}\` directly.`,
        })),
      ],
    },
  },
  'ui': {
    shadcn: true,
    src: {
      'shadcn/no-restyle': ['error', { allow: ['layout', 'spacing'] }],
      'shadcn/no-inline-styles': 'error',
      'shadcn/no-raw-colors': 'error',
      'shadcn/no-arbitrary-values': 'error',
      'backlit/no-callback-in-render': 'error',
      'backlit/no-helper-functions': 'error',
      'backlit/one-exported-component': 'error',
    },
  },
}

/** The packages that run in the browser, and test with Vitest. */
const CLIENT_PACKAGES = new Set(['design-system', 'ui-core', 'ui'])

/** The names of the Backlit packages that a preset accepts. */
export const PACKAGE_NAMES = Object.keys(IMPORT_RESTRICTIONS)

/**
 * The rules and overrides of one package, ready to merge into its preset.
 */
export function packageConfig(name) {
  const config = PACKAGE_CONFIG[name]
  if (!config) {
    throw new TypeError(
      `Unknown Backlit package "${name}". Use one of: ${PACKAGE_NAMES.join(', ')}`
    )
  }
  const isClientPackage = CLIENT_PACKAGES.has(name)

  const testRules = {
    'backlit/catch-rethrows': 'off',
    'backlit/throw-typed-errors': 'off',
    'no-restricted-imports': restrictedImports(name, true),
    'no-restricted-globals': [
      'error',
      { name: 'setTimeout', message: 'Wait for a condition, not for time.' },
    ],
    ...(isClientPackage
      ? { 'backlit/no-dom-queries': 'error', 'vitest/no-focused-tests': 'error' }
      : {}),
  }

  return {
    shadcn: config.shadcn === true,
    rules: {
      'no-empty': 'error',
      'typescript/no-explicit-any': 'error',
      'typescript/no-non-null-assertion': 'error',
      'backlit/disable-reason': 'error',
      'no-restricted-imports': restrictedImports(name, false),
    },
    overrides: [
      {
        files: ['src/**'],
        rules: {
          'backlit/throw-typed-errors': 'error',
          'backlit/catch-rethrows': 'error',
          ...config.src,
        },
      },
      ...(config.overrides ?? []),
      { files: ['tests/**'], rules: testRules },
      { files: TEST_FILES, rules: { 'backlit/test-file-top-level': 'error' } },
    ],
  }
}
