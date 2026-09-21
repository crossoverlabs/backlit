import { basename, resolve } from 'node:path'
import { readdir, readFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { ValidActionResponse, ValidViewResponse } from '@backlit/sdk/types'

export type ExampleFile = { name: string; source: string }
export type ExampleTarget =
  | { kind: 'view'; name: string; args?: string[] | undefined }
  | {
      kind: 'action'
      name: string
      payload: unknown
      args?: string[] | undefined
    }
export type RenderedExample = {
  files: ExampleFile[]
  response: ValidActionResponse | ValidViewResponse
}

const execute = promisify(execFile)

/** Reads example files and executes each example in a separate process. */
export class ExamplesCollection {
  #directory: string

  constructor(examplesDirectory = resolve('examples')) {
    this.#directory = resolve(examplesDirectory)
  }

  async load(path: string): Promise<ExampleFile[]> {
    const directory = resolve(this.#directory, path)
    if (!directory.startsWith(`${this.#directory}/`)) {
      throw new Error(`Invalid example path: ${path}`)
    }
    const directoryEntries = await readdir(directory)
    const entries = directoryEntries
      .filter((name) => name.endsWith('.ts'))
      .sort()
    if (entries.length === 0) {
      throw new Error(`Example "${path}" has no TypeScript files.`)
    }
    return Promise.all(
      entries.map(async (name) => {
        const source = await readFile(resolve(directory, name), 'utf8')
        if (!source.includes('[!code highlight')) {
          throw new Error(`Example "${path}/${name}" has no highlight marker.`)
        }
        const lines = source.split('\n')
        for (const [index, line] of lines.entries()) {
          const marker = line.match(/\[!code highlight(?::(\d+))?\]/)
          if (
            marker &&
            (Number(marker[1] ?? 1) < 1 ||
              index + Number(marker[1] ?? 1) >= lines.length)
          ) {
            throw new Error(
              `Example "${path}/${name}" has an invalid highlight range.`
            )
          }
        }
        return { name: basename(name), source }
      })
    )
  }

  async render(
    path: string,
    target: ExampleTarget,
    expectedStatus?: number
  ): Promise<RenderedExample> {
    const files = await this.load(path)
    // Remapper and macro registrations are process-wide. Separate processes
    // keep one example from changing the output of another example.
    const { stdout, stderr } = await execute(
      process.execPath,
      [
        resolve(this.#directory, '../scripts/render_example.ts'),
        resolve(this.#directory, path),
        JSON.stringify(target),
      ],
      { timeout: 30_000, maxBuffer: 4 * 1024 * 1024 }
    )
    if (stderr.includes('[backlit]')) {
      throw new Error(
        `Example "${path}" reported an SDK defect: ${stderr.trim()}`
      )
    }
    const result = JSON.parse(stdout) as {
      primary: string
      response: RenderedExample['response']
    }
    if (
      expectedStatus !== undefined &&
      result.response.status !== expectedStatus
    ) {
      throw new Error(
        `Example "${path}" returned ${result.response.status}; expected ${expectedStatus}.`
      )
    }
    files.sort(
      (a, b) =>
        Number(b.name === result.primary) - Number(a.name === result.primary)
    )
    return { files, response: result.response }
  }
}
