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
authored — blocks as overridable parts, and a fallback carried in every registry.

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
