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
- [x] Rename `ActionIssue` to `ActionError` and `issues` to `errors`.
- [x] Replace `ActionResult` and `ActionOutcome` with the flat `ActionResponse` union.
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
- [ ] Decide if `preferences.colors` must be implemented or removed.
      **Decision required**

### Documentation

- [x] Update comments and documents for the first terminology update.
- [x] Record that the old `rowActions` and `bulkActions` names must not be reused.

## Request foundation: ADRs 0100–0106

These decisions are accepted but are not implemented.

### Contract

- [ ] Add not-found, forbidden, and unauthenticated response types.
- [ ] Add a separate external redirect that contains a URL.
- [ ] Define the protocol data for all response types.

### SDK

- [ ] Replace `ViewContext` and `ActionContext` with one context class.
- [ ] Add a `kind` discriminator to the context.
- [ ] Include the validated payload only for an action context.
- [ ] Move response helpers to the common context.
- [ ] Restrict each resolver return type to its supported responses.
- [ ] Support context declaration merging for extensions.
- [ ] Add `renderView`, `renderZone`, `handleAction`, and `handleLookup` to the app.
- [ ] Add the six lazy `HttpRequest` accessors, including `session()`.
- [ ] Add per-client middleware pipelines in registration order.
- [ ] Add retain and discard data to responses.
- [ ] Use `session().write()` to apply retain and discard instructions.
- [ ] Remove expired retained values.
- [ ] Add synchronous pre-production hooks to builders.
- [ ] Add `skip()` to every builder.
- [ ] Make builders macroable.
- [ ] Exclude skipped navigation entries from the manifest.

### Web renderer

- [ ] Read not-found, forbidden, and unauthenticated as response types.
- [ ] Remove the `null` convention for missing views.

### Hosts

- [ ] Add `@backlit/adonisjs`.
- [ ] Implement AdonisJS request accessors and response mapping.
- [ ] Add four AdonisJS route mounts.
- [ ] Add the host conformance test suite.
- [ ] Move the playground to the adapter.

## Deferred work

- Zone `needs`, `produces`, `projection`, and `reveal` behavior
