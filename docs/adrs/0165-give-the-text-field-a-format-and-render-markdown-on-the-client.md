# 0165. Give the text field a format and render markdown on the client

- Status: Accepted; amends [[0001]], [[0084]], and the text parts of [[0119]]; adds a
  registry under [[0020]] and [[0031]]; amended by [[0171]]
- Date: 2026-09-11

## Context

The text field carries email, URL, and phone as display variants. The text input reads
the display variant to pick the input type. A display variant says how a value is
shown. Email, URL, and phone say what the value is. The date field had the same
problem, and [[0158]] fixed it with a `precision` that says what the value is and
leaves the display variant to say how it is shown.

The newsletter demo needs a Markdown value: an issue body that an editor writes with a
live preview and that a page shows rendered. Markdown is a string on the wire in every
role. A new field kind would cost a remapper for each role, a primitive for each role,
and a filter branch, and would change no data. [[0001]] adds a kind only when the value
has a different data structure or behavior.

Two questions remained. The first is where the Markdown becomes HTML: on the server
before the response, or in the browser. The second is whose pipeline renders it. A
host can want a pipeline with custom components, such as comark's
`::alert{type="warning"}` blocks, for a page and for an email that go out of the same
source. Backlit must not choose a Markdown library for the host, the same way it does
not choose a database.

## Decision

**Format.** The text field gets an optional `format`. It says what the string is.

```ts
export interface TextFormats {
  email: 'email'
  url: 'url'
  phone: 'phone'
  markdown: 'markdown'
}

export type TextFormat = TextFormats[keyof TextFormats]

export type TextField = FieldBase &
  GetFieldRoleOptionsFor<'text'> & {
    kind: 'text'
    format?: TextFormat
  }
```

Email, URL, and phone move from `displayVariant` to `format`. The text display
variants become `never`. The input variants stay `input` and `textarea`. The registry
is an interface, so an extension can add a format.

**Derivation.** The input control derives from the format, as the date input derives
from the precision. The input variant only refines it.

| Format     | Display                             | Input when no variant is set          |
| ---------- | ----------------------------------- | ------------------------------------- |
| none       | the string                          | a single-line input                   |
| `email`    | unchanged                           | a single-line input of type `email`   |
| `url`      | unchanged                           | a single-line input of type `url`     |
| `phone`    | unchanged                           | a single-line input of type `tel`     |
| `markdown` | rendered through the markdown renderer | the markdown editor                |

The markdown editor is a textarea beside a preview. The textarea registers its path
with the form and the DOM owns the value, as [[0088]] and [[0152]] require. The preview
watches the current value of that path, the way conditions read current form data in
[[0145]], and renders it through the markdown renderer. `inputVariant: 'textarea'` on a
markdown field edits the raw string with no preview.

**Client rendering.** The wire value of a markdown field is the Markdown source in
every role. No remapper renders it. The remappers are unchanged. The browser renders
the source when it draws the display and when it draws the preview. Both go through
one component, so the preview cannot differ from the display.

**Renderer registry.** The provider gets a `markdown` entry beside `primitives`,
`blocks`, and `icons`. Its value is one component that receives the source string and
returns the rendered content. The built-in fallback renders with Streamdown, which the
design system already carries for the chat block. A host replaces the entry to use its
own pipeline. A host that registers comark with its React components gets those
components in every markdown display, in every editor preview, and, with the same
component names on the server, in the HTML it produces itself.

The fallback renderer does not render raw HTML blocks inside the Markdown. A host that
needs raw HTML registers its own renderer and owns the sanitization.

**Not markdown.** A pipeline that must run on the server, because it reads data that
only the server has, does not produce a markdown field. It produces HTML. An HTML
format with a sanitized display is a separate decision. A server-rendered HTML preview
in a frame, such as the rendered email of the newsletter demo, is also separate.

## Consequences

- A format is a value option on the text field, like a precision on the date field.
  [[0001]] gains the same exception for text.
- The display variant on a text field says only how the value is shown. Today it says
  nothing, because no text display variant exists.
- `displayVariant: 'email'`, `'url'`, and `'phone'` become `format` in every demo, the
  playground, the reference docs, and the field docblocks.
- The display of email, URL, and phone does not change in this record. A link still
  comes from `link` on the field.
- A markdown value is Markdown for every renderer. A non-web renderer and an agent read
  it as is.
- The chat block draws assistant text with Streamdown directly. It can move to the
  `markdown` entry so a host's components work in the chat too. That is a separate
  change.
- A markdown value in a table cell or a list row renders as formatted blocks. A summary
  role with an excerpt, as [[0119]] describes, is the answer when a screen needs it.
  The newsletter demo shows the subject and the preview text in its lists, so no
  markdown reaches a cell.
- The text filter is unchanged. It filters the source string.
