/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { UnWrapLazyImport } from '@poppinss/types'
import type {
  AppPreferences,
  Manifest,
  ManifestArea,
  NavigationEntry as ManifestNavigationEntry,
  SearchParams,
} from '@backlit/contract'

import {
  E_DUPLICATE_AREA,
  E_MISSING_CALLBACK,
  E_UNKNOWN_RESOURCE,
  E_DUPLICATE_RESOURCE,
  E_UNKNOWN_NAVIGATION_RESOURCE,
} from './errors.ts'
import type { Resource } from './resource.ts'
import type {
  AppConfig,
  Transport,
  AreaDefinition,
  ResourceLoader,
  NavigationEntry,
  MiddlewareLoader,
  BacklitExtension,
  ExtractResourceNames,
  ExtractResourceLoader,
} from './types.ts'
import { Kernel } from './kernel.ts'
import { ExtensionManager } from './extension_manager.ts'

/**
 * Everything registered under one admin: the resources, grouped into areas, and
 * the navigation pointing at them.
 *
 * The app owns the resource namespace. A name is unique across every area,
 * because a request addresses a resource by name alone.
 */
export class App<AreaResources extends Record<string, Record<string, ResourceLoader>>> {
  /** How the admin presents itself — its title, logo and colours. */
  #preferences: AppPreferences

  /**
   * Every area's resources in one flat map, since a request looks a resource up
   * by name alone. Areas are for authoring and navigation, never for addressing.
   */
  #resources: Record<string, ResourceLoader> = {}

  /**
   * Which area each resource came from, kept for the duplicate check.
   */
  #resourceAreas: Record<string, string> = {}

  /**
   * App areas and their resources + nav
   */
  #areas: Record<string, ManifestArea> = {}

  /** The extensions this app installed, and how each of them identifies itself. */
  #extensions = new ExtensionManager()

  /** Runs each request: context, middleware, address, resolver ([[0109]]). */
  #kernel: Kernel

  /**
   * Builds the manifest entry of one navigation entry. The entry must point at
   * a resource of the area that holds it, whether it is in a group or not.
   */
  #toEntry(entry: NavigationEntry<string>): ManifestNavigationEntry {
    if (!Object.hasOwn(this.#resources, entry.resource)) {
      throw new E_UNKNOWN_NAVIGATION_RESOURCE([entry.label, entry.resource])
    }

    return {
      label: entry.label,
      resource: entry.resource,
      view: entry.view,
      ...(entry.icon !== undefined && { icon: entry.icon }),
    }
  }

  /**
   * Registers one area: its resources go into the flat map, and its menu
   * into the manifest. Two areas cannot have one name, and two areas cannot
   * register one resource ([[0207]]).
   */
  #registerArea(area: string, { label, icon, resources, navigation }: AreaDefinition) {
    if (Object.hasOwn(this.#areas, area)) {
      throw new E_DUPLICATE_AREA([area])
    }

    const resourceNames = Object.keys(resources)

    for (const name of resourceNames) {
      const claimedBy = this.#resourceAreas[name]
      if (claimedBy !== undefined) {
        throw new E_DUPLICATE_RESOURCE([name, claimedBy, area])
      }
      this.#resources[name] = resources[name]!
      this.#resourceAreas[name] = area
    }

    this.#areas[area] = {
      label,
      ...(icon !== undefined && { icon }),
      resources: resourceNames,
      navigation: navigation.map((item) =>
        'items' in item
          ? { label: item.label, items: item.items.map((entry) => this.#toEntry(entry)) }
          : this.#toEntry(item)
      ),
    }
  }

  /**
   * The config is taken at its erased shape, because registering areas is the
   * same work whichever resources they hold. The class keeps the generic for
   * `loadResource`, the one place the exact map is worth having.
   */
  constructor(config: {
    preferences?: AppPreferences
    extensions?: BacklitExtension[]
    middleware?: MiddlewareLoader[]
    areas: Record<string, AreaDefinition>
  }) {
    this.#preferences = config.preferences ?? {}

    /**
     * Extensions run first, so that a resource can be written against a builder
     * one of them adds. Nothing depends on that ordering today, since resources
     * sit behind lazy imports and none of them has run yet, but it is the order
     * the app reads in and the one that would matter if that changed.
     */
    for (const extension of config.extensions ?? []) {
      this.#extensions.install(extension)
    }

    /**
     * The app areas register first, then the extension areas in install
     * order, so the manifest shows them in that order ([[0207]]).
     */
    for (const [area, definition] of Object.entries(config.areas)) {
      this.#registerArea(area, definition)
    }
    for (const [area, definition] of this.#extensions.areas()) {
      this.#registerArea(area, definition)
    }

    /**
     * The extension middleware runs before the app middleware, so an app
     * middleware reads the values an extension sets, such as `ctx.user`
     * ([[0207]]).
     */
    this.#kernel = new Kernel(this.#resources, [
      ...this.#extensions.middleware(),
      ...(config.middleware ?? []),
    ])
  }

  /** Serves one view request through the kernel ([[0109]]). */
  renderView(
    resource: string,
    view: string,
    args?: string[],
    transport?: Transport,
    search?: SearchParams
  ) {
    return this.#kernel.renderView(resource, view, args, transport, search)
  }

  /** Serves one zone request through the kernel ([[0109]], [[0208]]). */
  renderZone(
    resource: string,
    zone: string,
    args?: string[],
    id?: string,
    transport?: Transport,
    search?: SearchParams
  ) {
    return this.#kernel.renderZone(resource, zone, args, id, transport, search)
  }

  /** Runs one action through the kernel ([[0109]]). */
  handleAction(
    resource: string,
    action: string,
    payload: unknown,
    args?: string[],
    transport?: Transport
  ) {
    return this.#kernel.handleAction(resource, action, payload, args, transport)
  }

  /** Serves one lookup request through the kernel ([[0109]], [[0154]]). */
  handleLookup(
    resource: string,
    lookup: string,
    searchQuery: string,
    args?: string[],
    transport?: Transport
  ) {
    return this.#kernel.handleLookup(resource, lookup, searchQuery, args, transport)
  }

  /**
   * The names of every resource the app registered, across all areas. No
   * resource is imported to answer it. An agent tool builder walks the list
   * and loads each one.
   */
  resourceNames(): string[] {
    return Object.keys(this.#resources)
  }

  /**
   * Runs a resource's import and returns it, typed as it was registered. Until
   * this is called the app holds only the name, so no resource module has run.
   *
   * A view, a zone, an action, or a lookup of the loaded resource that has no
   * callback is refused here ([[0195]]), so a forgotten `use` fails at the
   * first request to the resource and names the definition.
   */
  async loadResource<Name extends ExtractResourceNames<AreaResources>>(
    name: Name
  ): Promise<UnWrapLazyImport<ExtractResourceLoader<AreaResources, Name>>> {
    const loader = this.#resources[name]
    if (!loader) {
      throw new E_UNKNOWN_RESOURCE([name])
    }

    const module = await loader()
    const resource = module.default as Resource<string, readonly []>

    for (const [kind, definitions] of [
      ['view', resource.views()],
      ['zone', resource.zones()],
      ['action', resource.actions()],
      ['lookup', resource.lookups()],
    ] as const) {
      for (const definition of definitions) {
        if (!definition.hasCallback) {
          throw new E_MISSING_CALLBACK([kind, definition.name, resource.name])
        }
      }
    }

    return resource as UnWrapLazyImport<ExtractResourceLoader<AreaResources, Name>>
  }

  /**
   * The payload the client boots from: the preferences, each area's resource
   * names and menu, and the extensions installed. It is built from what the app
   * was registered with, so no resource is imported to answer it.
   */
  toManifest(): Manifest {
    return {
      preferences: this.#preferences,
      areas: this.#areas,
      extensions: this.#extensions.list(),
    }
  }
}

/**
 * Defines the app from its areas.
 */
export function defineApp<AreaResources extends Record<string, Record<string, ResourceLoader>>>(
  config: AppConfig<AreaResources>
) {
  return new App<AreaResources>(config)
}
