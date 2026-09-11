# 0171. Separate the markdown preview from the markdown display

- Status: Accepted; amends [[0165]]
- Date: 2026-09-11

## Context

[[0165]] gives the provider one `markdown` entry. The display of a stored markdown value
and the preview beside the markdown editor both draw through it, so the two cannot
differ.

The newsletter demo shows the limit of one entry. The editor writes an issue body in
Markdown. The preview beside the editor must show the email as it goes out: the subject
above the body, the template around it, the footer under it. The template and the
other fields are the host's. Backlit does not know them, and must not. The display of a
sent issue is a different case. It draws a stored string, has no form around it, and
draws no chrome.

One component cannot serve both. A component that draws the chrome draws it in a
table cell too. A component that draws the body only cannot show the email.

## Decision

**Two entries.** The provider gets a `markdownPreview` entry beside `markdown`. Each is
one component with a `source` prop. `markdown` draws a stored value. `markdownPreview`
draws the preview beside the editor, from the source the textarea holds right now, and
redraws on every change.

```ts
export type MarkdownPreviewComponent = React.ComponentType<{
  source: string
}>
```

An extension can set either entry. The host's entry is layered last, as for
`markdown`.

**The preview falls back to the display.** When no host and no extension sets
`markdownPreview`, the preview is the resolved `markdown` display. A host that sets one
entry sees its pipeline in both places. A host that wants the two to differ sets both.

**The preview renders inside the form.** The editor draws the preview inside the form
provider, where the textarea registers its path. A host's preview reads the other
fields through `useFormValues`, a hook that `@backlit/ui` exports:

```ts
export function useFormValues(): Record<string, unknown>
```

It returns the current values of the nearest form and re-reads on every change. The
host does not import react-hook-form itself. A second copy of that package would carry
a second context, and the host's read would see no form.

The hook throws `E_MISSING_FORM` outside a form. Backlit renders the preview inside the
form only, so a call outside one is a component in the wrong place.

**The email pipeline stays in the host.** Backlit gives the host the source and the
form. The host's preview turns them into the email, with the same template the host
uses at send time. Backlit does not render, sanitize, or frame the result.

## Consequences

- The sentence in [[0165]] that the preview cannot differ from the display no longer
  holds. It holds by default, and a host can change it.
- The built-in preview is unchanged: Streamdown, with no raw HTML.
- The newsletter demo closes its gap 2 with a host `markdownPreview` and no new field
  format. The sent issue page draws the stored Markdown through `markdown`, with the
  same pipeline the host registers there.
- A rendered HTML display in a sandboxed frame is not decided here. A host that stores
  HTML and must show it is a separate record.
