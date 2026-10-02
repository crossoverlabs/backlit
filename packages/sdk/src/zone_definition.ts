/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, ZoneNode } from '@backlit/contract'

import { toNodes } from './utils.ts'
import { ZoneBuilder } from './builders/zone.ts'
import type { RequestContext } from './request_context.ts'
import {
  E_INVALID_ZONE_ID,
  E_MISSING_CALLBACK,
  E_INVALID_ZONE_NAME,
  E_DUPLICATE_CALLBACK,
} from './errors.ts'
import type { ParamNames, StateAtoms, ValidZoneResponse, ZoneResolver } from './types.ts'

/** The characters a zone ID can hold: the alphabet of a state field name. */
const ZONE_ID = /^[A-Za-z0-9_-]+$/

/**
 * A zone registered on a resource ([[0208]]): an independent refresh unit
 * that a view or another zone embeds. A request for the zone goes to this
 * definition directly, and never runs a view resolver.
 *
 * The resource name, the zone name and the declared params are type
 * parameters, so an embed is checked against the params. `Produces` and
 * `Initial` come off the resolver: the node family the zone fits into, and
 * the initial data a host can give.
 */
export class ZoneDefinition<
  Resource extends string,
  Name extends string,
  Params extends ParamNames = readonly [],
  Atoms extends StateAtoms = {},
  Produces extends Block = Block,
  Initial = undefined,
> {
  /** The resource this zone belongs to. */
  readonly resource: Resource

  /** The zone's name, unique within its resource. */
  readonly name: Name

  /** The params this zone declares ([[0094]]), in address order. */
  readonly params: Params

  /** Runs on each resolution to build the zone's content; `undefined` until `use`. */
  #resolver: ZoneResolver<Params, Atoms, Produces, Initial> | undefined

  /** The state atoms this zone registered, when there are any ([[0123]]). */
  #atoms: Atoms | undefined

  /** Whether a zone request can reach this zone without a signed-in user ([[0204]]). */
  #isPublic = false

  /*
   * Puts the produced type on the instance, so two zones differ by what they
   * produce. Never read, never assigned.
   */
  declare private readonly __produces?: Produces

  /**
   * Takes the resource this zone belongs to, the zone's name, its declared
   * params, and the state atoms registered on it when there are any. The
   * name is part of the default ID, so it keeps to the ID's alphabet.
   */
  constructor(resource: Resource, name: Name, params: Params, atoms?: Atoms) {
    if (!ZONE_ID.test(name)) {
      throw new E_INVALID_ZONE_NAME([name])
    }

    this.resource = resource
    this.name = name
    this.params = params
    this.#atoms = atoms
  }

  /**
   * Attaches the resolver ([[0195]]). The resolver says what the zone
   * produces and which initial data it takes, so this `use` infers both,
   * the same way a lookup's `use` infers its fields.
   *
   * ```ts
   * const list = todos.zone('list', ['project']).use(async (ctx, zone, initial?: Todo[]) => { ... })
   * ```
   */
  use<ZoneProduces extends Block, ZoneInitial = undefined>(
    resolver: ZoneResolver<Params, Atoms, ZoneProduces, ZoneInitial>
  ): ZoneDefinition<Resource, Name, Params, Atoms, ZoneProduces, ZoneInitial> {
    if (this.#resolver !== undefined) {
      throw new E_DUPLICATE_CALLBACK(['zone', this.name, this.resource])
    }

    this.#resolver = resolver as unknown as ZoneResolver<Params, Atoms, Produces, Initial>
    return this as unknown as ZoneDefinition<
      Resource,
      Name,
      Params,
      Atoms,
      ZoneProduces,
      ZoneInitial
    >
  }

  /** Whether `use` gave this zone its resolver. The app checks it at load. */
  get hasCallback(): boolean {
    return this.#resolver !== undefined
  }

  /**
   * Marks this zone public ([[0204]]). A zone is private by default. The flag
   * applies to a request for the zone itself. An embedded zone runs inside
   * the request that embeds it, and the flag is not checked there.
   */
  public(): this {
    this.#isPublic = true
    return this
  }

  /** Whether `public` marked this zone public ([[0204]]). */
  get isPublic(): boolean {
    return this.#isPublic
  }

  /** The state atoms registered on this zone, or `undefined` for none. */
  get atoms(): Atoms | undefined {
    return this.#atoms
  }

  /**
   * The default ID for one set of args ([[0208]]): the resource, the zone
   * name, and the args, joined with `_`. Throws `E_INVALID_ZONE_ID` when an
   * arg holds a character the URL format cannot carry.
   */
  getDefaultId(args: readonly (string | number)[] = []): string {
    return ZoneDefinition.checkId([this.resource, this.name, ...args.map(String)].join('_'))
  }

  /**
   * Returns the ID when the URL format can carry it, and throws
   * `E_INVALID_ZONE_ID` when it cannot. An explicit ID and a default ID pass
   * through the same check.
   */
  static checkId(id: string): string {
    if (!ZONE_ID.test(id)) {
      throw new E_INVALID_ZONE_ID([id])
    }

    return id
  }

  /**
   * Builds the zone node under one ID, with the context made for this zone.
   * The ID is registered first, with the zone's own atoms, so a duplicate on
   * the page throws whether or not the resolver succeeds.
   */
  async resolve(
    ctx: RequestContext<'zone', Params>,
    id: string,
    initial?: Initial
  ): Promise<ZoneNode> {
    if (this.#resolver === undefined) {
      throw new E_MISSING_CALLBACK(['zone', this.name, this.resource])
    }

    ctx.fillParams(this.params)
    ctx.register(id, Object.values(this.#atoms ?? {}))

    const produced = await this.#resolver(ctx, new ZoneBuilder(id, this.#atoms), initial)
    const producers = Array.isArray(produced) ? produced : [produced]

    return {
      kind: 'zone',
      id,
      resource: this.resource,
      name: this.name,
      ...(ctx.args.length > 0 && { args: ctx.args }),
      slots: {
        content: await toNodes(producers, ctx),
      },
    } satisfies ZoneNode
  }

  /**
   * Resolves one zone request with the context the kernel created
   * ([[0109]]). The response is a success response that contains the zone
   * node ([[0100]]).
   */
  async respond(ctx: RequestContext<'zone', Params>, id: string): Promise<ValidZoneResponse> {
    return { kind: 'success', status: 200, node: await this.resolve(ctx, id) }
  }
}
