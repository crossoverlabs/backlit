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

import { createResourceMapsWithImportLog } from './resource_map.ts'
import { defineApp, type AppDefinition, type ResourceMap } from '../../src/main.ts'

/**
 * Start with a valid app definition and apply the supplied overrides.
 */
export function createAppDefinition(options: Record<string, unknown>): AppDefinition<ResourceMap> {
  const { resources } = createResourceMapsWithImportLog()
  return {
    title: 'Acme admin',
    resources,
    home: { resource: 'invoices', view: 'index' },
    navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    ...options,
  } as AppDefinition<ResourceMap>
}

/**
 * Check that `defineApp` throws `InvalidArgumentsException` with the expected message.
 */
export function assertInvalidAppDefinition(assert: Assert, definition: unknown, message: string) {
  assert.plan(2)
  try {
    defineApp(definition as AppDefinition<ResourceMap>)
  } catch (failure) {
    assert.instanceOf(failure, InvalidArgumentsException)
    assert.equal((failure as Error).message, message)
  }
}
