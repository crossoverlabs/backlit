# Migration checklist

This file lists accepted decisions that are not fully implemented. Work is ordered by
dependency: contract, SDK, web renderer, extensions, hosts, and documentation.

Items marked **Decision required** need a decision before implementation.

## First terminology update

### Contract

- [x] Rename `ViewNode.id` and `ZoneNode.id` to `name`.
- [x] Rename `ZoneNode.rowId` and `FormNode.rowId` to `params?`.
- [x] Change redirect data from `{ resource, view, rowId? }` to
      `{ resource, view, params? }`.
- [x] Use `ValidationError` and `errors` for validation messages.
- [x] Remove the old action-only response types.
- [x] Replace panel `header` and `footer` objects with flat metadata properties.
- [x] Replace `StatWidget.description { text, icon }` with `description` and
      `descriptionIcon`.
- [x] Remove `meta` from all nodes. Put author-defined values only in value properties.
- [x] Use `NavigationEntry` in the contract and SDK.
- [x] Remove the `Protocol` type.
- [x] Update contract comments to use the project glossary.

### SDK

- [x] Add declared params to views and actions.
- [x] Remove row-specific view and action APIs.
- [x] Add args to view resolution and action execution methods.
- [x] Add typed `paramValues` to the request context.
- [x] Add address methods to view and action definitions.
- [x] Rename relation `linkIdentifier` to `linkParams`.
- [x] Restrict navigation entries to views without params.
- [x] Replace `E_ROW_ID_REQUIRED` with `E_MISSING_PARAMS`.
- [x] Use `name` for definition identity and error messages.
- [x] Rename `Resolveable` to `Resolvable`.
- [x] Use remap terminology for field-value conversion.
- [x] Rename `fieldsRemappers` to `defaultRemapper`.
- [x] Make defect location data valid outside tables.
- [x] Use `setFields`, `peers`, and flat panel metadata methods.
- [x] Use payload terminology in validation and handlers.
- [x] Update SDK comments to use the project glossary.

### Web renderer

- [x] Replace separate row and collection pages with one view page that accepts args.
- [x] Use args in view, zone, action, link, and navigation APIs.
- [x] Use `builtinDisplayPrimitives`, `builtinInputPrimitives`, and `builtinIcons`.
- [x] Use peers terminology for field layout.
- [x] Rename the `BacklitNavigation` `menu` property to `area`.
- [x] Remove local uses of `address` for values that are only cache keys.
- [x] Rename `useActionResult` to `useActionResponse`.
- [x] Update renderer comments to use the project glossary.

### Calendar extension

- [x] Replace hardcoded colors with theme CSS variables.
- [x] Apply the contract and SDK name changes.
- [x] Update extension comments to use the project glossary.

### Playground host

- [x] Use one catch-all route for each request category.
- [x] Use client routes with an args tail.
- [x] Update playground resources to use declared params and args.
- [x] Remove `preferences.colors`. The host controls colors through CSS variables.

### Documentation

- [x] Update comments and documents for the first terminology update.
- [x] Record that the old `rowActions` and `bulkActions` names must not be reused.

## Request foundation: ADRs 0100–0109

These decisions are accepted. A checked item is implemented.

### Contract

- [x] Add the common `Response` envelope and `ResponseBase`.
- [x] Add `SuccessResponse`, `RedirectResponse`, `RefreshResponse`, and `ErrorResponse`.
- [x] Add the HTTP success, redirect, and error status types.
- [x] Use `Notification` for response notifications.
- [x] Replace the action-specific error structure with `ErrorResponse`.
- [x] Replace `notify` with `notifications`.
- [x] Use one redirect response for view and URL targets.

### SDK

- [x] Replace `ViewContext` and `ActionContext` with `RequestContext`.
- [x] Add a `kind` discriminator to the context.
- [x] Include the validated payload only for an action context.
- [x] Move response helpers to the common context.
- [x] Restrict each resolver return type to its supported responses.
- [x] Support context declaration merging for extensions.
- [x] Add `renderView`, `renderZone`, `handleAction`, and `handleLookup` to the app.
- [x] Add the five lazy `HttpRequest` accessors.
- [x] Add per-client middleware pipelines in registration order.
- [ ] Define the storage API semantics in a separate ADR. **Decision required**
- [ ] Expose host-provided storage through the common context after that decision.
- [ ] Add synchronous pre-production hooks to builders.
- [ ] Add `skip()` to every builder.
- [ ] Make builders macroable.
- [ ] Exclude skipped navigation entries from the manifest.

### Web renderer

- [x] Read error responses by their HTTP status and application code.
- [x] Remove the `null` convention for missing views.

### Hosts

- [x] Add `@backlit/hono` with its route mounts, request accessors, and
      conformance tests.
- [x] Move the playground to the adapter.
- [x] Add `@backlit/adonisjs`.
- [x] Implement AdonisJS request accessors and response mapping.
- [x] Add four AdonisJS route mounts.
- [ ] Make the conformance tests a shared suite that every adapter runs.

## Lookups with params: ADR 0154

### Contract

- [x] Reduce `LookupTarget` to the address and the args.
- [x] Add `SearchInputVariant` and `OptionsInputVariant` with `value` and `label`.
- [x] List both variants on the enum and ref input variants.

### SDK

- [x] Declare params on `resource.lookup` and fill them before the resolver runs.
- [x] Add `lookupVia` and `optionsVia` with the args tuple.
- [x] Throw `E_LOOKUP_ARG_WITHOUT_FIELD` at resolve from the form, the group, and the
      repeater.
- [x] Accept a lookup variant on the enum field.

### Web renderer

- [x] Send the args as the lookup address tail.
- [x] Read the args beside the input and clear the input when one changes.
- [x] Draw the closed list for the options variant.

### Hosts

- [x] Decode the lookup args tail in `@backlit/hono`.

### Not in this record

- `autofillsVia`: a field's value fills other fields through a lookup.
- A lookup-driven enum whose list is too large for the node.
- The hidden field kind ([[0145]], [[0152]]).
- Form zones ([[0146]]).

## Text format and markdown: ADR 0165

### Contract

- [x] Add `TextFormats` and `format?` to the text field.
- [x] Move `email`, `url`, and `phone` out of `TextDisplayVariants`. The text display
      variants become `never`.

### SDK

- [x] Accept `format` on `fields.text` and reject `displayVariant` values that no
      longer exist.
- [x] Update the field docblocks and the reference examples.

### Web renderer

- [x] Derive the input type from the format in `TextInput`.
- [x] Add the markdown editor: a textarea beside a preview of the current value.
- [x] Render a markdown field in `TextDisplay` through the markdown renderer.
- [x] Add the `markdown` entry to the provider with the Streamdown fallback. The
      fallback turns raw HTML into literal text.
- [x] Import the Streamdown stylesheet and scan its dist in the ui stylesheet.

### Hosts and demos

- [x] Replace `displayVariant: 'email' | 'url' | 'phone'` with `format` in the
      playground, the CRM demo, and the docs examples.
- [x] Import the Streamdown stylesheet and scan its dist in each host stylesheet.

### Not in this record

- A summary role with an excerpt for markdown in cells.
- An HTML format with a sanitized display.
- The chat block on the `markdown` entry.

## Number format and progress: ADR 0166

### Contract

- [x] Add `NumberFormats`, `NumberFormat`, and the format union to the number field.
- [x] Remove `integer`, `decimal`, `currency`, and `percent` from the number display
      variants. The variants become `never`.
- [x] Rename `CurrencyDisplayVariantValue` to `CurrencyFormatValue` and add
      `ProgressFormatValue`.

### SDK

- [x] Accept `format` and its flat options on `fields.number`.
- [x] Type the per-record callback by the declared format, and emit `{ value, max }`
      for a per-record progress.
- [x] Report a per-record option for a format the field does not declare.
- [x] Update the field docblocks and the reference examples.

### Web renderer

- [x] Read the format and its options in `NumberDisplay`, from the node first and the
      value second.
- [x] Draw the progress bar with its "value of max · percent" text.
- [x] Derive the integer step in `NumberInput`.

### Hosts and demos

- [x] Replace the number display variants with `format` in the playground, the CRM
      demo, the ecom demo, and the docs examples.

### Not in this record

- A bar for a percent.
- A tone or a threshold on the progress bar.
- A stat widget that takes a field and a raw value.

## Compact and decimals: ADR 0167

### Contract

- [x] Add `compact` to the number display variants.
- [x] Add `decimals?` to the plain, percent, and currency members of the number field.

### Web renderer

- [x] Draw the compact variant through compact notation with at most one decimal, for
      every format.
- [x] Pin the fraction digits from `decimals`, and strip a whole currency's fraction
      when it is absent.
- [x] Derive the input step from `decimals` when `step` is absent.

### Documentation

- [x] Update the number reference page and the renderer tests that show `.00`.

## Segments block: ADR 0168

### Contract

- [x] Add `SegmentsNode` to the blocks registry.

### SDK

- [x] Add the `segments` builder over the binding of a one-filter declaration, with
      `counts` and `labels`.
- [x] Throw for a declaration that holds another kind, more than one filter, a select
      of cardinality `many`, or an option valued `all`.
- [ ] Update the reference examples.

### Web renderer

- [x] Draw the segments row with one coss component, registered as a state control.
- [x] Draw "All" first, the option labels or their overrides, and the counts with the
      summed "All".

### Hosts and demos

- [ ] Use the block on the newsletter issues list.

## A second `use` replaces the callback: ADR 0195 amendment

### SDK

- [ ] Let `use` replace an earlier callback in `view_definition.ts`,
      `action_definition.ts`, and `lookup_definition.ts`.
- [ ] Remove `E_DUPLICATE_CALLBACK` from `errors.ts`.
- [ ] Change the tests in `view_definition.spec.ts`, `action.spec.ts`, and
      `lookup.spec.ts` from "throws" to "replaces".

## Deferred work

- Zone `needs`, `produces`, `projection`, and `reveal` behavior
