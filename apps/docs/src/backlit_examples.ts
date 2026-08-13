import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile, stat } from 'node:fs/promises'
import { defineApp, type Resource } from '@backlit/sdk'
import type { FieldBuilder, ValidViewResponse } from '@backlit/sdk/types'

type ExampleResource = Resource<string, readonly FieldBuilder<string>[]>
type LoadedExample = {
  resource: ExampleResource
  source: string
}
export type RenderedExample = {
  response: ValidViewResponse
  source: string
}

export class ExamplesCollection {
  #examplesDirectory: string

  constructor(examplesDirectory = resolve('examples')) {
    this.#examplesDirectory = examplesDirectory
  }

  #createBacklitApp(resource: ExampleResource) {
    return defineApp({
      areas: {
        reference: {
          resources: {
            [resource.name]: async () => ({ default: resource }),
          },
          navigation: [],
        },
      },
    })
  }

  async load(path: string): Promise<LoadedExample> {
    const file = resolve(this.#examplesDirectory, `${path}.ts`)
    const moduleUrl = pathToFileURL(file)

    const [source, fileStat] = await Promise.all([readFile(file, 'utf8'), stat(file)])

    moduleUrl.searchParams.set('mtime', fileStat.mtimeMs.toString())
    const exampleModule = await import(moduleUrl.href)
    return { resource: exampleModule.default, source }
  }

  async render(path: string, view: string): Promise<RenderedExample> {
    const { resource, source } = await this.load(path)
    const response = await this.#createBacklitApp(resource).renderView(resource.name, view)

    if (response.kind !== 'success') {
      throw new Error(`Backlit example "${path}" returned "${response.kind}" for view "${view}".`)
    }

    return { response, source }
  }
}
