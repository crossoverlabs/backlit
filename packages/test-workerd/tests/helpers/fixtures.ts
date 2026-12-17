import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

/** The `test-workerd` bin of this package. */
const BIN = fileURLToPath(new URL('../../bin/test_workerd.ts', import.meta.url))

/** The folder of the fixture packages. Each one has a Japa suite in `tests/`. */
export const FIXTURES = fileURLToPath(new URL('../../fixtures/', import.meta.url))

/**
 * Runs `test-workerd` in a fixture package with the arguments that the test
 * gives, as a package script does. Returns its exit code, its output, and the
 * `workerd` config that it ran.
 */
export async function runInFixture(name: string, args: string[] = []) {
  const cwd = `${FIXTURES}${name}`
  // `workerd` prints each debug log of Japa, so the output is larger than the default buffer.
  const options = { cwd, maxBuffer: 64 * 1024 * 1024 }
  const { code, stdout, stderr } = await promisify(execFile)(
    process.execPath,
    [BIN, ...args],
    options
  ).then(
    (result) => ({ code: 0, ...result }),
    (error: { code?: unknown; stdout?: string; stderr?: string }) => {
      if (typeof error.code !== 'number') {
        throw error
      }
      return { code: error.code, stdout: error.stdout ?? '', stderr: error.stderr ?? '' }
    }
  )
  const config = await readFile(`${cwd}/node_modules/.cache/test-workerd/config.capnp`, 'utf8')
  return { code, output: `${stdout}${stderr}`, config }
}
