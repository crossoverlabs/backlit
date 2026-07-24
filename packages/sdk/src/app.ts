/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { AppPreferences, Manifest, NavigationItem } from '@backlit/contract'

import type { AppConfig, ResourceLoader } from './types.ts'
import { E_UNKNOWN_NAVIGATION_RESOURCE, E_UNKNOWN_RESOURCE } from './errors.ts'

/**
 * The app is the authoring host that assembles resources. It registers resources
 * behind lazy loaders and holds the authored navigation, and it never crosses
 * the wire — like the resource, what reaches a renderer is only what it produces.
 * Today that is the manifest: the app-shell boot payload.
 */
export class App<Resources extends Record<string, ResourceLoader>> {
  #preferences: AppPreferences
  #resources: Resources
  #navigation: NavigationItem[]

  static create<Resources extends Record<string, ResourceLoader>>(config: AppConfig<Resources>) {
    return new App(config)
  }

  constructor(config: AppConfig<Resources>) {
    this.#preferences = config.preferences ?? {}
    this.#resources = config.resources

    // Navigation is authored, not derived, so a bad reference is an authoring
    // mistake caught here. Only the resource is checked: a missing view is
    // caught later, when the entry is followed and a request is served.
    this.#navigation = config.navigation.map((item) => {
      if (!Object.hasOwn(this.#resources, item.resource)) {
        throw new E_UNKNOWN_NAVIGATION_RESOURCE([item.label, item.resource])
      }
      return {
        label: item.label,
        resource: item.resource,
        view: item.view,
        ...(item.icon !== undefined && { icon: item.icon }),
      }
    })
  }

  /**
   * Imports a registered resource and returns it, typed exactly as it was
   * registered. This is where a resource's module is first evaluated — the lazy
   * load firing on demand. The return type is read straight off the loader, so
   * the caller gets the precise resource.
   */
  async loadResource<Key extends keyof Resources & string>(
    name: Key
  ): Promise<Awaited<ReturnType<Resources[Key]>>['default']> {
    const loader = this.#resources[name]
    if (!loader) {
      throw new E_UNKNOWN_RESOURCE([name])
    }

    // The dynamic import is untyped I/O; the exact type is recovered from the
    // registered loader, so the single assertion sits at that boundary.
    const module = await loader()
    return module.default as Awaited<ReturnType<Resources[Key]>>['default']
  }

  /**
   * Produces the manifest: the app-shell boot payload. It is built from the app
   * shell alone, without importing any resource, so answering it keeps boot cold.
   */
  toManifest(): Manifest {
    return {
      preferences: this.#preferences,
      navigation: this.#navigation,
    }
  }
}

export function defineApp<Resources extends Record<string, ResourceLoader>>(
  config: AppConfig<Resources>
) {
  return App.create(config)
}
