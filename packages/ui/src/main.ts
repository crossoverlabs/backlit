/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * The public surface of `@backlit/ui`: the node dispatcher and its context, plus
 * the app runtime a host mounts — `BacklitApp`, the manifest-driven navigation,
 * the default collection page, and the data hooks. Primitives, blocks and types
 * keep their own subpaths.
 */

export * from './node.tsx'
export * from './context.ts'
export { BacklitApp } from './app.tsx'
export { BacklitNavigation } from './elements/navigation.tsx'
export { BacklitCollectionPage } from './pages/collection_page.tsx'
export { defaultIcons } from './icons/registry.ts'
export { useArea, useManifest, useView, useZone, useZoneRefresh } from './hooks.ts'
