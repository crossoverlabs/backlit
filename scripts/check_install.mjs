/*
 * Checks that an app outside the workspace can install the client packages
 * and build them with Vite and Tailwind.
 *
 * Inside the workspace, pnpm links the packages to each other. So the other
 * checks cannot catch a missing peer dependency, a wrong `exports` entry or a
 * CSS import that does not resolve. This script packs the packages as a
 * release packs them, and installs the tarballs into a temporary app outside
 * the workspace.
 *
 * Run `pnpm build --filter='./packages/*'` first. Pass `--keep` to keep the
 * temporary folder after a pass. The folder stays after a failure.
 */
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * The packages that a Vite app installs, directly or through `ui`.
 */
const PACKAGES = ['protocol', 'ui-core', 'design-system', 'ui']

/**
 * The oldest version of Tailwind that the peer range of `design-system` allows.
 */
const OLDEST_TAILWIND = '4.0.0'

/**
 * A class that only the fixture in the build of `ui` uses. It is an arbitrary
 * property, so Tailwind generates it with no config.
 */
const FIXTURE_CLASS = '[--backlit-install-check:1]'

/**
 * The design system uses this class to size the SVG in the checkbox and both marks.
 */
const DESIGN_SYSTEM_CLASS = '[&>svg]:size-3.5'

/**
 * The classes of a badge with a tone. They read the variables of the tone
 * through `var()`, so each version of the peer range must compile them.
 */
const TONE_CLASSES = ['bg-(--tone)/10', 'text-(--tone-foreground)']

/**
 * A rule of one tone of the default theme, and a colour of the Tailwind
 * palette that it reads. The colour must be declared, or the tone has no
 * colour.
 */
const SUCCESS_TONE_SELECTOR = '[data-tone=success]'
const EMERALD_600_DECLARATION_PREFIX = '--color-emerald-600:'

const failures = []

function fail(message) {
  failures.push(message)
  console.error(`✕ ${message}`)
}

function pass(message) {
  console.log(`✓ ${message}`)
}

function run(command, args, cwd) {
  console.log(`\n$ ${command} ${args.join(' ')}`)
  execFileSync(command, args, { cwd, stdio: 'inherit' })
}

function writeFiles(folder, files) {
  for (const [name, contents] of Object.entries(files)) {
    const path = join(folder, name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, contents)
  }
}

/**
 * Reads the versions of the default catalog of `pnpm-workspace.yaml`. Each
 * entry is one line, such as `  react: 19.3.1`.
 */
function readCatalog() {
  const lines = readFileSync(join(ROOT, 'pnpm-workspace.yaml'), 'utf8').split('\n')
  const catalog = {}
  let isInCatalog = false
  for (const line of lines) {
    if (/^\S/.test(line)) {
      isInCatalog = line.trim() === 'catalog:'
      continue
    }
    const entry = isInCatalog ? line.match(/^\s+'?([^':#\s]+)'?:\s*(\S+)/) : null
    if (entry) {
      catalog[entry[1]] = entry[2]
    }
  }
  return catalog
}

/**
 * Escapes a class name as it appears in a CSS selector.
 */
function selectorOf(className) {
  return '.' + className.replace(/[^\w-]/g, (character) => `\\${character}`)
}

function count(text, part) {
  return text.split(part).length - 1
}

/**
 * Pack the packages into `folder` and return the tarball paths by package name.
 */
function packPackages(folder) {
  mkdirSync(folder, { recursive: true })
  const tarballs = {}
  for (const name of PACKAGES) {
    if (!existsSync(join(ROOT, 'packages', name, 'dist', 'main.js'))) {
      throw new Error(
        `packages/${name} has no build. Run pnpm build --filter='./packages/*' first.`
      )
    }
    run('pnpm', ['--dir', join('packages', name), 'pack', '--pack-destination', folder], ROOT)
    const tarballName = readdirSync(folder).find((entry) => entry.startsWith(`usebacklit-${name}-`))
    if (tarballName === undefined) {
      throw new Error(`pnpm pack wrote no tarball for packages/${name}`)
    }
    tarballs[name] = join(folder, tarballName)
  }
  return tarballs
}

/**
 * Configure the test app to install local protocol and ui-core tarballs.
 * Require explicit peer dependencies and reject missing or incompatible
 * versions. Disable the install script for `@parcel/watcher` because this
 * test runs Tailwind without `--watch`.
 */
function workspaceFile(tarballs, overrides = {}) {
  const lines = [
    'autoInstallPeers: false',
    'strictPeerDependencies: true',
    'allowBuilds:',
    "  '@parcel/watcher': false",
    'overrides:',
    `  '@usebacklit/protocol': 'file:${tarballs.protocol}'`,
    `  '@usebacklit/ui-core': 'file:${tarballs['ui-core']}'`,
    ...Object.entries(overrides).map(([name, version]) => `  '${name}': '${version}'`),
    '',
  ]
  return lines.join('\n')
}

/**
 * Add a unique class to the installed UI bundle. Its selector appears in
 * the CSS only if Tailwind scans the bundle through `@source` in `ui/styles.css`.
 */
function writeFixture(appFolder) {
  writeFileSync(
    join(appFolder, 'node_modules', '@usebacklit', 'ui', 'dist', '__install_check.js'),
    `export const installCheck = '${FIXTURE_CLASS}'\n`
  )
}

/**
 * The Vite app renders a boolean field with Tailwind 4.x. It uses
 * `inline-flex` and overrides `--font-sans` and `--primary`.
 */
function checkViteApp(folder, tarballs, catalog, packageManager) {
  const appFolder = join(folder, 'vite-app')
  writeFiles(appFolder, {
    'package.json': JSON.stringify(
      {
        name: 'backlit-install-check',
        private: true,
        type: 'module',
        packageManager,
        dependencies: {
          '@usebacklit/design-system': `file:${tarballs['design-system']}`,
          '@usebacklit/ui': `file:${tarballs.ui}`,
          '@tailwindcss/vite': '^4.0.0',
          'react': catalog.react,
          'react-dom': catalog['react-dom'],
          'tailwindcss': '^4.0.0',
        },
        devDependencies: {
          vite: catalog.vite,
        },
      },
      null,
      2
    ),
    'pnpm-workspace.yaml': workspaceFile(tarballs),
    'vite.config.js': [
      `import tailwindcss from '@tailwindcss/vite'`,
      `import { defineConfig } from 'vite'`,
      ``,
      `export default defineConfig({ plugins: [tailwindcss()] })`,
      ``,
    ].join('\n'),
    'index.html': [
      `<!doctype html>`,
      `<html lang="en">`,
      `  <head><meta charset="UTF-8" /><title>Backlit install check</title></head>`,
      `  <body>`,
      `    <div id="root"></div>`,
      `    <script type="module" src="/src/main.js"></script>`,
      `  </body>`,
      `</html>`,
      ``,
    ].join('\n'),
    'src/app.css': [
      `@import 'tailwindcss';`,
      `@import '@usebacklit/ui/styles.css';`,
      ``,
      `@theme {`,
      `  --font-sans: 'Georgia', serif;`,
      `}`,
      ``,
      `:root {`,
      `  --primary: red;`,
      `}`,
      ``,
    ].join('\n'),
    'src/main.js': [
      `import { createElement as h } from 'react'`,
      `import { createRoot } from 'react-dom/client'`,
      `import { BacklitProvider, FieldValue } from '@usebacklit/ui'`,
      `import './app.css'`,
      ``,
      `const field = { kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'summary', variant: 'check' }`,
      ``,
      `function Row({ label, value }) {`,
      `  return h('div', { className: 'inline-flex items-center gap-2 font-sans' }, label, h(FieldValue, { field, value }))`,
      `}`,
      ``,
      `createRoot(document.getElementById('root')).render(`,
      `  h(BacklitProvider, null, h('div', { className: 'flex flex-col gap-4 p-8' },`,
      `    h(Row, { label: 'Paid', value: true }),`,
      `    h(Row, { label: 'Not paid', value: false })`,
      `  ))`,
      `)`,
      ``,
    ].join('\n'),
  })

  run('pnpm', ['install'], appFolder)
  writeFixture(appFolder)
  run('pnpm', ['exec', 'vite', 'build'], appFolder)

  const assetsFolder = join(appFolder, 'dist', 'assets')
  const cssFile = readdirSync(assetsFolder).find((entry) => entry.endsWith('.css'))
  if (cssFile === undefined) {
    fail('vite build wrote no CSS file')
    return
  }
  const css = readFileSync(join(assetsFolder, cssFile), 'utf8')
  const tailwindVersion = JSON.parse(
    readFileSync(join(appFolder, 'node_modules', 'tailwindcss', 'package.json'), 'utf8')
  ).version
  console.log(`\nThe Vite app built with tailwindcss ${tailwindVersion}.`)

  checkClasses(css, `vite build (tailwindcss ${tailwindVersion})`)

  const inlineFlexRuleCount = count(css, `${selectorOf('inline-flex')}{`)
  if (inlineFlexRuleCount === 1) {
    pass('the rule of .inline-flex, which the app and design-system use, appears once')
  } else {
    fail(`the rule of .inline-flex appears ${inlineFlexRuleCount} times, not once`)
  }

  const fontSansDeclarations = css.match(/--font-sans:[^;}]*/g) ?? []
  if (fontSansDeclarations.length === 1 && fontSansDeclarations[0].includes('Georgia')) {
    pass('--font-sans is declared once, with the value of the app')
  } else {
    fail(
      `--font-sans is declared as ${JSON.stringify(fontSansDeclarations)}, not once with Georgia`
    )
  }

  const designSystemPrimaryOffset = css.indexOf('--primary:var(--color-zinc-900)')
  const appPrimaryOffset = css.indexOf('--primary:red')
  if (designSystemPrimaryOffset !== -1 && appPrimaryOffset > designSystemPrimaryOffset) {
    pass('the --primary of the app comes after the --primary of design-system')
  } else {
    fail(
      `Expected the app’s --primary:red after the design system’s --primary:var(--color-zinc-900). Found them at CSS offsets ${appPrimaryOffset} and ${designSystemPrimaryOffset}, respectively. An offset of -1 means the declaration is missing.`
    )
  }

  for (const layer of ['base', 'utilities']) {
    const layerDeclarationCount = count(css, `@layer ${layer}{`)
    if (layerDeclarationCount === 1) {
      pass(`the ${layer} layer appears once`)
    } else {
      fail(`the ${layer} layer appears ${layerDeclarationCount} times, not once`)
    }
  }

  const preflightRuleCount = count(css, '*,:after,:before,::backdrop{box-sizing:border-box')
  if (preflightRuleCount === 1) {
    pass('the preflight rule of Tailwind appears once')
  } else {
    fail(`the preflight rule of Tailwind appears ${preflightRuleCount} times, not once`)
  }
}

/**
 * Compiles the stylesheet with the oldest Tailwind of the peer range, through
 * the Tailwind CLI.
 */
function checkOldestTailwind(folder, tarballs, catalog, packageManager) {
  const appFolder = join(folder, 'tailwind-cli')
  writeFiles(appFolder, {
    'package.json': JSON.stringify(
      {
        name: 'backlit-install-check-tailwind-cli',
        private: true,
        type: 'module',
        packageManager,
        dependencies: {
          '@usebacklit/design-system': `file:${tarballs['design-system']}`,
          '@usebacklit/ui': `file:${tarballs.ui}`,
          '@tailwindcss/cli': OLDEST_TAILWIND,
          'react': catalog.react,
          'react-dom': catalog['react-dom'],
          'tailwindcss': OLDEST_TAILWIND,
        },
      },
      null,
      2
    ),
    // `@tailwindcss/cli` takes a range of the other Tailwind packages. Each one is pinned, so that no newer version runs.
    'pnpm-workspace.yaml': workspaceFile(tarballs, {
      'tailwindcss': OLDEST_TAILWIND,
      '@tailwindcss/node': OLDEST_TAILWIND,
      '@tailwindcss/oxide': OLDEST_TAILWIND,
    }),
    'src/app.css': `@import 'tailwindcss';\n@import '@usebacklit/ui/styles.css';\n`,
  })

  run('pnpm', ['install'], appFolder)
  writeFixture(appFolder)
  run('pnpm', ['exec', 'tailwindcss', '-i', 'src/app.css', '-o', 'dist/app.css'], appFolder)

  const css = readFileSync(join(appFolder, 'dist', 'app.css'), 'utf8')
  checkClasses(css, `the Tailwind CLI (tailwindcss ${OLDEST_TAILWIND})`)
}

/**
 * Check the compiled CSS for the design system and UI fixture selectors,
 * the badge tone classes and the default tone rule.
 */
function checkClasses(css, label) {
  for (const [name, className] of [
    ['design-system', DESIGN_SYSTEM_CLASS],
    ['ui', FIXTURE_CLASS],
  ]) {
    if (css.includes(selectorOf(className))) {
      pass(`${label}: found the ${name} selector for ${className} in the compiled CSS`)
    } else {
      fail(`${label}: missing ${name} selector for ${className} in the compiled CSS`)
    }
  }

  for (const className of TONE_CLASSES) {
    if (css.includes(selectorOf(className))) {
      pass(`${label}: found the selector for tone class ${className}`)
    } else {
      fail(`${label}: missing selector for tone class ${className}`)
    }
  }

  const hasSuccessToneSelector = css.replace(/["']/g, '').includes(SUCCESS_TONE_SELECTOR)
  const declaresEmerald600 = css.includes(EMERALD_600_DECLARATION_PREFIX)
  if (hasSuccessToneSelector && declaresEmerald600) {
    pass(
      `${label}: the compiled CSS contains the rule ${SUCCESS_TONE_SELECTOR} and declares ${EMERALD_600_DECLARATION_PREFIX}`
    )
  } else {
    fail(
      `${label}: the compiled CSS contains the rule ${SUCCESS_TONE_SELECTOR}: ${hasSuccessToneSelector}, declares ${EMERALD_600_DECLARATION_PREFIX}: ${declaresEmerald600}`
    )
  }
}

const folder = mkdtempSync(join(tmpdir(), 'backlit-install-'))
console.log(`Working in ${folder}`)

const { packageManager } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const catalog = readCatalog()
const tarballs = packPackages(join(folder, 'tarballs'))

checkViteApp(folder, tarballs, catalog, packageManager)
checkOldestTailwind(folder, tarballs, catalog, packageManager)

if (failures.length > 0) {
  console.error(`\nFailed checks: ${failures.length}. The apps are in ${folder}`)
  process.exitCode = 1
} else if (process.argv.includes('--keep')) {
  console.log(`\nEach check passed. The apps are in ${folder}`)
} else {
  rmSync(folder, { recursive: true, force: true })
  console.log('\nEach check passed.')
}
