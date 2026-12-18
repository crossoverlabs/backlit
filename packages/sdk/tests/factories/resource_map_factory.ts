/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ResourceMap } from '../../src/main.ts'

type ResourceLoader = ResourceMap[string]

export class ResourceMapFactory<Name extends string> {
  #loaders: Record<Name, ResourceLoader>
  #firstImportErrors = new Map<Name, Error>()

  constructor(loaders: Record<Name, ResourceLoader>) {
    this.#loaders = loaders
  }

  rejectFirstImport(name: Name, error: Error) {
    this.#firstImportErrors.set(name, error)
    return this
  }

  create() {
    const resources = { ...this.#loaders }
    const importAttempts: Name[] = []
    const firstImportErrors = new Map(this.#firstImportErrors)

    for (const name in resources) {
      const load = resources[name]
      resources[name] = () => {
        importAttempts.push(name)

        const error = firstImportErrors.get(name)

        /** Reject only the first import so subsequent attempts use the loader. */
        if (error) {
          firstImportErrors.delete(name)
          return Promise.reject(error)
        }

        return load()
      }
    }

    return { resources, importAttempts }
  }
}
