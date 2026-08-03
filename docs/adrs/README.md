# Architecture decision records

Settled decisions about the Backlit protocol and its SDK. An ADR records a decision that
has been made and why, so it does not get relitigated or quietly reversed. Design
exploration lives in `shaping.md`; only this directory records what was settled.

Records 0001–0009 and 0018 concern the protocol (the `@backlit/contract` types); 0010–0017
and 0019 concern the SDK authoring and emit layers built on it; 0020 begins the renderer
layer (`@backlit/ui`). Records 0021–0022 add zones and filter scoping across the protocol
and SDK; 0023–0024 open the web delivery layer — the URL scheme and partial refresh, and the
client that consumes them. Records 0025–0029 settle the composition model — semantic-not-positional
nodes, the primitive/block/host tiers, the shared form-and-detail vocabulary, filter-bar
placement, and the throw-versus-defect boundary. Records 0030–0031 detail how the renderer is
authored — blocks as overridable parts, and a fallback carried in every registry. Records 0032–0039
open the application layer — the view's discriminant, the view as a per-request producer, the app
that assembles resources, lazy per-resource loading, the boot-time manifest, authored navigation,
direct cross-references, and delivery as methods a host mounts rather than a server Backlit ships.
Record 0040 fixes the UI's visual basis — every rendered element is a coss component, in the shell
as much as the blocks. Records 0041–0043 settle the frontend runtime — the app hides the router
and cache and exposes composition, the app builds on a single shared coss instance, and it loads
progressively against a generic cold skeleton. Record 0044 then hands router ownership to the
host: Backlit ships default pages to drop into the host's file-based routes and forwards a view's
query string to the backend unparsed, amending 0041's router clause. Records 0045–0046 draw the
data boundary — a block renders while the zone owns the fetch, and the UI runtime is one required
context supplied by a cache-free provider that the app layer wraps with the query cache. Records
0047–0049 extract the design system into its own package — a one-way dependency Backlit composes but
never the reverse, held by definition rather than vigilance, and themed through a token contract the
host overrides — amending 0040's sourcing and 0042's single-instance mechanism. Record 0050 names the
authored-elements tier — app chrome like the navigation, kept apart from the server-driven blocks and
primitives. Records 0051–0052 give a view its own header — a title and description authored on the
node — and let a navigation entry name an icon by token, resolved through a host-overridable client
registry the way primitives and blocks are. Record 0053 lets an enum option carry a semantic tone —
a meaning the renderer maps to a themed badge, not a literal colour — so status columns read by colour
while the palette stays the host's. Records 0054–0056 settle composition and zone placement: grouping
is structure the tree carries while only arrangement is the renderer's, the vocabulary is defined by
slots rather than by tiers — blocks hold data, containers hold authored nodes, hosts hold produced
ones — and a zone lives in any authored slot, reached by a walk over the composition tree that
produces one callback and skips the rest. Together they amend 0026, whose layout-block clause is
withdrawn and whose zone-in-zone invariant is now derived rather than declared, and refine 0025 by
separating grouping from arrangement. Records 0057–0059 fill in the container and widget vocabulary
0054 deferred: a container that groups is named for the node family it holds and carries no chrome,
while a section is chrome and holds blocks of any kind; widgets are a block family with no slots, so
a stat's sparkline travels as data rather than as a child node; and a titled node earns a zone only
by owning state that changes what is fetched, leaving collapse, anchors and hover to the renderer.
Record 0060 keeps 0057's family-typed slots and 0054's per-element refresh from colliding: a zone is
typed by what it produces, so one producing a widget is admissible wherever a widget is. Record 0061
fixes where that typing lives, after 0060 was read both ways in the same sitting: the generic is the
SDK's, and a zone crosses the wire as a plain node carrying its id, so content slots widen by a plain
union and no type parameter reaches the protocol. It also splits 0021's untested claim that a zone
carries "its id and its current state" — the id earns a derivation, the state clause is withdrawn
because 0023 already makes the URL the single source of truth. Record 0062 turns on the SDK's own
readability: a type alias whose whole content is another alias is inlined rather than kept, because
the chain it builds is paid for on every read and collected only once at the definition. It collapses
the four-name slot vocabulary to one, `Producer`, and renames it for what a slot actually asks for.
Record 0063 does the same for the prose: comments are written for a reader with no ADR history, cite
no records and borrow none of their vocabulary, define a thing by what makes it that thing rather
than by its most visible effect, and cover every property and every method so that whether a member
is documented stops being a judgement call.
Records 0068–0069 open the read-only display vocabulary and retire the assumption it was resting on.
A group of fields becomes a field kind rather than an item wrapper on the block that wanted it first,
so a composite property — an address written over five columns — is said once and every block taking
fields gets it, at the cost of the field union no longer being a leaf. The properties block is then
the table with its cardinality swapped: a keyed projection of declared fields over one record, with
no slot, so it stays terminal and admits no boundary inside a key-value row. Together they supersede
0027, whose premise that a detail view is a form in read mode fails on the observation that display
and input never reach parity in either direction — something the renderer had already encoded by
keying a separate component per target.
Records 0070–0072 rebuild the page's visual vocabulary against real admin screens, and settle a
disposition along with it: the block library is purpose-built and expected to grow, rather than kept
small and generic. 0070 inverts 0057 by moving chrome off the section and onto a new panel — the
bounded thing a reader takes in whole, and the only node that draws a surface — which leaves the
section a chromeless band with an optional heading and stops every block boxing itself. 0071 then
gives that band a second region, `aside`, after refusing a panel group on 0057's own test: widgets
tile because their family's nature says so, panels have no nature to derive an arrangement from, and
a group for them could only have carried a layout knob. Regions are few and stable where arrangements
are unbounded, which is the whole trade. 0072 renames 0069's block to `datalist` and adds the one
thing a renderer cannot infer — which fields read as peers — stating peer-ness rather than a column
count so arrangement stays where 0025 left it. 0073 then closes half of what 0069 left open: an
order's totals are the footer of the table they summarise rather than a list beside it, carrying a
label and values keyed by the columns they sit under, with the label's span derived from the earliest
column a line names so the payload never counts one.
Records 0074–0076 turn the extension seams into something a person installs. 0074 names the unit: two
imports and two array entries for the consumer, layered built-ins then extensions then the
application's own maps, run from the app constructor — which is early enough only because 0035 loads
resources lazily. Its server half is a function that calls `macro` itself rather than a description
of what to install, because a factory is a class, a class only widens by an interface merge that has
to be written by hand, and `macro` is already checked against that merge; a record of names would
restate it and check nothing. The client half stays declarative, since what it extends is a mapped
type that widens on its own. 0075 then separates the two questions 0018 looked like it had answered
together: kinds are open, a kind's shape is closed, and the rule is carried by the declaration form —
node shapes are `type` and cannot be merged, kind registries are `interface` and are meant to be,
factories are macroable and builders are not. 0076 closes what the two installations leave open, and
draws the line at what each side can honestly say: the server knows which extensions it was handed,
so that is diffed once at boot from the manifest in both directions, and neither side can say which
extension owed a missing kind, so nothing guesses — the fallbacks report what has no renderer and
leave the conclusion to the reader. Everything warns, nothing gates, and no list is maintained by
hand on either side.
Records 0077–0079 come out of building the first extension, a calendar, and two of the three exist
because the design was wrong in ways only a real consumer could show. 0077 gives the block tier a
second shape: where a block's fields are interchangeable it holds a list, and where they are not it
names each role as a property holding the field that fills it — which makes a typo unrepresentable
and a start typed as a date, neither of which a bag of string keys into a list could do. It also
keeps the calendar terminal, states its window rather than deriving one, and puts the zone the days
are counted on onto the node, since which cell an evening event lands in depends on where the reader
is standing. 0078 records a build rule the augmentation thesis silently depended on: a package whose
types an extension augments must never bundle the contract into its declarations, because a copied
interface cannot be merged into — the renderer had been shipping a frozen copy of `Blocks`, and no
correct extension could have compiled against it. 0079 does the same for CSS, and reverses its own first
answer. An extension's classes are in nothing the renderer scanned, so the extension compiled and
shipped a stylesheet of its own — which made the sidebar vanish, because two separately compiled
Tailwind sheets share one utility layer where source order decides everything and each sheet is
sorted correctly only alone. The extension's stray `hidden`, scanned out of a variable name, beat the
renderer's `md:flex`. So an extension ships no CSS at all and the application compiles once over
every package that puts classes on its page, at a cost of one `@source` line each. It also withdraws
the claim that an application runs no build of its own.
Records 0080–0083 open forms, and were written against a throwaway prototype rather than from
reasoning alone — several of them say what they say because the obvious version was built first and
observed failing. 0080 gives the form the node shape 0069 left unwritten: a block with an authored
slot, not a fourth tier beside the zone, because a form has no identity, no state and no callback and
scopes submission rather than a fetch. Its fields live in sibling blocks sorted by what they submit —
own keys, a nested object, an array of rows — and a read-only block inside a form registers nothing, so
"show me the details" and "fill them in" become one zone with two answers. 0081 is the load-bearing
one and amends 0023: a zone declares the field paths it reads, and that declaration is both the refresh
trigger and the request body, so no second concept exists to drift. A zone whose needs are not all
filled is never called, which is the whole of cascade sequencing and replaces the dependency graph that
looks unavoidable — clearing an upstream value leaves a downstream need unfilled, so an impossible
combination is never sent rather than guarded against. A partial that carries data is a POST; filters
keep 0023's GET. 0082 splits the two things that look like one feature: reveal hides and never touches
values, a zone clears what it produced because that value is wrong rather than hidden, and getting
those backwards each way was the longest wrong turn in the design. Its condition is data rather than a
closure, a record of path to expected value that is an AND with no OR — needing OR is the signal to use
a zone — which is the whole of what kept an expression language off the wire. 0083 keeps actions
separate and pays the cost properly: a form is created from its action and its field names are checked
against that action's input, so nothing is generated and nothing is restated. The check is compile-time
only and always will be, because Standard Schema exposes no runtime introspection; requiredness moves
into the schema, and whether it agrees with the form's conditions is the one thing that cannot be
verified.
Record 0084 pins the invariant that forms made load-bearing: a remapper normalises representation and
never presentation, because the same remapped value a datalist displays is what seeds an edit form's
controls — a remapper that returned `"$1,234"` would put `"$1,234"` in the input and then in the
submission. Display and input diverge only at the renderer; a canonical shape that is itself wrong for
a semantic gets a new kind rather than a formatted variant; and the outbound direction belongs to the
action's schema, so the SDK coerces adapter-to-wire and nothing else.
Records 0085–0089 carry forms from record to working screen. 0085 settles the question 0083 parked by
asking what each control *is*: submit invokes the bound action and clear restores the draft, so both
cross the wire as wording and the renderer places them — not blocks, not a slot, and never a second
action. 0086 resolves the ambiguity a form exposed in 0068's group — the first place data flows back —
by making the rule one line: a group's key holds an object, display and submission alike, and the name
gate stops at that key knowingly. 0087 gives the form one channel for its opening draft, because the
edit form needs it anyway and per-field defaults would be a second mechanism covering the weaker half;
keys are checked, values coerce at emit, and the fields a draft coerces against are exactly the ones
that reached the tree, reported by each block as it emits. 0088 records the three-way prototype
bake-off the renderer's state model came from: the DOM owns every value, react-hook-form supplies the
bookkeeping, TanStack Form is out on a recorded type collapse, and `shouldUnregister` is the
load-bearing configuration an upgrade must re-verify. 0089 extends 0083's thesis one level down —
option sets, like names, are declared once and derived — with the enum builder carrying its options as
literal types so `z.enum(field.getOptionValues())` compiles without a cast.

Three pieces are parked rather than built, each in the record it follows from: **row views**, which is
what a calendar click needs and what `orders/detail` is faking today (0077); **the view's query
string**, which is what paging and filters both need (0077); and **the standalone client**, the
drop-in `<script>` and `<link>` mode that would make "you never write frontend code" true (0079).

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
| [0093](0093-a-row-view-is-addressed-by-an-id.md) | A row view is addressed by an id, and a relation leads to one (settles 0077's parked row views) |
