/*
 * Proves that a copy of `@usebacklit/ui`'s `src/components/shell/default_shell.tsx` placed
 * outside `packages/ui` compiles with no changes against only the public
 * exports of `@usebacklit/ui` and `@usebacklit/design-system`.
 */

import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..')
const UI_PACKAGE_DIR = join(APP_DIR, 'node_modules', '@usebacklit', 'ui')
const SHELL_RELATIVE_PATH = 'src/components/shell/default_shell.tsx'
const SHELL_SOURCE_PATH = join(UI_PACKAGE_DIR, SHELL_RELATIVE_PATH)
const TSC_BIN = join(APP_DIR, 'node_modules', 'typescript', 'bin', 'tsc')

const uiPackage = JSON.parse(readFileSync(join(UI_PACKAGE_DIR, 'package.json'), 'utf8'))
const shippedFiles = Array.isArray(uiPackage.files) ? uiPackage.files : []
if (!shippedFiles.includes(SHELL_RELATIVE_PATH)) {
  throw new Error(
    `@usebacklit/ui package.json "files" must include "${SHELL_RELATIVE_PATH}" so apps receive the shell source.`
  )
}

const tempDir = mkdtempSync(join(APP_DIR, '.default-shell-copy-'))

try {
  copyFileSync(SHELL_SOURCE_PATH, join(tempDir, 'default_shell.tsx'))

  writeFileSync(
    join(tempDir, 'tsconfig.json'),
    `${JSON.stringify(
      {
        extends: '@usebacklit/tsconfig/client',
        include: ['default_shell.tsx', 'default_shell_copy.test-d.tsx'],
      },
      null,
      2
    )}\n`
  )

  writeFileSync(
    join(tempDir, 'default_shell_copy.test-d.tsx'),
    [
      `import type React from 'react'`,
      `import { expectTypeOf, test } from 'vitest'`,
      `import { BacklitProvider, DefaultShell, type NavigationEntry } from '@usebacklit/ui'`,
      `import { createMemoryRouter } from '@usebacklit/ui/memory-router'`,
      ``,
      `import { DefaultShell as CopiedDefaultShell } from './default_shell'`,
      ``,
      `test('the copied default_shell.tsx has the same signature as DefaultShell from @usebacklit/ui', () => {`,
      `  expectTypeOf(CopiedDefaultShell).toEqualTypeOf(DefaultShell)`,
      `})`,
      ``,
      `test('renders the copied DefaultShell in an app with its public props', () => {`,
      `  const element = (`,
      `    <BacklitProvider router={createMemoryRouter('/')} endpoint="/backlit">`,
      `      <CopiedDefaultShell`,
      `        transformNavigation={(entries: NavigationEntry[]) => [`,
      `          ...entries,`,
      `          { label: 'Reports', to: '/reports' },`,
      `        ]}`,
      `        sidebarOpen`,
      `        onSidebarOpenChange={(_open: boolean) => {}}`,
      `      >`,
      `        <div>Content</div>`,
      `      </CopiedDefaultShell>`,
      `    </BacklitProvider>`,
      `  )`,
      ``,
      `  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()`,
      `})`,
      ``,
      `test('refuses invalid props on the copied DefaultShell', () => {`,
      `  // @ts-expect-error DefaultShell requires children`,
      `  void (<CopiedDefaultShell />)`,
      `  // @ts-expect-error transformNavigation must be a transform function, not a static array`,
      `  void (<CopiedDefaultShell transformNavigation={[{ label: 'Reports', to: '/reports' }]}>{null}</CopiedDefaultShell>)`,
      `})`,
      ``,
    ].join('\n')
  )

  execFileSync(process.execPath, [TSC_BIN, '--noEmit', '-p', join(tempDir, 'tsconfig.json')], {
    cwd: APP_DIR,
    stdio: 'inherit',
  })
} finally {
  rmSync(tempDir, { recursive: true, force: true })
}
