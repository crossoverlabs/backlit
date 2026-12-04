# Writing the public docs

These rules apply to each page in `docs/`.

## Write for the developer

Write from the view of a developer who uses Backlit. Explain what a feature is for and how to use it, not how Backlit builds it.

## Write in plain English

Explain each rule in full sentences. Do not compress a rule into a short sentence that the reader must decode.

- Not allowed: "The `enableWhen` condition of a block of fields applies to each field in the block that has no `enableWhen` of its own. The condition of the field wins."
- Allowed: "When you call `enableWhen` on a block of fields, the condition is shared by all the fields inside the block. However, if a field inside the block has its own `enableWhen` condition, the field uses its own condition instead of the block's condition."

After a rule, show it with an example, and introduce the example with "In the following example, …".

## Name what the API returns

Call each object by what the API returns. `form()` returns a form instance, so write "the form instance", not "the form".

- Not allowed: "You create a condition by calling `when` on the form."
- Allowed: "You create a condition by calling the `when` method on the form instance."

## Name conditions as yes/no statements

Name a variable that holds a condition as a yes/no statement, with an `is` or `has` prefix. The name then reads as a sentence after `revealWhen` or `enableWhen`.

- Not allowed: `revealWhen(byPhone)`, `enableWhen(ships)`
- Allowed: `revealWhen(isPhoneOrder)`, `enableWhen(isShipping)`

A name that already reads as a statement can keep its verb, such as `needsReview`.

## Keep examples focused

Show only the lines that the section is about. Leave out imports, schemas and unrelated fields.

Highlight the key lines with `// [!code highlight]` at the end of the line. oxfmt moves the comment to its own line when the line ends with `(`. Check the markers after you format, and put each one back on its line, or leave it out.
