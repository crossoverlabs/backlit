import type { Theme } from 'overtype'

/**
 * The OverType theme, built from our own tokens.
 *
 * OverType writes each colour of a theme straight into a CSS declaration, so
 * a value of `var(--foreground)` becomes `--text: var(--foreground)` and
 * resolves where it is used, not where it is written. Our tokens sit on the
 * root element, and both theme axes sit there too: the palette on a
 * `data-theme` attribute, the mode on a `light` or `dark` class. The editor
 * is a child of that element, so it reads the values that are current.
 *
 * The result is one theme object that never changes. A page that changes its
 * theme at run time re-colours the editor through the cascade, so nothing
 * listens for the change and nothing is applied again.
 *
 * The names are OverType's own, and its stylesheet scopes them to its
 * `.overtype-*` classes. They do not meet our tokens.
 *
 * The tokens must be the raw ones, such as `--foreground`. The `--color-*`
 * names are Tailwind's, and `@theme inline` writes no property for them, so
 * `var(--color-foreground)` answers with nothing.
 */
export const overTypeTheme: Theme = {
  name: 'backlit',
  colors: {
    /* The page behind the text, and the bar behind the toolbar. */
    bgPrimary: 'var(--background)',
    bgSecondary: 'var(--muted)',

    /* The text itself. */
    text: 'var(--foreground)',
    textPrimary: 'var(--foreground)',
    textSecondary: 'var(--muted-foreground)',
    placeholder: 'var(--muted-foreground)',

    /* The caret, and the block behind selected text. The selection must let
       the text show through, so it is mixed with transparent. */
    cursor: 'var(--foreground)',
    selection: 'color-mix(in oklch, var(--accent) 24%, transparent)',

    /* Marks that carry meaning: headings, strong text and emphasis keep the
       text colour, because the shape already reports the mark. */
    h1: 'var(--foreground)',
    h2: 'var(--foreground)',
    h3: 'var(--foreground)',
    strong: 'var(--foreground)',
    em: 'var(--foreground)',
    del: 'var(--muted-foreground)',
    link: 'var(--accent)',

    /* The characters that make the mark, such as the `#` of a heading. They
       stay quiet, because the text they mark is the message. */
    syntax: 'var(--muted-foreground)',
    syntaxMarker: 'var(--muted-foreground)',
    listMarker: 'var(--muted-foreground)',
    rawLine: 'var(--muted)',

    /* Blocks.

       The ground of code is mixed from the text colour, not taken from a
       token. The editor has no ground of its own, so it sits on the page. A
       light token such as `--muted` is too near the page to show, and a fixed
       colour is wrong in one of the two modes. A mix with the text colour
       moves with the mode, so the block shows in both.

       The same ground paints the fence lines and the block between them, so
       the three read as one. */
    code: 'var(--foreground)',
    codeBg: 'color-mix(in oklch, var(--foreground) 6%, var(--background))',
    blockquote: 'var(--muted-foreground)',
    border: 'var(--border)',
    hr: 'var(--border)',

    /* The primary colour, and the states of a control. */
    primary: 'var(--primary)',
    hoverBg: 'var(--accent)',

    /* OverType's own toolbar is off, because we draw our own. These values
       are here so that a caller who turns it on does not get its colours. */
    toolbarBg: 'var(--background)',
    toolbarBorder: 'var(--border)',
    toolbarIcon: 'var(--muted-foreground)',
    toolbarHover: 'var(--accent)',
    toolbarActive: 'var(--accent)',
  },
}
