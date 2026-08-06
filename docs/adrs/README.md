# Architecture decision records

Settled decisions about the Backlit protocol and its SDK. An ADR records a decision that
has been made and why, so it does not get relitigated or quietly reversed. Design
exploration lives in `shaping.md`; only this directory records what was settled.

The present system is described in `../architecture.md`; read that to learn what Backlit
is, and come here for why. Terms in every record are read through `../glossary.md` — a
record's vocabulary may be retired while its decision stands.

| # | Decision |
| --- | --- |
| [0001](0001-small-field-kind-list.md) | Keep the field kind list small and express variants as formats |
| [0002](0002-declare-only-what-a-renderer-cannot-infer.md) | The protocol declares only what a renderer cannot infer |
| [0003](0003-model-only-shapes-that-exist.md) | Declare cardinality only where "many" is a real shape |
| [0004](0004-protocol-is-routing-free.md) | The protocol is routing-free |
| [0005](0005-relationships-describe-their-target-inline.md) | Relationships describe their target inline |
| [0006](0006-ref-and-has-differ-structurally.md) | `ref` and `has` differ structurally, not by a flag |
| [0007](0007-nodes-are-a-discriminated-union.md) | Nodes are discriminated by `kind`, like fields |
| [0008](0008-meta-configures-data-is-rows.md) | `meta` configures a node; `data` is what was fetched |
| [0009](0009-view-slots-are-named-semantic-and-closed.md) | View slots are named, semantic and closed |
| [0010](0010-builders-emit-nodes-through-a-symbol.md) | Builders emit nodes through a `toNode` symbol |
| [0011](0011-a-field-builder-carries-its-name-in-its-type.md) | A field builder carries its name in its type |
| [0012](0012-resource-is-authoring-only.md) | The resource is an authoring-only class, not a node |
| [0013](0013-protocol-type-names-are-unprefixed.md) | Protocol type names are unprefixed |
| [0014](0014-row-data-is-io.md) | Row data is I/O: strict authoring, lenient rendering |
| [0015](0015-coercion-runs-in-the-producer-at-emit.md) | Coercion runs in the producer at emit |
| [0016](0016-the-remapper-is-exhaustive-and-overridable.md) | The remapper is an exhaustive, kind-keyed, overridable object |
| [0017](0017-defects-are-reported-through-a-side-channel.md) | Defects are reported through an `onDefect` side-channel |
| [0018](0018-field-kinds-are-an-augmentable-registry.md) | Field kinds are an augmentable registry |
| [0019](0019-coercion-is-a-global-producer-primitive.md) | Coercion is a global producer primitive |
| [0020](0020-the-renderer-resolves-primitives-and-blocks-from-a-registry.md) | The renderer resolves primitives and blocks from a registry |
| [0021](0021-zones-are-the-unit-of-refresh-and-scope.md) | Zones are the unit of independent refresh and scope |
| [0022](0022-filters-are-declared-on-a-zone-and-owned-apart-from-placement.md) | A filter is declared on its zone and owned apart from its placement |
| [0023](0023-the-web-host-owns-the-url-scheme-and-partial-refresh.md) | The web host owns the URL scheme and partial refresh |
| [0024](0024-the-web-client-owns-navigation-and-caching-on-tanstack.md) | The web client owns navigation and caching on TanStack, not Inertia |
| [0025](0025-the-node-vocabulary-is-semantic-not-positional.md) | The node vocabulary is semantic, not positional |
| [0026](0026-primitives-blocks-and-hosts.md) | Primitives, blocks and hosts; no zone within a zone |
| [0027](0027-a-detail-view-is-a-form-in-read-mode.md) | A detail view is a form in read mode |
| [0028](0028-a-filter-bar-is-placed-in-one-bar-slot.md) | A filter bar's state is host-owned; its rendering is one bar slot |
| [0029](0029-structural-invalidity-throws.md) | Structural invalidity throws; the defect channel is for I/O only |
| [0030](0030-a-block-is-authored-as-overridable-parts.md) | A block is authored as overridable parts its component assembles |
| [0031](0031-each-registry-carries-its-own-fallback.md) | Each registry carries its own fallback |
| [0032](0032-the-view-carries-a-kind.md) | The view carries a `kind` like every other node |
| [0033](0033-a-view-is-a-producer-run-per-request.md) | A view is a producer evaluated on each request |
| [0034](0034-the-app-assembles-resources.md) | The app is the authoring host that assembles resources |
| [0035](0035-resources-load-lazily-per-resource.md) | Resources load lazily, one resource at a time |
| [0036](0036-the-manifest-is-the-boot-payload.md) | The manifest is the app-shell boot payload |
| [0037](0037-navigation-is-authored-not-derived.md) | Navigation is authored, not derived, and typed at the resource |
| [0038](0038-cross-references-are-direct-bindings.md) | Cross-references are direct bindings, and a cycle is broken by annotation |
| [0039](0039-backlit-ships-methods-not-a-server.md) | Backlit ships route-shaped methods, not an HTTP server |
| [0040](0040-the-ui-is-all-coss-components.md) | The UI is composed entirely of coss components (sourcing amended by 0047) |
| [0041](0041-backlit-app-hides-plumbing-composes-shell.md) | BacklitApp owns the router and Query client; the consumer composes the shell (router clause amended by 0044) |
| [0042](0042-the-app-uses-one-coss-instance.md) | The app builds on a single coss instance (mechanism amended by 0047) |
| [0043](0043-the-frontend-loads-progressively.md) | The frontend loads progressively against a generic cold skeleton |
| [0044](0044-the-host-owns-the-router.md) | The host owns the router; Backlit ships pages, not routing |
| [0045](0045-a-block-renders-the-zone-fetches.md) | A block renders; the zone owns the fetch |
| [0046](0046-one-context-provider-renders-app-fetches.md) | One Backlit context; the provider renders, the app adds the cache |
| [0047](0047-the-design-system-is-its-own-package.md) | The design system is its own package |
| [0048](0048-the-design-system-boundary-is-one-way.md) | The design-system boundary is one-way by definition |
| [0049](0049-theming-is-a-token-contract-the-host-overrides.md) | Theming is a design-system token contract the host overrides |
| [0050](0050-authored-elements-are-a-tier-apart-from-blocks.md) | Authored elements are a tier apart from blocks and primitives |
| [0051](0051-a-view-carries-its-own-header.md) | A view carries its own header |
| [0052](0052-navigation-icons-are-tokens-resolved-by-a-registry.md) | Navigation icons are tokens resolved by a client registry |
| [0053](0053-enum-options-carry-a-semantic-tone.md) | Enum options carry a semantic tone |
| [0054](0054-grouping-is-structure-arrangement-is-the-renderers.md) | Grouping is structure; arrangement is the renderer's (refines 0025; container settled by 0057) |
| [0055](0055-slots-define-the-node-vocabulary.md) | Slots define the node vocabulary: blocks, containers and hosts (amends 0026) |
| [0056](0056-a-zone-lives-in-an-authored-slot.md) | A zone lives in an authored slot; a partial walks the composition tree (amends 0026) |
| [0057](0057-a-container-is-named-for-the-family-it-holds.md) | A container is named for the family it holds; chrome is a separate node (settles 0054) |
| [0058](0058-widgets-are-a-block-family.md) | Widgets are a block family; a stat's chart is data, not a slot |
| [0059](0059-interaction-chrome-is-the-renderers.md) | Interaction chrome is the renderer's; a zone is earned by fetch-affecting state |
| [0060](0060-a-zone-is-typed-by-what-it-produces.md) | A zone is typed by what it produces (tier settled by 0061) |
| [0061](0061-a-zone-crosses-the-wire-as-a-plain-node.md) | A zone crosses the wire as a plain node carrying its id (settles 0060; amends 0021) |
| [0062](0062-a-type-alias-must-earn-its-name.md) | A type alias must earn its name; a union over aliases is inlined |
| [0063](0063-code-comments-are-plain-english-and-cover-every-member.md) | Code comments are plain English, cite no ADRs, and cover every property and method |
| [0064](0064-a-props-type-is-written-at-the-component.md) | A props type is written at the component; a protocol type is not narrowed (applies 0062) |
| [0065](0065-the-renderer-takes-a-link-not-a-router.md) | The renderer takes a Link, not a router (retracts 0044's TanStack coupling) |
| [0066](0066-the-shell-is-backlits-driven-by-the-manifest.md) | The shell is Backlit's, driven by the manifest (amends 0041 and 0044) |
| [0068](0068-a-group-of-fields-is-a-field-kind.md) | A group of fields is a field kind, not a block's item wrapper |
| [0069](0069-a-properties-block-is-a-projection-over-one-record.md) | A properties block is a keyed projection over one record (supersedes 0027; renamed by 0072) |
| [0070](0070-chrome-belongs-to-the-panel.md) | Chrome belongs to the panel; a section is a band of the page (inverts 0057) |
| [0071](0071-a-pages-regions-are-slots-not-a-container.md) | A page's regions are slots on the section, not a container (refines 0025) |
| [0072](0072-a-datalist-reads-left-to-right.md) | A datalist reads left to right, and peers share a row (renames 0069's block) |
| [0073](0073-a-table-footer-is-a-label-and-values-under-columns.md) | A table footer is a label and values under named columns |
| [0074](0074-an-extension-is-one-unit-per-side.md) | An extension is one unit installed on each side (realises 0018's thesis) |
| [0075](0075-kinds-are-open-blocks-are-closed.md) | Kinds are open, blocks are closed (separates the two questions 0018 conflated) |
| [0076](0076-extension-parity-is-identity-not-capability.md) | Extension parity is checked on identity, not on capability |
| [0077](0077-a-block-names-its-fields-for-their-roles.md) | A block names its fields for the roles they fill (parks row views and the view query string) |
| [0078](0078-the-contract-is-never-bundled.md) | The contract is never bundled into a package that ships it |
| [0079](0079-extension-css-is-compiled-by-the-application.md) | Extension CSS is compiled by the application, not shipped (parks the standalone client) |
| [0080](0080-a-form-is-a-block-with-an-authored-slot.md) | A form is a block with an authored slot (completes 0069) |
| [0081](0081-a-zone-declares-what-it-needs.md) | A zone declares what it needs, and the declaration is the projection (amends 0023) |
| [0082](0082-reveal-hides-only-a-zone-invalidates.md) | Reveal hides; only a zone invalidates |
| [0083](0083-a-form-binds-to-its-actions-schema.md) | A form binds to its action's schema; names are checked, never restated |
| [0084](0084-a-remapper-normalises-a-renderer-formats.md) | A remapper normalises, a renderer formats (extends 0015/0019 to forms) |
| [0085](0085-submit-and-clear-are-wording-on-the-node.md) | Submit and clear are wording on the node, not blocks and not a slot (settles 0083's parked question) |
| [0086](0086-a-group-submits-the-way-it-displays.md) | A group submits the way it displays: one object at its key (resolves 0068/0080) |
| [0087](0087-the-form-owns-its-opening-draft.md) | The form owns its opening draft; fields carry no defaults |
| [0088](0088-form-state-is-the-doms-rhf-is-the-bookkeeping.md) | Form state is the DOM's; react-hook-form is the bookkeeping |
| [0089](0089-an-option-set-is-declared-once-and-derived.md) | An option set is declared on the field and derived everywhere (extends 0083) |
| [0090](0090-a-refusal-is-an-answer-and-issues-are-its-vocabulary.md) | A refusal is an answer, and issues are its whole vocabulary (settles 0083's failure path; parks the response API) |
| [0091](0091-an-issue-lands-where-its-path-points.md) | An issue lands where its path points, and the form's head takes the rest |
| [0092](0092-an-action-answers-with-one-outcome.md) | An action answers with one outcome, and notices ride along (settles 0090's parked response API; extends 0065) |
| [0093](0093-a-row-view-is-addressed-by-an-id.md) | A row view is addressed by an id, and a relation leads to one (settles 0077's parked row views; row vocabulary superseded by 0094) |
| [0094](0094-a-view-declares-its-params.md) | A view declares its params, and an address is a triple (supersedes 0093's row vocabulary) |
| [0095](0095-block-metadata-is-flat-and-fields-are-fields.md) | A block's metadata is flat, and every block declares fields (reshapes 0008-era node shapes) |
| [0096](0096-the-wire-speaks-the-glossary.md) | The wire speaks the glossary (renames 0090–0092's wire vocabulary; names on nodes) |
| [0097](0097-a-relation-declares-direction-and-display.md) | A relation declares direction and display, and its uses ride the hints (supersedes 0005's inline target) |
| [0098](0098-params-are-names-args-are-values.md) | Params are names, args are values (renames the value side of 0094's vocabulary) |
| [0099](0099-a-lookup-serves-records-and-picks-are-declared.md) | A lookup serves records, and every use of one is a declared pick (settles 0097's fourth request shape) |
| [0100](0100-one-answer-vocabulary-and-each-primitive-declares-its-subset.md) | One answer vocabulary, and each primitive declares its subset (extends 0090/0092 beyond the action) |
| [0101](0101-the-host-adapter-is-a-codec-and-httprequest-is-its-contract.md) | The host adapter is a codec, and `HttpRequest` is its whole contract (extends 0039 to the request side) |
| [0102](0102-one-context-distinguished-by-what-it-may-answer.md) | One context, distinguished by what it may answer (merges 0092/0094's two carriers) |
| [0103](0103-a-middleware-is-a-resolver-that-usually-declines.md) | A middleware is a resolver that usually declines to answer (the intercept half of the lifecycle seam) |
| [0104](0104-retain-and-discard-ride-answers-and-the-host-chooses-the-store.md) | Retain and discard ride answers, and the host chooses the store (adds riders to 0100; an accessor to 0101) |
| [0105](0105-emission-is-conditional-and-builders-are-macroable.md) | Emission is conditional: every builder can skip, and builders are macroable (extends 0010 and 0018 to builders) |
| [0106](0106-authorization-is-three-tiers-and-the-schema-is-never-conditional.md) | Authorization is three tiers, and the schema is never conditional (settles the anticipated gate record on 0100/0103/0105) |
