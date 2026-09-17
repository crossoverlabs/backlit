import { basename, resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { defineApp, type Resource } from '@backlit/sdk'
import type {
  FieldBuilderContract,
  ValidActionResponse,
  ValidViewResponse,
} from '@backlit/sdk/types'

type ExampleResource = Resource<string, readonly FieldBuilderContract<string>[]>
export type ExampleFile = {
  name: string
  source: string
}
type LoadedExample = {
  files: ExampleFile[]
  resource: ExampleResource
}
export type RenderedExample = {
  files: ExampleFile[]
  response: ValidActionResponse | ValidViewResponse
}

export type ExampleTarget =
  | { kind: 'view'; name: string; args?: string[] }
  | {
      kind: 'action'
      name: string
      payload: unknown
      args?: string[]
    }

export class ExamplesCollection {
  #examplesDirectory: string
  #examples = import.meta.glob<{ default?: ExampleResource }>(
    '../examples/**/*.ts'
  )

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
    const singleFileKey = `../examples/${path}.ts`
    const directoryPrefix = `../examples/${path}/`
    const exampleKeys = this.#examples[singleFileKey]
      ? [singleFileKey]
      : Object.keys(this.#examples).filter((key) =>
          key.startsWith(directoryPrefix)
        )

    const loadedFiles = await Promise.all(
      exampleKeys.map(async (key) => {
        const file = resolve(
          this.#examplesDirectory,
          key.replace('../examples/', '')
        )
        const [source, exampleModule] = await Promise.all([
          readFile(file, 'utf8'),
          this.#examples[key]!(),
        ])

        if (!source.includes('[!code highlight')) {
          throw new Error(
            `Backlit example file "${file}" has no highlight marker.`
          )
        }

        return {
          file: { name: basename(file), source },
          resource: exampleModule.default,
        }
      })
    )

    const entryFile = loadedFiles.find((example) => example.resource)

    if (!entryFile?.resource) {
      throw new Error(
        `Backlit example "${path}" has no default resource export.`
      )
    }

    return {
      files: [
        entryFile.file,
        ...loadedFiles
          .filter((example) => example !== entryFile)
          .map(({ file }) => file),
      ],
      resource: entryFile.resource,
    }
  }

  async render(path: string, target: ExampleTarget): Promise<RenderedExample> {
    const { files, resource } = await this.load(path)
    const app = this.#createBacklitApp(resource)
    const response =
      target.kind === 'view'
        ? await app.renderView(resource.name, target.name, target.args)
        : await app.handleAction(
            resource.name,
            target.name,
            target.payload,
            target.args
          )

    return { files, response }
  }
}
