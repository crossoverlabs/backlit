/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useData } from './data_provider.tsx'
import { useManifest } from './use_manifest.ts'

/**
 * Return the path of the manifest’s home view under `basePath`. Before the
 * manifest loads, return the base path (or `'/'` when empty).
 */
export function useHomePath(): string {
  const { viewPaths } = useData()
  const { manifest } = useManifest()

  if (manifest === null) {
    return viewPaths.base === '' ? '/' : viewPaths.base
  }

  return viewPaths.pathOf(manifest.home)
}
