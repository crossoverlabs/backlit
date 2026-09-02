# 0150. Author form conditions from typed paths

- Status: Accepted; its condition-only paths and its enable attachment to panels, sections and field runs are superseded by [[0152]]
- Date: 2026-09-01

## Context

[[0149]] fixes the condition protocol as predicates, groups, and quantifiers.
The SDK still needs an authoring API that checks paths, literals, path operands,
operations, groups, and repeater-row scope against the action input.

Conditions read current form data ([[0145]]). This data starts with the form's
initial data and changes after user edits, lookup fills, zone answers, and other
client mutations. A condition path can identify data that has no field.

The API must not make an author write protocol objects or expression strings.
It must also keep resource fields reusable. A condition attached to one use of
a field must not change the resource field or another use of it ([[0120]]).

Literal and path operands reach the client in different ways. The SDK has a
literal during form production and can remap it. A path operand is read later
by the renderer. Both must use the same canonical value shape before the
renderer compares them.

## Decision

### Start each predicate with its left path

The form owns the root condition authoring scope:

```ts
const formBuilder = form(placeOrder);

const company = formBuilder.when("account.type").equals("company");
const overBudget = formBuilder
  .when("estimate")
  .isGreaterThan(formBuilder.ref("budget"));
```

`when(path)` selects the left path. `ref(path)` creates a typed right path
operand. A plain string is always a literal:

```ts
formBuilder.when("account.type").equals("account.fallbackType");
formBuilder
  .when("account.type")
  .equals(formBuilder.ref("account.fallbackType"));
```

The first predicate compares with the literal string
`"account.fallbackType"`. The second reads that path from current form data.

The SDK `ref` emits the protocol operand `{ path }`. It does not add a protocol
operand kind and is unrelated to a ref field.

Raw condition protocol objects do not satisfy the SDK types. Condition builders
produce their protocol values through an internal symbol operation, as other
SDK builders do ([[0010]]).

Condition authoring keeps builders until this final conversion. Groups keep
their child condition builders. Quantifiers keep their row condition builder.
SDK composition methods do not convert child builders early.

### Type nested paths from the action input

`FormBuilder<SchemaInput>` delegates these operations to one condition
composer. The same concrete composer types a repeater-row callback:

```ts
class ConditionComposer<Scope extends object> {
  when<const Path extends DataPath<Scope>>(
    path: Path,
  ): PredicateFor<Scope, GetValueAtPath<Scope, Path>>;

  ref<const Path extends DataPath<Scope>>(
    path: Path,
  ): Ref<Scope, NonNullable<GetValueAtPath<Scope, Path>>>;

  all(
    first: ConditionBuilder<Scope>,
    ...rest: ConditionBuilder<Scope>[]
  ): ConditionBuilder<Scope>;

  any(
    first: ConditionBuilder<Scope>,
    ...rest: ConditionBuilder<Scope>[]
  ): ConditionBuilder<Scope>;

  none(
    first: ConditionBuilder<Scope>,
    ...rest: ConditionBuilder<Scope>[]
  ): ConditionBuilder<Scope>;
}
```

`PredicateFor` selects one small predicate API from the path value. It selects
the string, number, Boolean, scalar-array, object-array, or value-state API.
The runtime uses one predicate builder because JavaScript cannot read the
TypeScript value at a path.

`DataPath<Scope>` includes the object or array path itself and its nested paths.
It uses dotted segments:

```ts
type OrderInput = {
  account?: {
    type: "person" | "company";
  };
  lines: {
    quantity: number;
    isGift: boolean;
  }[];
};

type OrderPath = DataPath<OrderInput>;

// Includes:
// 'account'
// 'account.type'
// 'lines'
// `lines.${number}`
// `lines.${number}.quantity`
```

The path computation follows these rules:

- It traverses optional and nullable objects.
- It keeps null and undefined on the selected value type.
- It uses exact numeric segments for tuples.
- It uses `${number}` for a normal array.
- It distributes over object unions.
- It treats `any` as `unknown`.
- It stops after eight segments to control TypeScript instantiation cost.
- It does not address a key that contains a dot. The path grammar reserves the
  dot as a separator.

A path can exist in the action input without having a field:

```ts
formBuilder.withInitialData({ channel: "partner" });
formBuilder.when("channel").equals("partner");
```

### Make the right source explicit

A predicate method accepts a typed literal or a `Ref` returned by `form.ref`.
A hand-written object does not satisfy `Ref`:

```ts
formBuilder.when("budget").equals(100);
formBuilder.when("budget").equals(formBuilder.ref("estimate"));

// Does not compile.
formBuilder.when("budget").equals({ path: "estimate" });
```

Literal unions remain narrow. A path operand must have a compatible canonical
value type:

```ts
formBuilder.when("account.type").equals("company");

// Does not compile: the literal is outside the selected path's type.
formBuilder.when("account.type").equals("enterprise");

// Does not compile: number and string are incompatible.
formBuilder.when("budget").equals(formBuilder.ref("account.type"));
```

Null and undefined do not control method availability. A
`number | null | undefined` path still has number operations and all value-state
operations. A comparison does not accept a null or undefined literal. Use the
direct value-state operations instead.

### Offer methods only for compatible value types

Every path has the value-state methods:

```ts
isMissing();
isPresent();
isNull();
isNotNull();
isEmpty();
isNotEmpty();
isFilled();
isUnfilled();
```

Their meanings are those in [[0149]]. In particular, `false` and `0` are
filled, and a missing value is not null. Use `isFilled()` when a value must
exist, must not be null, and must not be empty.

Compatible scalar paths have equality methods:

```ts
formBuilder.when("account.type").equals("company"); // eq
formBuilder.when("status").doesNotEqual("cancelled"); // neq
```

Number and string paths have ordered methods:

```ts
formBuilder.when("estimate").isGreaterThan(0); // gt
formBuilder.when("estimate").isAtLeast(100); // gte
formBuilder.when("estimate").isLessThan(formBuilder.ref("budget")); // lt
formBuilder.when("budget").isAtMost(10_000); // lte
```

Canonical ISO date strings can use string ordering. Date arithmetic belongs in
a zone.

An inclusive range is an SDK convenience:

```ts
formBuilder.when("estimate").isBetween(100, formBuilder.ref("budget"));
```

It emits an `all` group with `gte` and `lte` predicates. There is no range
protocol node.

Scalar paths have membership methods:

```ts
formBuilder.when("country").isOneOf(["US", "CA"]);
formBuilder.when("country").isNoneOf(formBuilder.ref("blockedCountries"));
```

They emit `in` and `not-in`.

String paths have text methods:

```ts
formBuilder.when("note").containsText("urgent");
formBuilder.when("note").startsWith("PO-");
formBuilder.when("note").endsWith(formBuilder.ref("requiredSuffix"));
```

They emit `text-contains`, `text-starts-with`, and `text-ends-with`.

Compatible scalar-array paths have array methods:

```ts
formBuilder.when("tags").contains("priority");
formBuilder.when("tags").containsAny(["priority", "express"]);
formBuilder.when("tags").containsAll(formBuilder.ref("requiredTags"));
```

They emit `array-contains`, `array-overlaps`, and `array-contains-all`.
`containsAny` and `containsAll` are SDK names, not new protocol operations.
Object arrays use quantifiers instead of object equality.

String and array paths have length methods:

```ts
formBuilder.when("tags").lengthEquals(3); // length-eq
formBuilder.when("note").lengthIsGreaterThan(20); // length-gt
formBuilder.when("tags").lengthIsAtLeast(1); // length-gte
formBuilder.when("note").lengthIsLessThan(500); // length-lt
formBuilder.when("tags").lengthIsAtMost(formBuilder.ref("maximumTagCount")); // length-lte
```

A right path for a length operation must resolve to a number.

There is no truthy method. A Boolean test compares with a Boolean literal:

```ts
formBuilder.when("shipPackage").equals(true);
```

There are no negative text or array methods when the protocol has no direct
inverse. Use a `none` group.

### Compose recursive groups

The form authors recursive, non-empty groups:

```ts
const allowed = formBuilder.none(
  formBuilder.any(
    formBuilder.all(
      formBuilder.when("country").equals("US"),
      formBuilder.when("tags").contains("blocked"),
    ),
    formBuilder.all(
      formBuilder.when("country").equals("CA"),
      formBuilder.when("note").isUnfilled(),
    ),
  ),
);
```

`all`, `any`, and `none` each require at least one condition. The SDK keeps the
authored nesting. It does not flatten or normalize groups.

There is no SDK `not()` method. Use a direct inverse when one exists. Use a
one-child `none` group for general negation.

### Scope quantifier children to one row

An object-array subject offers `some`, `every`, and `none`:

```ts
const hasGift = formBuilder
  .when("lines")
  .some((row) => row.when("isGift").equals(true));

const allLinesHaveQuantity = formBuilder
  .when("lines")
  .every((row) => row.when("quantity").isGreaterThan(0));

const hasNoBlankProducts = formBuilder
  .when("lines")
  .none((row) => row.when("productId").isUnfilled());
```

The callback receives `ConditionComposer<Row>`. Its paths are relative to the
row. `row.when('quantity')` emits `quantity`, not `lines.quantity`.

`some` and `every` emit quantifiers. The SDK `none` operation emits a
one-child `condition-group` with `op: 'none'` around a `some` quantifier, as
specified by [[0149]].

For an empty array, `some` is false, `every` is true, and `none` is true.

The repeater builder is also a row condition author. Conditions attached to
nodes in its row template use this relative scope. A row condition cannot read
a form-level path ([[0147]]).

### Remap literals and normalize current form data

Condition evaluation compares canonical values without coercion.

The SDK remaps each literal operand with the same field rules that remap the
left path's initial value. This includes each member of a literal membership or
array operand. Length operands are canonical numbers and do not use the left
field's remapper.

The TypeScript argument remains the selected action-input value type. Initial
data accepts unknown adapter values, but a condition literal does not weaken to
`unknown`. The remapper still runs so field normalization has one rule and a
custom field kind cannot give initial data and condition literals different
canonical shapes.

A condition can be authored before the field is placed. `form.fields(...)`
registers its fixed field builders with the parent form immediately. It does
not convert them to nodes. During form resolution, a condition asks its parent
form for the builder at its left path. A builder that is not registered with
the form does not remap a literal.

The condition calls the referenced field builder's `VALUE_FOR` operation. This
is the same entry point that initial data, tables, datalists, and lookups use.
Primitive field builders use the field-remapper registry. Group, ref, and has
builders coordinate their child builders. The form does not inspect or rewrite
completed condition protocol trees.

A condition remaps its literal with the form input role. A field-run role
selection belongs to `FormFieldsBuilder`. It affects only the values that the
field run remaps. The form does not copy role selections onto its registered
field builders.

Values are normalized when they enter current form data, not when a condition
reads them:

```text
raw initial data
  -> field builder
  -> protocol initial data
  -> renderer field decoder
  -> canonical current form data

user edit or client mutation
  -> renderer field decoder
  -> canonical current form data

condition literal
  -> field builder
  -> canonical protocol literal

condition path
  -> canonical current form data
```

For example, a number field can receive the raw initial value `"2"`. Its typed
condition receives the number literal `2`. The number remapper runs for both,
and both reach the renderer as the number `2`.

A renderer writes numbers as numbers, Booleans as Booleans, and dates as their
canonical strings. Enum and ref controls write their submitted value, not a
label wrapper. A lookup fill and a zone answer use the same field decoding
path. A selected ref's label remains control metadata and does not become the
current form value.

The renderer does not remap or coerce either side while it evaluates a
predicate. A path operand reads a value that was already normalized when it
entered current form data.

A path with no field has no field remapper or decoder. Its initial value,
client mutations, and condition literals must already have the canonical shape
declared by the action input. This rule permits condition-only data without a
hidden field ([[0145]]) and does not add a separate data-type declaration.

### Attach conditions only to eligible in-form nodes

`revealWhen(condition)` and `enableWhen(condition)` attach conditions to:

- A field.
- A form field run.
- A panel inside a form.
- A section inside a form.
- A repeater.

They do not exist on a zone. A condition on an ancestor panel or section can
still conceal or disable the zone's content. A zone inside a concealed ancestor
does not fetch. A zone inside a visible but disabled ancestor can fetch, while
its descendant controls remain disabled.

On a field, both methods return an immutable copy and leave the resource field
unchanged. This keeps a field safe to reuse in another form, table, datalist,
or lookup ([[0120]]):

```ts
const companyName = orders.get("companyName").revealWhen(company);
```

On mutable form containers, both methods set the condition and return `this`.

An ancestor reveal condition applies to the complete subtree. An ancestor
enable condition applies to all descendant form controls. Child conditions
remain independent. The SDK does not combine ancestor and child conditions
into an added protocol group.

A concealed control is unmounted. A disabled control remains mounted but is
not a successful form control. Both cases can remove its value from submission,
while current form data keeps the value for condition evaluation ([[0145]]).

The action input must therefore permit the absence of conditionally concealed
or disabled fields. Conditional required rules remain in the action. The SDK
does not add validation conditions.

### Replace repeated attachments

A second call replaces the first condition of the same kind:

```ts
node.revealWhen(first).revealWhen(second);
```

This emits only `second`. It does not create an `all` group. An author writes
the group explicitly when both conditions are required:

```ts
node.revealWhen(formBuilder.all(first, second));
```

Reveal and enable are independent. Setting one does not change the other.

### Reject unsupported authoring forms

These examples do not compile:

```ts
formBuilder.when("account.kind");
formBuilder.when("budget").equals("large");
formBuilder.when("account.type").equals("enterprise");
formBuilder.when("budget").equals(formBuilder.ref("account.type"));
formBuilder.when("budget").containsText("10");
formBuilder.when("note").containsAny(["urgent"]);
formBuilder.when("shipPackage").isGreaterThan(true);
formBuilder.when("budget").some((value) => value.isFilled());
formBuilder.when("budget").equals({ path: "estimate" });
formBuilder.when("giftNote").equals(null);
formBuilder.all();
```

The SDK adds no expression strings, truthy tests, coercion, arbitrary
functions, arithmetic, date arithmetic, dirty state, touched state, error
state, validation rules, or asynchronous checks.

Server-driven field data uses lookup edges. Server-produced structure and
computed values use zones. Renderer defaults own dirty, touched, and error
behavior.

## Consequences

- A left path determines the available condition methods and literal types.
- `ref` makes a right path distinct from a literal string.
- Conditions can read action data that has no field.
- Literal and path operands reach the renderer in one canonical value shape.
- The renderer evaluates conditions without coercion or field-kind logic.
- Recursive groups and row-scoped quantifiers map directly to [[0149]].
- Common negative operations use direct inverse predicates.
- Fields keep immutable reuse when a condition is attached to one use.
- Repeated reveal or enable calls replace rather than compose.
- Zones have no direct reveal or enable authoring API.
