# Architecture decision records

Each ADR records one accepted or superseded architecture decision. Use [architecture.md](../architecture.md) for the current design. Use [glossary.md](../glossary.md) for current terms.

ADRs keep their decision number. ADR 0067 does not exist.

| ADR                                                                                     | Decision                                                                |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [0001](0001-keep-the-built-in-field-kind-list-small.md)                                 | Keep the built-in field kind list small                                 |
| [0002](0002-declare-only-data-that-a-renderer-cannot-infer.md)                          | Declare only data that a renderer cannot infer                          |
| [0003](0003-add-cardinality-only-where-many-values-have-defined-behavior.md)            | Add cardinality only where many values have defined behavior            |
| [0004](0004-keep-routing-out-of-the-protocol.md)                                        | Keep routing out of the protocol                                        |
| [0005](0005-define-relation-targets-in-the-field.md)                                    | Define relation targets in the field                                    |
| [0006](0006-use-different-structures-for-ref-and-has-fields.md)                         | Use different structures for ref and has fields                         |
| [0007](0007-identify-every-node-with-kind.md)                                           | Identify every node with `kind`                                         |
| [0008](0008-separate-protocol-properties-from-row-data.md)                              | Separate protocol properties from row data                              |
| [0009](0009-use-named-and-closed-view-slots.md)                                         | Use named and closed view slots                                         |
| [0010](0010-builders-produce-nodes-through-a-symbol.md)                                 | Builders produce nodes through a symbol                                 |
| [0011](0011-include-the-field-name-in-the-builder-type.md)                              | Include the field name in the builder type                              |
| [0012](0012-keep-resources-in-the-sdk-authoring-api.md)                                 | Keep resources in the SDK authoring API                                 |
| [0013](0013-do-not-prefix-protocol-type-names.md)                                       | Do not prefix protocol type names                                       |
| [0014](0014-check-authoring-strictly-and-process-row-data-safely.md)                    | Check authoring strictly and process row data safely                    |
| [0015](0015-remap-values-when-a-producer-creates-protocol-data.md)                      | Remap values when a producer creates protocol data                      |
| [0016](0016-make-the-remapper-complete-and-overridable.md)                              | Make each role remapper map complete and extensible                     |
| [0017](0017-report-invalid-values-through-ondefect.md)                                  | Report invalid values through `onDefect`                                |
| [0018](0018-use-an-augmentable-registry-for-field-kinds.md)                             | Use an augmentable registry for field kinds                             |
| [0019](0019-use-one-remapping-service-for-all-producers.md)                             | Use one remapping service for all producers                             |
| [0020](0020-resolve-primitives-and-blocks-from-registries.md)                           | Resolve primitives and blocks from registries                           |
| [0021](0021-use-zones-as-refresh-and-state-scopes.md)                                   | Use zones as refresh and state scopes                                   |
| [0022](0022-declare-filters-on-zones-and-place-controls-separately.md)                  | Declare filters on zones and place controls separately                  |
| [0023](0023-let-the-web-host-own-urls-and-partial-refresh.md)                           | Let the web host own URLs and partial refresh                           |
| [0024](0024-use-tanstack-for-web-navigation-and-caching.md)                             | Use TanStack for web navigation and caching                             |
| [0025](0025-use-semantic-nodes-and-slots.md)                                            | Use semantic nodes and slots                                            |
| [0026](0026-define-primitives-blocks-views-and-zones.md)                                | Define primitives, blocks, views, and zones                             |
| [0027](0027-treat-detail-views-as-read-only-forms.md)                                   | Treat detail views as read-only forms                                   |
| [0028](0028-place-one-filter-bar-for-each-zone.md)                                      | Place one filter bar for each zone                                      |
| [0029](0029-throw-for-invalid-protocol-structure.md)                                    | Throw for invalid protocol structure                                    |
| [0030](0030-build-blocks-from-overridable-parts.md)                                     | Build blocks from overridable parts                                     |
| [0031](0031-give-each-registry-a-fallback.md)                                           | Give each registry a fallback                                           |
| [0032](0032-give-the-view-a-kind.md)                                                    | Give the view a kind                                                    |
| [0033](0033-run-a-view-producer-for-each-request.md)                                    | Run a view producer for each request                                    |
| [0034](0034-let-the-app-assemble-resources.md)                                          | Let the app assemble resources                                          |
| [0035](0035-load-one-resource-at-a-time.md)                                             | Load one resource at a time                                             |
| [0036](0036-use-the-manifest-as-app-shell-startup-data.md)                              | Use the manifest as app-shell startup data                              |
| [0037](0037-author-navigation-explicitly.md)                                            | Author navigation explicitly                                            |
| [0038](0038-use-direct-bindings-for-cross-references.md)                                | Use direct bindings for cross-references                                |
| [0039](0039-provide-app-methods-not-an-http-server.md)                                  | Provide app methods, not an HTTP server                                 |
| [0040](0040-build-the-ui-with-coss-components.md)                                       | Build the UI with coss components                                       |
| [0041](0041-let-backlitapp-manage-runtime-services.md)                                  | Let BacklitApp manage runtime services                                  |
| [0042](0042-use-one-coss-instance.md)                                                   | Use one coss instance                                                   |
| [0043](0043-load-frontend-regions-independently.md)                                     | Load frontend regions independently                                     |
| [0044](0044-let-the-host-own-routing.md)                                                | Let the host own routing                                                |
| [0045](0045-let-zones-fetch-and-blocks-render.md)                                       | Let zones fetch and blocks render                                       |
| [0046](0046-use-one-backlit-context.md)                                                 | Use one Backlit context                                                 |
| [0047](0047-put-the-design-system-in-its-own-package.md)                                | Put the design system in its own package                                |
| [0048](0048-keep-the-design-system-dependency-one-way.md)                               | Keep the design-system dependency one-way                               |
| [0049](0049-theme-the-ui-with-design-tokens.md)                                         | Theme the UI with design tokens                                         |
| [0050](0050-keep-authored-elements-separate-from-protocol-blocks.md)                    | Keep authored elements separate from protocol blocks                    |
| [0051](0051-give-each-view-its-own-header.md)                                           | Give each view its own header                                           |
| [0052](0052-resolve-navigation-icon-tokens-from-a-registry.md)                          | Resolve navigation icon tokens from a registry                          |
| [0053](0053-add-a-semantic-tone-to-enum-options.md)                                     | Add a semantic tone to enum options                                     |
| [0054](0054-put-grouping-in-the-protocol-and-arrangement-in-the-renderer.md)            | Put grouping in the protocol and arrangement in the renderer            |
| [0055](0055-define-node-categories-by-slot-source.md)                                   | Define node categories by slot source                                   |
| [0056](0056-put-zones-only-in-authored-slots.md)                                        | Put zones only in authored slots                                        |
| [0057](0057-use-groups-for-families-and-sections-for-named-regions.md)                  | Use groups for families and sections for named regions                  |
| [0058](0058-define-widgets-as-a-block-family.md)                                        | Define widgets as a block family                                        |
| [0059](0059-keep-local-interaction-state-in-the-renderer.md)                            | Keep local interaction state in the renderer                            |
| [0060](0060-type-a-zone-by-its-produced-content.md)                                     | Type a zone by its produced content                                     |
| [0061](0061-serialize-a-zone-as-a-plain-node.md)                                        | Serialize a zone as a plain node                                        |
| [0062](0062-name-only-useful-type-concepts.md)                                          | Name only useful type concepts                                          |
| [0063](0063-write-plain-code-comments-for-every-member.md)                              | Write plain code comments for every member                              |
| [0064](0064-write-component-properties-at-the-component.md)                             | Write component properties at the component                             |
| [0065](0065-give-the-renderer-a-link-component-not-a-router.md)                         | Give the renderer a Link component, not a router                        |
| [0066](0066-build-the-backlit-shell-from-the-manifest.md)                               | Build the Backlit shell from the manifest                               |
| [0068](0068-define-a-field-group-as-a-field-kind.md)                                    | Define a field group as a field kind                                    |
| [0069](0069-project-one-record-through-declared-fields.md)                              | Project one record through declared fields                              |
| [0070](0070-use-panels-for-bounded-content-and-sections-for-page-regions.md)            | Use panels for bounded content and sections for page regions            |
| [0071](0071-define-page-regions-as-section-slots.md)                                    | Define page regions as section slots                                    |
| [0072](0072-rename-properties-to-datalist-and-declare-peer-rows.md)                     | Rename properties to datalist and declare peer rows                     |
| [0073](0073-key-table-footer-values-by-column.md)                                       | Key table footer values by column                                       |
| [0074](0074-install-one-extension-unit-on-each-side.md)                                 | Install one extension unit on each side                                 |
| [0075](0075-keep-kind-registries-open-and-node-definitions-closed.md)                   | Keep kind registries open and node definitions closed                   |
| [0076](0076-compare-extension-identity-at-startup.md)                                   | Compare extension identity at startup                                   |
| [0077](0077-name-block-fields-by-semantic-role.md)                                      | Name block fields by semantic purpose                                   |
| [0078](0078-do-not-bundle-contract-declarations.md)                                     | Do not bundle contract declarations                                     |
| [0079](0079-compile-extension-css-in-the-application.md)                                | Compile extension CSS in the application                                |
| [0080](0080-give-forms-an-authored-content-slot.md)                                     | Give forms an authored content slot                                     |
| [0081](0081-let-a-zone-declare-its-input-paths.md)                                      | Let a zone declare its input paths                                      |
| [0082](0082-hide-with-reveal-conditions-and-invalidate-with-zones.md)                   | Hide with reveal conditions and invalidate with zones                   |
| [0083](0083-bind-each-form-to-an-action-schema.md)                                      | Bind each form to an action schema                                      |
| [0084](0084-let-remappers-normalize-and-renderers-format.md)                            | Let remappers normalize and renderers format                            |
| [0085](0085-put-submit-and-clear-labels-on-the-form-node.md)                            | Put submit and clear labels on the form node                            |
| [0086](0086-submit-a-field-group-as-one-object.md)                                      | Submit a field group as one object                                      |
| [0087](0087-put-the-opening-draft-on-the-form.md)                                       | Put the opening draft on the form                                       |
| [0088](0088-keep-form-values-in-the-dom-and-use-react-hook-form-for-tracking.md)        | Keep form values in the DOM and use react-hook-form for tracking        |
| [0089](0089-declare-enum-options-once.md)                                               | Declare enum options once                                               |
| [0090](0090-return-action-rejections-as-validation-errors.md)                           | Return action rejections as validation errors                           |
| [0091](0091-place-each-validation-error-at-its-path.md)                                 | Place each validation error at its path                                 |
| [0092](0092-return-one-action-success-response.md)                                      | Return one action success response                                      |
| [0093](0093-address-a-record-view-with-an-identifier.md)                                | Address a record view with an identifier                                |
| [0094](0094-let-views-and-actions-declare-parameters.md)                                | Let views and actions declare parameters                                |
| [0095](0095-keep-block-metadata-flat-and-call-fields-fields.md)                         | Keep block metadata flat and call fields fields                         |
| [0096](0096-use-glossary-terms-in-protocol-data.md)                                     | Use glossary terms in protocol data                                     |
| [0097](0097-declare-relation-direction-and-display-data.md)                             | Declare relation direction and display data                             |
| [0098](0098-use-params-for-names-and-args-for-values.md)                                | Use params for names and args for values                                |
| [0099](0099-serve-lookup-records-through-declared-picks.md)                             | Serve lookup records through declared picks                             |
| [0100](0100-use-one-response-vocabulary.md)                                             | Use one response vocabulary                                             |
| [0101](0101-keep-host-adapters-as-transport-codecs.md)                                  | Keep host adapters as transport codecs                                  |
| [0102](0102-use-one-request-context.md)                                                 | Use one request context                                                 |
| [0103](0103-run-middleware-before-resolvers.md)                                         | Run middleware before resolvers                                         |
| [0104](0104-expose-storage-through-the-request-context.md)                              | Expose storage through the request context                              |
| [0105](0105-support-conditional-production-and-builder-macros.md)                       | Support conditional production and builder macros                       |
| [0106](0106-apply-authorization-at-three-levels.md)                                     | Apply authorization at three levels                                     |
| [0107](0107-answer-a-missing-address-with-an-error-response.md)                         | Answer a missing address with an error response                         |
| [0108](0108-show-transport-failures-in-the-interface.md)                                | Show transport failures in the interface                                |
| [0109](0109-run-every-request-through-one-kernel.md)                                    | Run every request through one kernel                                    |
| [0110](0110-hold-search-state-as-one-flat-object.md)                                    | Hold search state as one flat object                                    |
| [0111](0111-format-search-state-with-brackets-and-repeated-keys.md)                     | Format search state with brackets and repeated keys                     |
| [0112](0112-read-and-write-search-state-through-a-host-adapter.md)                      | Read and write search state through a host adapter                      |
| [0113](0113-build-public-documentation-as-a-blume-workspace-app.md)                     | Build public documentation as a Blume workspace app                     |
| [0114](0114-generate-reference-output-from-runnable-examples.md)                        | Generate reference output from runnable examples                        |
| [0115](0115-show-reference-examples-in-independent-views.md)                            | Show reference examples in independent views                            |
| [0116](0116-organize-reference-examples-by-resource-files.md)                           | Organize reference examples by resource files                           |
| [0117](0117-target-redirects-with-view-definitions.md)                                  | Target redirects with view definitions                                  |
| [0118](0118-separate-page-and-zone-refresh-helpers.md)                                  | Separate page and zone refresh helpers                                  |
| [0119](0119-model-field-presentation-with-roles-and-variants.md)                        | Model field presentation with roles and variants                        |
| [0120](0120-configure-fields-through-immutable-copies.md)                               | Configure fields through immutable copies                               |
| [0121](0121-break-resource-reference-cycles-with-a-view-annotation.md)                  | Break resource reference cycles with a view annotation                  |
| [0122](0122-model-one-resource-per-database-table.md)                                   | Model one resource per database table                                   |
| [0123](0123-register-search-state-as-atoms-on-scopes.md)                                | Register search state as atoms on scopes                                |
| [0124](0124-reserve-one-root-keyword-per-atom-kind.md)                                  | Reserve one root keyword per atom kind                                  |
| [0125](0125-express-sort-order-in-json-api-form.md)                                     | Express sort order in JSON:API form                                     |
| [0126](0126-reset-dependent-state-through-kind-flags.md)                                | Reset dependent state through kind flags                                |
| [0127](0127-provide-runtime-values-where-the-data-is-available.md)                      | Provide runtime values where the data is available                      |
| [0128](0128-model-row-targets-as-link-submit-and-href-entries.md)                       | Model row targets as link, submit, and href entries                     |
| [0129](0129-hoist-target-addresses-and-carry-the-rest-per-row.md)                       | Hoist target addresses and carry the rest per row                       |
| [0130](0130-display-relationships-through-fields-of-the-target-resource.md)             | Display relationships through fields of the target resource             |
| [0131](0131-emit-field-nodes-with-the-row-available.md)                                 | Emit field nodes with the row available                                 |
| [0132](0132-author-variant-parameters-as-values-or-functions.md)                        | Author variant parameters as values or functions                        |
| [0133](0133-express-conditionals-through-composition.md)                                | Express conditionals through composition                                |
| [0134](0134-take-the-data-first-so-callbacks-know-the-row.md)                           | Take the data first so callbacks know the row                           |
| [0135](0135-type-per-record-callbacks-from-the-place-that-knows-the-row.md)             | Type per-record callbacks from the place that knows the row             |
| [0136](0136-state-the-surface-a-request-renders-into.md)                                | State the surface a request renders into                                |
| [0137](0137-open-dialog-views-as-masked-routes-the-host-owns.md)                        | Open dialog views as masked routes the host owns                        |
| [0138](0138-author-the-surface-on-the-link-targets-address.md)                          | Author the surface on the link target's address                         |
| [0139](0139-refresh-the-lookup-instead-of-returning-the-created-record.md)              | Refresh the lookup instead of returning the created record              |
| [0140](0140-size-blocks-by-their-container-not-the-viewport.md)                         | Size blocks by their container, not the viewport                        |
| [0141](0141-read-applied-state-from-the-url.md)                                         | Read applied state from the URL                                         |
| [0142](0142-extend-a-multi-column-sort-with-a-shift-click.md)                           | Extend a multi-column sort with a Shift-click                           |
| [0143](0143-register-a-tables-state-pair-on-one-scope.md)                               | Register a table's state pair on one scope                              |
| [0144](0144-write-conditions-as-a-typed-tree-not-expression-strings.md)                 | Write conditions as a typed tree, not expression strings                |
| [0145](0145-conditions-read-current-form-data-submission-reads-the-dom.md)              | Conditions read current form data; submission reads the DOM             |
| [0146](0146-mint-form-zones-from-the-form-with-needs-as-trigger-and-projection.md)      | Mint form zones from the form, with needs as trigger and projection     |
| [0147](0147-repeat-rows-as-a-client-side-array-with-row-scoped-conditions.md)           | Repeat rows as a client-side array with row-scoped conditions           |
| [0148](0148-fill-fields-through-lookups-declared-from-either-side.md)                   | Fill fields through lookups, declared from either side                  |
| [0149](0149-represent-conditions-as-predicates-groups-and-quantifiers.md)               | Represent conditions as predicates, groups, and quantifiers             |
| [0150](0150-author-form-conditions-from-typed-paths.md)                                 | Author form conditions from typed paths                                 |
| [0151](0151-keep-type-helpers-independent-of-backlit.md)                                | Keep type helpers independent of Backlit                                |
| [0152](0152-keep-shouldunregister-true-and-let-react-hook-form-own-the-payload.md)      | Keep `shouldUnregister: true` and let react-hook-form own the payload   |
| [0153](0153-repeat-one-run-of-fields-with-the-key-and-limits-on-the-block.md)           | Repeat one run of fields, with the key and limits on the block          |
| [0154](0154-serve-options-through-lookups-with-params-on-enum-and-ref.md)               | Serve options through lookups with params, on enum and ref              |
| [0155](0155-build-target-registry-entries-from-stable-fields.md)                        | Build target registry entries from stable fields                        |
| [0156](0156-use-submitto-for-small-action-forms.md)                                     | Use `submitTo` for small action forms                                   |
| [0157](0157-separate-navigation-attachments-from-visit-controls.md)                     | Separate navigation attachments from visit controls                     |
| [0158](0158-give-the-date-field-a-precision-and-a-time-zone.md)                         | Give the date field a precision and a time zone                         |
| [0159](0159-add-a-list-block-with-five-positions.md)                                    | Add a list block with five positions                                    |
| [0160](0160-group-any-blocks-without-layout-controls.md)                                | Group any blocks without layout controls                                |
| [0161](0161-name-each-list-kind-by-what-its-rows-are.md)                                | Name each list kind by what its rows are                                |
| [0162](0162-describe-each-item-list-row-on-its-own.md)                                  | Describe each item list row on its own                                  |
| [0163](0163-add-a-timeline-block-with-six-positions.md)                                 | Add a timeline block with six positions                                 |
| [0164](0164-add-a-bar-list-widget-as-the-first-chart.md)                                | Add a bar list widget as the first chart                                |
| [0165](0165-give-the-text-field-a-format-and-render-markdown-on-the-client.md)          | Give the text field a format and render markdown on the client          |
| [0166](0166-give-the-number-field-a-format-with-flat-options.md)                        | Give the number field a format with flat options                        |
| [0167](0167-add-a-compact-display-variant-and-a-decimals-option-to-the-number-field.md) | Add a compact display variant and a decimals option to the number field |
| [0168](0168-add-a-segments-block-that-draws-one-select-filter.md)                       | Add a segments block that draws one select filter                       |
| [0169](0169-carry-search-state-on-a-view-target.md)                                     | Carry search state on a view target                                     |
| [0170](0170-add-a-number-range-filter-drawn-as-a-slider-with-two-inputs.md)             | Add a number range filter drawn as a slider with two inputs             |
| [0171](0171-separate-the-markdown-preview-from-the-markdown-display.md)                 | Separate the markdown preview from the markdown display                 |
| [0172](0172-compose-a-widget-from-a-context-a-stat-and-a-chart.md)                      | Compose a widget from a context, a stat, and a chart                    |
| [0173](0173-draw-the-chart-family-on-tanstack-charts.md)                                | Draw the chart family on TanStack Charts                                |
| [0174](0174-add-a-tabs-block-with-local-state.md)                                       | Add a tabs block with local state                                       |
| [0175](0175-draw-the-chart-family-on-recharts-with-tremor-as-the-model.md)              | Draw the chart family on Recharts with Tremor as the model              |
| [0176](0176-add-a-line-chart-as-the-first-axis-chart.md)                                | Add a line chart as the first axis chart                                |
| [0177](0177-register-the-markdown-preview-as-a-block.md)                                | Register the Markdown preview as a block                                |
| [0178](0178-register-the-markdown-display-as-a-block.md)                                | Register the Markdown display as a block                                |
| [0179](0179-widen-the-link-component-to-carry-what-a-control-attaches.md)               | Widen the link component to carry what a control attaches               |
| [0180](0180-build-the-ui-with-the-shadcn-design-system.md)                              | Build the UI with the shadcn design system                              |
| [0181](0181-draw-the-date-field-on-react-aria.md)                                       | Draw the date field on React Aria                                       |
| [0182](0182-draw-every-icon-through-one-registry.md)                                    | Draw every icon through one registry                                    |
| [0183](0183-give-an-action-an-intent-and-a-primary-flag.md)                             | Give an action an intent and a primary flag                             |
| [0184](0184-fill-the-breadcrumb-from-the-view.md)                                       | Fill the breadcrumb from the view                                       |
| [0185](0185-switch-areas-from-the-brand-menu.md)                                        | Switch areas from the brand menu                                        |
| [0186](0186-mark-stale-content-as-pending.md)                                           | Mark stale content as pending                                           |
| [0187](0187-react-to-a-new-node-inside-the-block.md)                                    | React to a new node inside the block                                    |
| [0188](0188-drop-cached-data-after-an-action.md)                                        | Drop cached data after an action                                        |
| [0189](0189-give-a-host-component-the-address-of-its-view.md)                           | Give a host component the address of its view                           |
| [0190](0190-put-the-chart-components-in-the-design-system.md)                           | Put the chart components in the design system                           |
| [0191](0191-add-a-category-bar-chart.md)                                                | Add a category bar chart                                                |
| [0192](0192-replace-the-sparkline-with-a-spark-area-chart.md)                           | Replace the sparkline with a spark area chart                           |
| [0193](0193-group-the-navigation-entries-of-an-area.md)                                 | Group the navigation entries of an area                                 |
| [0194](0194-translate-parsed-state-through-a-group-callback.md)                         | Translate parsed state through a group callback                         |
| [0195](0195-attach-the-callback-of-a-definition-with-use.md)                            | Attach the callback of a definition with `use`                          |
| [0196](0196-build-a-resolver-in-stages.md)                                              | Build a resolver in stages                                              |
| [0197](0197-declare-every-field-in-the-resource.md)                                     | Declare every field in the resource                                     |
| [0198](0198-read-a-record-for-its-shape.md)                                             | Read a record for its shape                                             |
| [0199](0199-give-the-text-and-number-fields-an-identifier-format.md)                    | Give the text and number fields an identifier format                    |
| [0200](0200-add-an-indicator-display-variant-with-a-derived-hue.md)                     | Add an indicator display variant with a derived hue                     |
| [0201](0201-add-a-json-field-kind.md)                                                   | Add a JSON field kind                                                   |
| [0202](0202-add-an-image-field-kind-and-arrange-it-in-a-group.md)                       | Add an image field kind and arrange it in a group                       |
| [0203](0203-give-the-request-context-an-http-object-with-a-cookie-jar.md)               | Give the request context an HTTP object with a cookie jar               |
| [0204](0204-resolve-the-address-before-middleware-and-mark-definitions-public.md)       | Resolve the address before middleware and mark definitions public       |
| [0205](0205-reject-a-private-address-without-a-user-in-the-core.md)                     | Reject a private address without a user in the core                     |
| [0206](0206-build-view-and-lookup-responses-from-the-context.md)                        | Build view and lookup responses from the context                        |
| [0207](0207-let-an-extension-contribute-middleware-and-areas.md)                        | Let an extension contribute middleware and areas                        |
| [0208](0208-define-zones-on-resources-as-independent-refresh-units.md)                  | Define zones on resources as independent refresh units                  |
