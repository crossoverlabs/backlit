/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useManifest } from '../queries/use_manifest.ts'
import { useBrowserUrls } from '../router/router_provider.tsx'

/**
 * Return the path of the manifest’s home view under `basePath`. Before the
 * manifest loads, return the base path (or `'/'` when empty).
 */
export function useHomePath(): string {
  const urls = useBrowserUrls()
  const { manifest } = useManifest()

  if (manifest === null) {
    return urls.basePath === '' ? '/' : urls.basePath
  }

  return urls.viewPath(manifest.home)
}
