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
 * The `workerd` binary. `workerd` is CommonJS, and its `default` export gives
 * the path. An ESM default import gives the whole `module.exports`. The
 * wrapper in `node_modules/.bin` prints a Node stack trace when a test fails.
 */
const WORKERD = (createRequire(import.meta.url)('workerd') as typeof import('workerd')).default

/** The errors module, which the test entry imports to fail the run inside `workerd`. */
const ERRORS = fileURLToPath(new URL('./errors.ts', import.meta.url))

/** The test files of a package, as its `bin/test.ts` gives them. */
const TEST_FILES = 'tests/**/*.spec.ts'

/**
 * The Japa suite of one package folder, run inside `workerd`, the runtime of
 * Cloudflare Workers. It writes a test entry that loads each test file, bundles
 * it with `wrangler deploy --dry-run`, and runs the bundle with `workerd test`.
 * The Worker has the compatibility date of `compatibilityDate()` and no
 * compatibility flags, as a new Worker.
 */
export class WorkerdSuite {
  /**
   * The newest compatibility date that the installed `workerd` supports,
   * capped at `today`. An update of `workerd` then tests the defaults that a
   * new Worker gets.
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
   * The globs of the test files that do not run inside `workerd`, relative to
   * the package folder, such as the tests of a framework that does not run
   * there.
   */
  #exclude: string[]

  constructor(folder: string, options: { exclude?: string[] } = {}) {
    this.#folder = folder
    this.#outDir = join(folder, 'node_modules', '.cache', 'test-workerd')
    this.#exclude = options.exclude ?? []
  }

  /**
   * The test files of the package, relative to the package folder, in a
   * stable order. It leaves out each file that an `exclude` glob matches.
   */
  async testFiles() {
    const files: string[] = []
    for await (const file of glob(TEST_FILES, { cwd: this.#folder, exclude: this.#exclude })) {
      files.push(file)
    }
    return files.sort()
  }

  /**
   * The test entry. Japa takes the files as a callback that gives a URL for
   * each file, and `importer` loads the module of a URL, which Wrangler
   * bundles. The URL of a file is its path in the package, such as
   * `file:///tests/main.spec.ts`, so the report gives short names. The plugins
   * are the plugins of `bin/test.ts` in `foundation` and `sdk`.
   */
  entrySource(files: string[]) {
    const specs = files
      .map((file) => {
        const url = JSON.stringify(new URL(file, 'file:///').href)
        return `  ${url}: () => import(${JSON.stringify(join(this.#folder, file))}),`
      })
      .join('\n')

    return `import { assert } from '@japa/assert'
import { expectTypeOf } from '@japa/expect-type'
import { configure, run } from '@japa/runner'
import { E_TESTS_FAILED } from ${JSON.stringify(ERRORS)}

const specs = {
${specs}
}

export default {
  async test() {
    configure({
      files: () => Object.keys(specs).map((href) => new URL(href)),
      importer: (url) => specs[url.href](),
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
   * Runs the suite, and returns the exit code: 0 when each test passes, and
   * another code when a test fails or a step cannot run.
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

    const bundled = this.#exec(WRANGLER, [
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
    if (bundled !== 0) {
      return bundled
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
