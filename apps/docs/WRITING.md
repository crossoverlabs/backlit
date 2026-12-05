# Writing the public docs

These rules apply to each page in `docs/`.

## Write for the developer

Write from the view of a developer who uses Backlit. Explain what a feature is for and how to use it, not how Backlit builds it.

## Show what the developer uses

A page shows three things: the SDK code, the protocol output, and the visual result. Do not document `design-system` on its own. What a component of `design-system` accepts, and how it works, is a low-level detail.

## Write in plain English

Explain each rule in full sentences. Do not compress a rule into a short sentence that the reader must decode.

- Not allowed: "The `enableWhen` condition of a block of fields applies to each field in the block that has no `enableWhen` of its own. The condition of the field wins."
- Allowed: "When you call `enableWhen` on a block of fields, the condition is shared by all the fields inside the block. However, if a field inside the block has its own `enableWhen` condition, the field uses its own condition instead of the block's condition."

After a rule, show it with an example, and introduce the example with "In the following example, …".

## Name what the API returns

Call each object by what the API returns. `form()` returns a form instance, so write "the form instance", not "the form".

- Not allowed: "You create a condition by calling `when` on the form."
- Allowed: "You create a condition by calling the `when` method on the form instance."

## Field roles and their variants

A field has three built-in roles. Describe each role with these meanings:

- `summary`: how the value of a field shows in a list-style view, such as a table or a timeline. It is the default for those views.
- `detail`: how the value of a field shows on the page of one record, usually the show page that uses the datalist block. The value shows in full, no matter its length.
- `input`: how the user edits the value of a field in a form.

Name each variant by its role: "Summary role variants", "Detail role variants" and "Input role variants". Do not write only "variants", and do not write "display variants".

- Not allowed: "A boolean field has the variants `check` and `badge`."
- Allowed: "A boolean field has the Summary role variants `check` and `badge`."

## Name conditions as yes/no statements

Name a variable that holds a condition as a yes/no statement, with an `is` or `has` prefix. The name then reads as a sentence after `revealWhen` or `enableWhen`.

- Not allowed: `revealWhen(byPhone)`, `enableWhen(ships)`
- Allowed: `revealWhen(isPhoneOrder)`, `enableWhen(isShipping)`

A name that already reads as a statement can keep its verb, such as `needsReview`.

## Keep examples focused

Show only the lines that the section is about. Leave out imports, schemas and unrelated fields.

Highlight the key lines with `// [!code highlight]` at the end of the line. oxfmt moves the comment to its own line when the line ends with `(`. Check the markers after you format, and put each one back on its line, or leave it out.

## Say "normalize" for the conversion of a value

When Backlit turns a stored value into the value that it sends, write "normalize". Backlit, a field kind and a remapper normalize the stored value. Do not write "read" for this, because Backlit does not take the value as it is. It changes the value into one shape.

- Not allowed: "A boolean field reads `"1"` as true."
- Allowed: "A boolean field normalizes `"1"` to `true`."

Keep "read" for a value that is taken as it is, such as "A field reads one key of a record".

## Name what does the work

Make the subject of each sentence the thing that does the action: your code, a remapper, a component, the SDK or the UI. Do not give an action to a thing that cannot do it, such as "the app", "the browser", "a table" or "a field kind".

- Not allowed: "The app turns `"t"` and `"f"` into booleans."
- Allowed: "Your remapper converts `"t"` to `true` and `"f"` to `false`."
