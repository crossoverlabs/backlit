/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useCallback } from 'react'

import type { RefreshTarget } from '../types.ts'
import { useData } from './data_provider.tsx'

/**
 * Gives a function that reloads views and zones, with the meaning of the
 * `refresh` response (decision 0047).
 *
 * - With no target, it reloads the views on the page.
 * - With `{ zones }`, it reloads the zones with these IDs.
 * - With a view address, it reloads that view.
 *
 * The returned promise resolves when the reloaded content has come. A
 * second refresh of a view or a zone cancels its running request, and the
 * rules of the nested zones apply.
 */
export function useRefresh(): (target?: RefreshTarget) => Promise<void> {
  const { client, zones } = useData()

  return useCallback(
    async (target?: RefreshTarget) => {
      if (target === undefined) {
        await client.invalidateQueries({ queryKey: ['view'] })
        return
      }
      if ('zones' in target) {
        await Promise.all(
          target.zones.map((id) =>
            client.invalidateQueries({ queryKey: zones.keyOf(id), exact: true })
          )
        )
        return
      }
      await client.invalidateQueries({
        queryKey: ['view', target.resource, target.view, ...(target.args ?? [])],
        exact: true,
      })
    },
    [client, zones]
  )
}
