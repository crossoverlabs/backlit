/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The helpers of `ctx`, such as `ctx.redirect`, are macros of `sdk` on the
 * `Context` of `foundation`. The import adds them.
 */
import './responses.ts'

export { ActionDefinition, ViewDefinition, ZoneDefinition } from './definitions.ts'
export { defineResource, Resource } from './resource.ts'
