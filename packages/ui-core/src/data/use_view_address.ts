/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewTargetAddress } from '@usebacklit/protocol'
import { useMemo } from 'react'

import { useRouter } from '../router/router.tsx'
import { useData } from './data_provider.tsx'
import { useManifest } from './use_manifest.ts'

/**
 * Gives the view address of the current location of the router adapter, or
 * `null` when the location is not the path of a view. The path of a view is
 * `<basePath>/<resource>/<view>/<args...>`. `<basePath>` alone gives the
 * home view of the manifest, and `null` until the manifest comes.
 */
export function useViewAddress(): ViewTargetAddress | null {
  const { viewPaths } = useData()
  const { pathname } = useRouter().useLocation()
  const { manifest } = useManifest()
  const home = manifest === null ? null : manifest.home

  return useMemo(() => viewPaths.addressOf(pathname, home), [viewPaths, pathname, home])
}
