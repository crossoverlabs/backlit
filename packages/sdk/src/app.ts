/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { AppPreferences, Manifest, ManifestArea } from '@backlit/contract'

import type {
  AppConfig,
  NavigationInput,
  ResourceLoader,
  ResourceLoaderFor,
  ResourceNames,
} from './types.ts'
import {
  E_DUPLICATE_RESOURCE,
  E_UNKNOWN_NAVIGATION_RESOURCE,
  E_UNKNOWN_RESOURCE,
} from './errors.ts'

/**
 * The app is the authoring host that assembles resources. It registers resources
 * behind lazy loaders and holds the authored navigation, and it never crosses
 * the wire — like the resource, what reaches a renderer is only what it produces.
 * Today that is the manifest: the app-shell boot payload.
 */
export class App<AreaResources extends Record<string, Record<string, ResourceLoader>>> {
  #preferences: AppPreferences

  /**
   * Every area's resources as one map. The wire addresses a resource by name
   * with no area in it, so the lookup a request performs is flat; the areas are
   * an authoring and shell concern, not an addressing one.
   */
  #resources: Record<string, ResourceLoader> = {}

  /** Which area each resource was registered in, kept for the duplicate check. */
  #resourceAreas: Record<string, string> = {}

  #areas: Record<string, ManifestArea> = {}

  static create<AreaResources extends Record<string, Record<string, ResourceLoader>>>(
    config: AppConfig<AreaResources>
  ) {
    return new App<AreaResources>(config)
  }

  /**
   * The config is read at its erased shape: registering areas is uniform over
   * them and does not care which resources each holds. The generic is carried by
   * the class for `loadResource` alone, which is the only place the exact map
   * is worth keeping.
   */
  constructor(config: {
    preferences?: AppPreferences
    areas: Record<
      string,
      { resources: Record<string, ResourceLoader>; navigation: NavigationInput<string>[] }
    >
  }) {
    this.#preferences = config.preferences ?? {}

    // Flatten every area's resources first, so the navigation pass below can
    // see the whole set. A menu may legitimately point at another area's
    // resource, and validating each area as it is read would reject that on
    // ordering alone.
    for (const [area, { resources }] of Object.entries(config.areas)) {
      for (const [name, loader] of Object.entries(resources)) {
        const claimedBy = this.#resourceAreas[name]
        if (claimedBy !== undefined) {
          throw new E_DUPLICATE_RESOURCE([name, claimedBy, area])
        }
        this.#resources[name] = loader
        this.#resourceAreas[name] = area
      }
    }

    // Navigation is authored, not derived, so a bad reference is an authoring
    // mistake caught here. Only the resource is checked: a missing view is
    // caught later, when the entry is followed and a request is served.
    for (const [area, { resources, navigation }] of Object.entries(config.areas)) {
      this.#areas[area] = {
        resources: Object.keys(resources),
        navigation: navigation.map((item) => {
          if (!Object.hasOwn(this.#resources, item.resource)) {
            throw new E_UNKNOWN_NAVIGATION_RESOURCE([item.label, item.resource])
          }
          return {
            label: item.label,
            resource: item.resource,
            view: item.view,
            ...(item.icon !== undefined && { icon: item.icon }),
          }
        }),
      }
    }
  }

  /**
   * Imports a registered resource and returns it, typed exactly as it was
   * registered. This is where a resource's module is first evaluated — the lazy
   * load firing on demand. The return type is read straight off the loader, so
   * the caller gets the precise resource.
   */
  async loadResource<Name extends ResourceNames<AreaResources>>(
    name: Name
  ): Promise<
    Awaited<ReturnType<Extract<ResourceLoaderFor<AreaResources, Name>, ResourceLoader>>>['default']
  > {
    const loader = this.#resources[name]
    if (!loader) {
      throw new E_UNKNOWN_RESOURCE([name])
    }

    // The dynamic import is untyped I/O; the exact type is recovered from the
    // registered loader, so the single assertion sits at that boundary.
    const module = await loader()
    return module.default as Awaited<
      ReturnType<Extract<ResourceLoaderFor<AreaResources, Name>, ResourceLoader>>
    >['default']
  }

  /**
   * Produces the manifest: the app-shell boot payload. It is built from the app
   * shell alone, without importing any resource, so answering it keeps boot cold.
   */
  toManifest(): Manifest {
    return {
      preferences: this.#preferences,
      areas: this.#areas,
    }
  }
}

export function defineApp<AreaResources extends Record<string, Record<string, ResourceLoader>>>(
  config: AppConfig<AreaResources>
) {
  return App.create(config)
}
