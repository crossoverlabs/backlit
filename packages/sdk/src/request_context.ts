/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { HttpErrorStatusCode, Tone, ValidationError } from '@backlit/contract'

import { E_ACTION_FAILED, E_DUPLICATE_ZONE, E_MISSING_PARAMS } from './errors.ts'
import type { ParamNames, ParamValues, RequestContextOptions, RequestKind } from './types.ts'
import {
  ErrorResponseBuilder,
  RedirectResponseBuilder,
  RefreshResponseBuilder,
  SuccessResponseBuilder,
} from './response.ts'

/** Shared state and response helpers for one request. */
export class RequestContext<
  Kind extends RequestKind = RequestKind,
  Params extends ParamNames = ParamNames,
  Data = Kind extends 'action' ? unknown : never,
  SearchQuery = Kind extends 'lookup' ? string : never,
> {
  readonly kind: Kind
  readonly resource: string
  readonly name: string
  readonly args: string[]
  readonly paramValues: ParamValues<Params>
  declare readonly searchQuery: SearchQuery

  #data?: Data

  readonly #zones = new Set<string>()

  constructor(request: RequestContextOptions<Kind, Params, Data, SearchQuery>) {
    this.kind = request.kind
    this.resource = request.resource
    this.name = request.name
    this.args = request.args ?? []
    this.paramValues = request.paramValues ?? ({} as ParamValues<Params>)

    if ('data' in request) {
      this.#data = request.data
    }
    if ('searchQuery' in request) {
      this.searchQuery = request.searchQuery
    }
  }

  /**
   * For an action, the payload. The kernel sets the parsed body at creation,
   * so middleware can read it. The definition replaces it with the schema's
   * validated output before the handler runs ([[0109]]), so a handler always
   * reads validated data.
   */
  get data(): Data {
    return this.#data as Data
  }

  /**
   * Fills the declared param values from the args ([[0109]]). The definition
   * calls this when its resolver runs — the kernel created the context before
   * any definition was known. Throws when the args do not cover every name.
   */
  fillParams(names: ParamNames): void {
    if (this.args.length < names.length) {
      throw new E_MISSING_PARAMS([this.resource, this.name])
    }

    Object.assign(
      this.paramValues,
      Object.fromEntries(names.map((name, index) => [name, this.args[index]]))
    )
  }

  /**
   * Replaces the payload with the schema's validated output ([[0109]]). The
   * action definition calls this after its schema passed, before the handler
   * runs.
   */
  fillData(data: Data): void {
    this.#data = data
  }

  /** Records a zone name and rejects a duplicate name. */
  register(zone: string): void {
    if (this.#zones.has(zone)) {
      throw new E_DUPLICATE_ZONE([zone])
    }

    this.#zones.add(zone)
  }

  /** Rejects a request with validation errors. */
  fail(rejection: string | Record<string, string>, options?: { code?: string }): never {
    const errors: ValidationError[] =
      typeof rejection === 'string'
        ? [{ message: rejection }]
        : Object.entries(rejection).map(([path, message]) => ({ path, message }))

    const error = new E_ACTION_FAILED([`${this.resource}/${this.name}`], { cause: errors })
    if (options?.code !== undefined) {
      error.code = options.code
    }

    throw error
  }

  /** Creates a success response with one notification. */
  notify(
    notification: string | { text: string; title?: string; tone?: Tone }
  ): SuccessResponseBuilder {
    return new SuccessResponseBuilder().notify(notification)
  }

  /** Creates a redirect response. */
  redirect(resource: string, view: string, args?: (string | number)[]): RedirectResponseBuilder {
    return new RedirectResponseBuilder(resource, view, args)
  }

  /** Creates a refresh response. */
  refresh(...zones: string[]): RefreshResponseBuilder {
    return new RefreshResponseBuilder(zones)
  }

  /** Creates an expected error response ([[0100]]). */
  error(status: HttpErrorStatusCode, code: string): ErrorResponseBuilder {
    return new ErrorResponseBuilder(status, code)
  }
}
