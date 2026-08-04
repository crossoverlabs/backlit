# Architecture

What Backlit is, in one read. Terms mean what `glossary.md` says; each section cites
the ADRs that settled it, and the ADRs keep the full derivations. Where the code has
not yet caught up with a settled decision, `migration.md` tracks the gap.

## The shape of the system

Backlit is a protocol with two sides. On one side an SDK authors admin panels as data —
trees of nodes. On the other, renderers draw them; the web renderer is the one Backlit
ships. Backlit ships methods, not a server (ADR 0039): the host mounts them, owns every
URL (ADR 0004, 0023), and composes the shell.

Packages: `contract` (the wire types), `sdk` (authoring and emit), `ui` (the web
renderer), `design-system` (the vendored coss components), `calendar` (the first
extension). `apps/playground` is the reference host.

## Protocol

Everything that crosses the wire is a node: a kind, and what that kind declares
(ADR 0007, 0032). The protocol declares only what a renderer cannot infer (ADR 0002),
its vocabulary is semantic rather than positional (ADR 0025), and it knows nothing of
routing (ADR 0004). A node that carries values splits them from configuration: meta
configures, data is values (ADR 0008). Reserved keys and author-chosen keys never share
an object (ADR 0094), which is why no key needs a sigil.

## Resources and fields

A resource is a named collection of fields and the authoring surface views and actions
attach to — authoring-only, never on the wire (ADR 0012). Fields are the primitives of
the system, everywhere: declared once on the resource, projected into blocks with
`pick()`, remapped at emit, drawn by primitives in the renderer.

The field kind list is small, and variants are formats (ADR 0001): text, number,
boolean, date, enum, ref, has, group. Presentation rides as hints; a format is
semantics, not a hint. A field builder carries its name in its type (ADR 0011), so a
typo in a picked name is a compile error. The kind registry is augmentable — an
extension adds a kind by interface merging and a factory macro (ADR 0018).

Relations are structural, not flagged: a ref points at one record, a has at a set
(ADR 0006), and each carries its target inline (ADR 0005) — the view it leads to and
what to read off the related record. A relation fills its target's params, checked at
compile time (ADR 0094).

## Views, actions, addresses

There is one kind of view and one kind of action. Each is registered on a resource
under a name and declares the params that scope it; a view or action with no params is
complete on its own (ADR 0094). A view is a resolver evaluated on every request — data
is never baked in (ADR 0033).

The address is the triple `{ resource, view, params }` — abstract, serialized into
URLs only by the host. Its string form is its key, derived and never stored. Identity
travels in the address, the payload in the body, state in the query (ADR 0093, 0094,
0023). An address is judged before anything runs: wrong arity is a not-found.

An action validates its payload against its schema; what survives is the validated
payload, and that is what the handler receives. The handler answers with a failure — an
ordinary value carrying a code and errors, never an exception (ADR 0090) — or a success
response: notifications, and at most one of redirect or refresh (ADR 0092). An error
lands where its path points (ADR 0091).

## Emit

Builders author nodes and emit them through a symbol (ADR 0010). A producer is anything
a slot accepts; a builder with no slots produces its node at once, one with slots first
produces what sits inside them. Emit is where the two failure families split: a broken
tree is structural invalidity and throws (ADR 0029); a value that cannot be sent is a
defect, reported to the reporter and never fatal (ADR 0017).

Remapping is a global producer primitive (ADR 0015, 0019): a kind-keyed remapper turns
fetched values into wire-safe ones, exhaustively and overridably (ADR 0016) — per block
with `useRemapper`, globally for data-source quirks. A remapper remaps; a renderer
formats (ADR 0084).

## Blocks

A block is an affordance the author places in a content slot; whether it has slots of
its own is a separate fact. Container blocks declare slots — named, semantic, closed
(ADR 0009, 0055) — and widgets are the family of small-figure blocks that sit together
in a widget group (ADR 0057). Blocks are authored as overridable parts (ADR 0030).

The shipped kinds: table, panel, section, datalist (a projection over one record —
ADR 0069, 0072), callout, form, form-fields, widget group, stat. Every block that
declares fields declares them as `fields`; peers say which of them share a line. A
block's metadata is flat — title, description, badge, footnote, each with an optional
companion icon — and where it sits is the renderer's decision.

## Zones and partials

The zone is the unit of independent refresh (ADR 0021): a boundary whose content comes
from its own resolver, addressed by its name within a view — identity, not position. A
zone may sit in any slot, never inside what another zone's callback returns, because
that content does not exist until the fetch runs (ADR 0056). A partial asks for one
zone: the view's own address, marked with the zone header, answered with the bare zone
node — composition runs, one callback runs, everything else is skipped (ADR 0023,
0056).

What a form-embedded zone declares it needs, produces, and reveals is settled in
ADR 0081 and 0082 but held out of the vocabulary until the zone rework lands.

## Forms

A form is a block that collects values and submits them to one action as its payload,
and it binds to that action's schema — field names are checked at compile time, nothing
restated (ADR 0083). It opens with its initial values (ADR 0087); after that the DOM
owns every value and react-hook-form does the bookkeeping (ADR 0088). Submit and clear
cross the wire as wording only (ADR 0085). A group's key holds an object, display and
submission alike (ADR 0086); option sets are declared once and derived (ADR 0089).

## App, manifest, extensions

The app assembles resources into areas and owns the resource namespace (ADR 0034);
resources load lazily, one at a time (ADR 0035). Navigation is authored, not derived
(ADR 0037), and an entry may only name a complete address. The manifest is what the
client boots from — preferences, areas, extensions — answered without loading a single
resource (ADR 0036).

An extension is one thing per side, installed under one name (ADR 0074): a server half
the app runs once, a client half declaring what it draws. Parity between the halves is
checked on identity, not capability (ADR 0076). The calendar proves the seams: a new
kind by augmentation, a component by registry, coercion by remapper.

## Renderers

A renderer is anything that consumes the protocol and creates a UI from it. The web
renderer resolves primitives and blocks from registries, each carrying its own fallback
(ADR 0020, 0031); a primitive's component draws one field as a display or an input. The
node dispatcher renders any tree; pages render one view at an address; the shell wraps
every screen, and the host composes it — Backlit authors no chrome outside its own
elements (ADR 0050, 0066).

The client is the web renderer's fetch seam: manifest, views, zones, actions. A missing
view is a not-found answered with null; a fetch error throws. Caching and refresh live
above it in the request cache (ADR 0024, 0041, 0046); the host owns the router and
supplies link and navigate (ADR 0044).

## Design system

The UI is composed entirely of coss components, vendored by copy (ADR 0040, 0047), on
one instance shared with the host (ADR 0042). The boundary is one-way by definition,
and the litmus is "would a non-Backlit app use it unchanged?" (ADR 0048). Theming is a
set of CSS variables the host overrides; a hardcoded colour is a bug (ADR 0049). The
host compiles one stylesheet over every package that puts classes on a page; extensions
ship their own CSS (ADR 0079).

## Hosts

A host mounts Backlit's route-shaped methods under its own URL scheme (ADR 0039, 0023).
Two request shapes serve everything: a whole view, or one zone by header. The reference
serialization of an address is `resource/view/…params` — a fixed prefix and a
positional tail the client forwards without understanding (ADR 0094). The playground is
the reference host: Hono on the server, TanStack Router on the client, a JSON stand-in
for a database.
