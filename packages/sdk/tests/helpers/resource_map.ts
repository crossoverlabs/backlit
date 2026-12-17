/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ResourceModule } from '../../src/main.ts'

/**
 * Record each resource import in `imports`. The first attempt to load the
 * unstable resource rejects with `unstableError`. Later attempts load
 * `invoices` so tests can verify that a failed import can be retried.
 */
export function countedResourceMap() {
  const imports: string[] = []
  const unstableError = new Error('The disk is busy')

  const resources = {
    invoices: () => {
      imports.push('invoices')
      return import('../fixtures/resources/invoices.ts')
    },
    customers: () => {
      imports.push('customers')
      return import('../fixtures/resources/customers.ts')
    },
  }

  const misnamedResources = {
    customers: () => {
      imports.push('customers')
      return import('../fixtures/resources/clients.ts')
    },
  }

  const unstableResources = {
    invoices: () => {
      imports.push('invoices')
      return imports.length === 1
        ? Promise.reject(unstableError)
        : import('../fixtures/resources/invoices.ts')
    },
  }

  const noDefaultResources = {
    invoices: () => {
      imports.push('invoices')
      return import('../fixtures/resources/no_default.ts') as unknown as Promise<ResourceModule>
    },
  }

  return {
    imports,
    unstableError,
    resources,
    misnamedResources,
    unstableResources,
    noDefaultResources,
  }
}
