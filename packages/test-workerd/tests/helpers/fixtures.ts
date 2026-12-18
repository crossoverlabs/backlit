/*
 * @usebacklit/test-workerd
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { execFile } from 'node:child_process'
import { readFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { getActiveTest } from '@japa/runner'

/** The `test-workerd` bin of this package. */
const BIN = fileURLToPath(new URL('../../bin/test_workerd.ts', import.meta.url))

/** The folder of the fixture packages. Each one has a Japa suite in `tests/`. */
export const FIXTURES = fileURLToPath(new URL('../../fixtures/', import.meta.url))

/**
 * Run `test-workerd` in the fixture directory with the supplied arguments.
 * Return the exit code, combined output and generated `workerd` configuration.
 */
export async function runInFixture(name: string, args: string[] = []) {
  const cwd = `${FIXTURES}${name}`
  getActiveTest()?.cleanup(() =>
    rm(`${cwd}/node_modules/.cache/test-workerd`, { recursive: true, force: true })
  )
  /** `workerd` prints each debug log of Japa, so the output is larger than the default buffer. */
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
