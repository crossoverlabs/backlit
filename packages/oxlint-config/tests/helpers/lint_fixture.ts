import { execFile } from 'node:child_process'
import { glob, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'

/** The folder of the fixture packages. Each one has the `oxlint.config.ts` of a Backlit package. */
const FIXTURES = new URL('../../fixtures/', import.meta.url)

/** The oxlint binary of this package. */
const OXLINT = new URL('../../node_modules/.bin/oxlint', import.meta.url)

/** An `// expect: <rule>, <rule>` or `{/* expect: <rule> *\/}` comment on a line of a fixture. */
const EXPECT_COMMENT = /expect: ([^*\n]+)/

interface Diagnostic {
  code: string
  filename: string
  labels: { span: { line: number } }[]
}

/** Turns `eslint(no-empty)` into `no-empty`, and `backlit(x)` into `backlit/x`. */
function ruleName(code: string) {
  const [, plugin = '', rule = ''] = /^([^(]+)\((.+)\)$/.exec(code) ?? []
  return plugin === 'eslint' ? rule : `${plugin}/${rule}`
}

/**
 * Lints a fixture package with oxlint. Returns the findings that the
 * `expect:` comments of its files give, and the findings that oxlint reports,
 * each as `<file>:<line> <rule>`, sorted.
 */
export async function lintFixture(name: string) {
  const cwd = new URL(`${name}/`, FIXTURES).pathname
  const { stdout } = await promisify(execFile)(OXLINT.pathname, ['--format', 'json'], {
    cwd,
  }).catch((error: { stdout?: string }) => {
    if (typeof error.stdout === 'string' && error.stdout.startsWith('{')) {
      return { stdout: error.stdout }
    }
    throw error
  })
  const { diagnostics } = JSON.parse(stdout) as { diagnostics: Diagnostic[] }

  const actual = diagnostics.map(
    (diagnostic) =>
      `${diagnostic.filename}:${diagnostic.labels[0]?.span.line} ${ruleName(diagnostic.code)}`
  )

  const files = [
    ...new Set([
      ...diagnostics.map((diagnostic) => diagnostic.filename),
      ...(await sourceFiles(cwd)),
    ]),
  ]
  const expected: string[] = []
  for (const file of files) {
    const lines = (await readFile(join(cwd, file), 'utf8')).split('\n')
    lines.forEach((line, index) => {
      const rules = EXPECT_COMMENT.exec(line)?.[1]
      for (const rule of rules?.split(',') ?? []) {
        expected.push(`${file}:${index + 1} ${rule.trim()}`)
      }
    })
  }

  return { expected: expected.sort(), actual: actual.sort() }
}

/** The `.ts` and `.tsx` files of a fixture package, relative to it. */
async function sourceFiles(cwd: string) {
  const files: string[] = []
  for await (const file of glob('{src,tests}/**/*.{ts,tsx}', { cwd })) {
    files.push(file)
  }
  return files
}
