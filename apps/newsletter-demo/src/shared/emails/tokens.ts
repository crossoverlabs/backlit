/**
 * The colours and the fonts of the application theme (`src/client/theme.css`),
 * for the emails. An email has no style sheet of the application, so the
 * values are repeated here. The shells and the Markdown body both read them.
 */

export const emailColors = {
  'page': '#F7F6F3',
  'card': '#FFFFFF',
  'fg': '#1F1D1A',
  'fg-2': '#6B675F',
  'fg-3': '#7A756C',
  'border': '#E8E5DE',
  'rule': '#EFECE6',
  'link': '#D9480F',
} as const

/** No web font is loaded, so an inbox without Newsreader or Geist draws the next font of the stack. */
export const emailFonts = {
  serif: ['Newsreader', 'Georgia', "'Times New Roman'", 'serif'],
  sans: ['Geist', 'system-ui', '-apple-system', "'Segoe UI'", 'Arial', 'sans-serif'],
} as const
