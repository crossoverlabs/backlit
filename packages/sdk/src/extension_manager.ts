/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ManifestExtension } from '@backlit/contract'

import type {
  AreaDefinition,
  BacklitExtension,
  ExtensionDefinition,
  MiddlewareLoader,
} from './types.ts'

/**
 * The extensions one app installed, and what each of them said it was.
 *
 * An app has its own, so the set it reports is the set it was handed. What an
 * extension actually does — adding a method to a builder factory, setting the
 * conversion for a field kind — is felt by the whole process, so a second app
 * installing the same extension runs it again and lands on the same result.
 *
 * It refuses nothing. An extension is free to replace a builder or a conversion
 * another one set, and the last to run is the one that stands.
 */
export class ExtensionManager {
  /**
   * The extensions that have run, keyed by the function itself and holding what
   * it returned. Keyed by the function because that is what identity means here:
   * the same extension listed twice is one extension, whatever it calls itself.
   */
  #installed = new Map<BacklitExtension, ExtensionDefinition>()

  /**
   * Runs an extension, unless this app has already run it.
   *
   * Two extensions calling themselves the same thing are both run — the name is
   * how the client recognises an extension, not a claim on anything — but it is
   * reported, because the client compares the two sides by that name and would
   * see one where there are two.
   */
  install(extension: BacklitExtension): void {
    if (this.#installed.has(extension)) {
      return
    }

    const installed = extension()

    for (const other of this.#installed.values()) {
      if (other.name === installed.name) {
        console.warn(
          `[backlit] two different extensions call themselves "${installed.name}". The client ` +
            `compares the two sides by name, so it will see one where there are two.`
        )
      }
    }

    this.#installed.set(extension, installed)
  }

  /**
   * How every installed extension identifies itself, in the order they were
   * installed. This is what the client is told, and all it is told: the name
   * and the version, never the parts an extension contributes ([[0207]]).
   */
  list(): ManifestExtension[] {
    return [...this.#installed.values()].map(({ name, version }) =>
      version === undefined ? { name } : { name, version }
    )
  }

  /** The middleware of every installed extension, in install order ([[0207]]). */
  middleware(): MiddlewareLoader[] {
    return [...this.#installed.values()].flatMap((installed) => installed.middleware ?? [])
  }

  /** The areas of every installed extension, in install order ([[0207]]). */
  areas(): [name: string, area: AreaDefinition][] {
    return [...this.#installed.values()].flatMap((installed) =>
      Object.entries(installed.areas ?? {})
    )
  }
}
