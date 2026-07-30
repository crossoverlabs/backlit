# 0083. A form binds to its action's schema; names are checked, never restated

- Status: Accepted
- Date: 2026-07-30

## Context

An action is the dumbest layer in Backlit — a function and a standard schema, with every other concern
inside the callback. It stays that way because a form is only one of its callers: an MCP tool invokes
it, an agent invokes it, and a form is a third. Folding validation into the form would mean the form is
the only caller that gets validated.

That separation has a cost, and it is the one an author feels first: the validation schema is written,
then the form is written, and the field names in the second have to match the keys in the first. A typo
compiles and fails at submit.

Three positions exist and the industry has shipped all of them.

The **schema generates the form** — RJSF, autoform, every JSON-Schema form builder. Drift is
impossible and presentation is gone; the schema does double duty as structure and behaviour, which is
where RJSF's problems come from. This is also the opposite of Backlit's premise, where a view is
authored.

The **two are written independently** and matched by eye. This is the cost stated above.

The **schema owns the names and the form's references are checked against it** — Conform's field
inference, `zodResolver`'s inferred types. No generation, full authoring control, and a mismatch is a
compile error.

## Decision

**A form is created from its action, and its field names are checked against that action's input.**

```ts
const placeOrder = orders.action('place', schema, async (payload, ctx) => { … })

const form = createForm.for(placeOrder)   // carries InferInput<typeof schema>

form.fields(...orders.pick('taxId', 'channel'))   // ✓ both keys exist in the schema
form.fields(...orders.pick('shipCity'))           // ✗ compile error — not in the schema
```

Nothing is generated. The schema is the source of truth for *what may be submitted*; the form remains
the source of truth for what is shown, in what order, with what labels.

**The machinery for this already exists.** [[0011]] makes a field builder carry its name in its type,
so `orders.pick('taxId')` returns a builder whose type says `'taxId'`, and a form generic over the
action's input can refuse a name that input does not have. This is the deterministic gate `shaping.md`
says the type-safe authoring layer is for.

**The check is one-directional.** Every field on the form must exist in the schema's input; the reverse
is legitimate — a key in the input with no field is a default, or something the server injects. So it
is `fields ⊆ input`, and the unfilled remainder is at most a warning.

**A field with no counterpart on any resource is licensed by the schema alone.** A `confirmPassword`
exists to be validated and is stored nowhere, so nothing in the resource can vouch for it. The action's
input can, and that is the binding earning its keep on the first line of a real form.

## Consequences

- **The gate is compile-time only, and cannot be otherwise.** Standard Schema exposes `validate()` and
  type-level inference through `~standard.types`, and **no runtime introspection at all** — an object
  schema's keys cannot be enumerated. Conform reaches into Zod's internals to derive HTML constraints,
  which is to say it leaves the standard to do it. So Backlit can check the binding as it compiles and
  can never verify it at runtime, and could not auto-derive a form from a schema even if this record
  wanted one. That is the right tier: [[0075]] already carries its invariants in the declaration form
  rather than in a check.
- **Conditional requiredness moves into the schema, where it belongs.** A form whose shipping address
  is revealed by a toggle cannot have `shipAddress` unconditionally required; the schema needs a
  discriminated union on the toggle. That is more schema work and it is correct work — the condition and
  the requirement are one fact and now have one home.
- **Conditionality itself is not checked, and this is the asymmetry to know about.** Field *names* are
  verified; whether the schema's requiredness agrees with the form's reveal conditions cannot be, for
  the runtime-introspection reason above. A disagreement surfaces as a confusing submit failure. No way
  around it is known.
- **A zone's `needs` are typed by the same binding.** Once the form carries the action's input type,
  `needs: ['lines', 'shipTo.postcode']` can be constrained to paths into it ([[0081]]), so the draft a
  zone callback receives is typed rather than `unknown`. One binding closes both questions.
- **The action is unchanged.** It gains no knowledge of forms, keeps its single schema, and stays
  callable by an MCP tool or an agent that has never heard of a view.

## What this does not settle

**Whether the form's own submit and clear controls are actions.** `shaping.md` sketches
`clearAction(action.clearForm())`, which is a client behaviour wearing an action's shape, next to a
`saveAction` that is a real one. Two different things sharing a spelling is the sort of thing [[0057]]
tests by asking what each *is*, and neither has been put to it.
