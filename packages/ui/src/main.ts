/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * What `@backlit/ui` exports: the component that renders a node and the context
 * it reads, the runtime an application wraps itself in, the shell and sidebar,
 * the default page for a view, and the hooks that fetch. Field renderers, node
 * renderers and types are importable from their own subpaths.
 */

export * from './node.tsx'
export * from './context.ts'
export * from './elements/main.ts'
export { BacklitApp } from './app.tsx'
// `BacklitApp` mounts the theme provider ([[0185]]). The host puts this script
// in its document, because only the document can set the mode before the first paint.
export { getThemeScript } from '@backlit/shadcn-design-system'
export { BacklitViewPage } from './pages/view_page.tsx'
export { builtinCharts } from './charts/registry.tsx'
export {
  useArea,
  useBanner,
  useFormValues,
  useManifest,
  useSearchParams,
  useView,
  useZone,
  useZoneRefresh,
} from './hooks.ts'
export { BannerStore } from './banner.ts'
export { parseSearchParams, stringifySearchParams } from './search_params.ts'
