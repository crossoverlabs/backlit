/*
 * @usebacklit/test-workerd
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { spawnSync } from 'node:child_process'
import { glob, mkdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compatibilityDate as workerdCompatibilityDate, version as workerdVersion } from 'workerd'
import { E_COMMAND_NOT_STARTED, E_NO_TEST_FILES } from './errors.ts'

/** The `wrangler` binary of this package. */
const WRANGLER = fileURLToPath(new URL('../node_modules/.bin/wrangler', import.meta.url))

/**
 * Read the binary path from the CommonJS module’s `default` property.
 * Running the binary directly avoids the extra Node stack trace that
 * the wrapper in `node_modules/.bin` prints when a test fails.
 */
const WORKERD = (createRequire(import.meta.url)('workerd') as typeof import('workerd')).default

/** The errors module, which the test entry imports to fail the run inside `workerd`. */
const ERRORS_MODULE_PATH = fileURLToPath(new URL('./errors.ts', import.meta.url))

/** Use the same test file pattern as the package’s `bin/test.ts`. */
const TEST_FILE_GLOB = 'tests/**/*.spec.ts'

/**
 * Run a package’s Japa tests in `workerd`, the Cloudflare Workers runtime.
 * Generate a test entry, bundle it with `wrangler deploy --dry-run`, then
 * run the bundle with `workerd test` without compatibility flags.
 */
export class WorkerdSuite {
  /**
   * Use the latest date supported by this version of `workerd`, up to `today`.
   */
  static compatibilityDate(today: Date) {
    const current = today.toISOString().slice(0, 10)
    return workerdCompatibilityDate > current ? current : workerdCompatibilityDate
  }

  /** The package folder. */
  #folder: string

  /**
   * The folder of the generated files: the test entry, the bundle and the
   * `workerd` config. The entry sits inside the package folder, so its imports
   * resolve from the package, as in `bin/test.ts`.
   */
  #outDir: string

  /**
   * Skip tests that match these patterns relative to the package folder.
   */
  #exclude: string[]

  constructor(folder: string, options: { exclude?: string[] } = {}) {
    this.#folder = folder
    this.#outDir = join(folder, 'node_modules', '.cache', 'test-workerd')
    this.#exclude = options.exclude ?? []
  }

  /**
   * Return the sorted paths of the tests that remain after exclusions.
   */
  async testFiles() {
    const files: string[] = []
    for await (const file of glob(TEST_FILE_GLOB, { cwd: this.#folder, exclude: this.#exclude })) {
      files.push(file)
    }
    return files.sort()
  }

  /**
   * Generate the test entry. The `files` callback lists the test URLs.
   * Japa passes each URL to `importer`, which loads the matching module.
   * Package-relative URLs keep the file names short in test reports.
   */
  entrySource(files: string[]) {
    const importerEntriesSource = files
      .map((file) => {
        const url = JSON.stringify(new URL(file, 'file:///').href)
        return `  ${url}: () => import(${JSON.stringify(join(this.#folder, file))}),`
      })
      .join('\n')

    return `import { assert } from '@japa/assert'
import { expectTypeOf } from '@japa/expect-type'
import { configure, run } from '@japa/runner'
import { E_TESTS_FAILED } from ${JSON.stringify(ERRORS_MODULE_PATH)}

const importersByUrl = {
${importerEntriesSource}
}

export default {
  async test() {
    configure({
      files: () => Object.keys(importersByUrl).map((href) => new URL(href)),
      importer: (url) => importersByUrl[url.href](),
      plugins: [assert(), expectTypeOf()],
    })
    await run()
    // Japa sets the exit code when a test fails, or when an error is not caught.
    if (process.exitCode) {
      throw new E_TESTS_FAILED()
    }
  },
}
`
  }

  /** The `workerd` config: one Worker with the bundle, the date, and no compatibility flags. */
  configSource(date: string) {
    return `using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [(name = "main", worker = .testWorker)],
);

const testWorker :Workerd.Worker = (
  modules = [(name = "entry.js", esModule = embed "bundle/entry.js")],
  compatibilityDate = "${date}",
  compatibilityFlags = [],
);
`
  }

  /**
   * Return Wrangler’s exit code if bundling fails. Otherwise return the
   * exit code from `workerd`. Throw if no tests match or a command cannot start.
   */
  async run() {
    const files = await this.testFiles()
    if (files.length === 0) {
      throw new E_NO_TEST_FILES([this.#folder])
    }

    const date = WorkerdSuite.compatibilityDate(new Date())
    await rm(this.#outDir, { recursive: true, force: true })
    await mkdir(this.#outDir, { recursive: true })
    await writeFile(join(this.#outDir, 'entry.js'), this.entrySource(files))
    await writeFile(join(this.#outDir, 'config.capnp'), this.configSource(date))

    console.log(
      `test-workerd: workerd ${workerdVersion}, compatibility date ${date}, no compatibility flags`
    )

    const bundleExitCode = this.#exec(WRANGLER, [
      'deploy',
      '--dry-run',
      '--outdir',
      'bundle',
      '--name',
      'test-workerd',
      '--compatibility-date',
      date,
      'entry.js',
    ])
    if (bundleExitCode !== 0) {
      return bundleExitCode
    }

    return this.#exec(WORKERD, ['test', 'config.capnp'])
  }

  /** Runs a command in the folder of the generated files, and returns its exit code. */
  #exec(command: string, args: string[]) {
    const result = spawnSync(command, args, {
      cwd: this.#outDir,
      stdio: 'inherit',
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
    })
    if (result.error) {
      throw new E_COMMAND_NOT_STARTED([command], { cause: result.error })
    }
    // A command that a signal stops has no exit code.
    return result.status ?? 1
  }
}
