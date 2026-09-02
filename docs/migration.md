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
- [ ] Add `@backlit/adonisjs`.
- [ ] Implement AdonisJS request accessors and response mapping.
- [ ] Add four AdonisJS route mounts.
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

## Deferred work

- Zone `needs`, `produces`, `projection`, and `reveal` behavior
