/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Assert } from '@japa/assert'
import { InvalidArgumentsException } from '@poppinss/exception'

import { countedResourceMap } from './resource_map.ts'
import { defineApp, type AppDefinition, type ResourceMap } from '../../src/main.ts'

/**
 * Gives the definition of an app with a valid value for each option, and
 * the values that the test gives in their place.
 */
export function definitionWith(options: Record<string, unknown>): AppDefinition<ResourceMap> {
  const { resources } = countedResourceMap()
  return {
    title: 'Acme admin',
    resources,
    home: { resource: 'invoices', view: 'index' },
    navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    ...options,
  } as AppDefinition<ResourceMap>
}

/**
 * Asserts that `defineApp` refuses the definition with
 * `InvalidArgumentsException` and the full message.
 */
export function assertRefused(assert: Assert, definition: unknown, message: string) {
  assert.plan(2)
  try {
    defineApp(definition as AppDefinition<ResourceMap>)
  } catch (failure) {
    assert.instanceOf(failure, InvalidArgumentsException)
    assert.equal((failure as Error).message, message)
  }
}
