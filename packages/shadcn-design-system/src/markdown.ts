/* =========================================================================
   The markdown entry point.

   The editor carries OverType, which is about 56 kB gzipped, nearly twice
   the size of the rest of the design system. It is a separate entry point so
   that a host which imports a button does not pay for an editor.

   Import it from `@backlit/shadcn-design-system/markdown`.
   ========================================================================= */

export * from './components/ui/markdown_editor.tsx'
export * from './lib/overtype_theme.ts'
