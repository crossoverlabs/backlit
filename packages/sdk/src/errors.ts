/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * Thrown at emit when a field kind reaches remapping with no registered
 * fallback remapper. That is a configuration gap, not bad data, so it fails
 * loud. Args fill the message: field role, field kind, then field name.
 */
export const E_MISSING_FIELD_REMAPPER = createError<[role: string, kind: string, name: string]>(
  'No remapper for role "%s" and field kind "%s" (field "%s"). Register one with ' +
    'remappers.registerRole() or remappers.registerRemappers().',
  'E_MISSING_FIELD_REMAPPER'
)

/** Thrown when remappers are added to a role that has not been registered. */
export const E_UNKNOWN_FIELD_REMAPPER_ROLE = createError<[role: string]>(
  'Cannot register remappers for field role "%s". Register the complete role first with ' +
    'remappers.registerRole().',
  'E_UNKNOWN_FIELD_REMAPPER_ROLE'
)

/**
 * Thrown when a navigation entry points at a resource the app never registered.
 * That is an authoring mistake — a typo or a resource left off the app — so it
 * fails loud at compose. Args fill the message: the entry's label, then the
 * unknown resource name.
 */
export const E_UNKNOWN_NAVIGATION_RESOURCE = createError<[label: string, resource: string]>(
  'Navigation entry "%s" points at resource "%s", which is not registered on the app.',
  'E_UNKNOWN_NAVIGATION_RESOURCE'
)

/**
 * Thrown when the same resource name is registered in two areas. Resource names
 * are globally unique because the wire addresses a resource by name alone, with
 * no area in it — two areas claiming one name would leave the address
 * ambiguous. Args fill the message: the name, then the two areas.
 */
export const E_DUPLICATE_RESOURCE = createError<[name: string, first: string, second: string]>(
  'Resource "%s" is registered in both the "%s" and "%s" areas. Resource names must be unique across areas.',
  'E_DUPLICATE_RESOURCE'
)

/**
 * Thrown when an extension contributes an area with the name of an app area
 * or of an area of another extension ([[0207]]). One name would hold two
 * menus. Args fill the message: the area name.
 */
export const E_DUPLICATE_AREA = createError<[name: string]>(
  'Area "%s" is registered twice. An extension area must not use the name of another area.',
  'E_DUPLICATE_AREA'
)

/**
 * Thrown when two views are registered under the same name on one resource. A
 * view name must be unique within its resource, since it is part of the view's
 * address. Args fill the message: the view name, then the resource name.
 */
export const E_DUPLICATE_VIEW = createError<[name: string, resource: string]>(
  'Duplicate view "%s" defined on resource "%s".',
  'E_DUPLICATE_VIEW'
)

/**
 * Thrown when two fields on one resource share a name. A field name is the key
 * its value travels under, so two fields claiming one name would overwrite each
 * other. Args fill the message: the field name, then the resource name.
 */
export const E_DUPLICATE_FIELD = createError<[name: string, resource: string]>(
  'Duplicate field "%s" defined on resource "%s".',
  'E_DUPLICATE_FIELD'
)

/**
 * Thrown when a field is picked by a name the resource does not have. The types
 * already refuse an unknown name, so reaching this means the name came from
 * somewhere untyped. Args fill the message: the field name, then the resource
 * name.
 */
export const E_UNKNOWN_FIELD = createError<[name: string, resource: string]>(
  'Cannot pick unknown field "%s" from resource "%s".',
  'E_UNKNOWN_FIELD'
)

/**
 * Thrown when two actions are registered under the same name on one resource.
 * An action name must be unique within its resource, since it is part of the
 * action's address, and two claiming one name would leave the address
 * ambiguous. Args fill the message: the action name, then the resource name.
 */
export const E_DUPLICATE_ACTION = createError<[name: string, resource: string]>(
  'Duplicate action "%s" defined on resource "%s".',
  'E_DUPLICATE_ACTION'
)

/**
 * Thrown when two lookups are registered under the same name on one resource.
 * A lookup name must be unique within its resource, since it is part of the
 * lookup's address, and two claiming one name would leave the address
 * ambiguous. Args fill the message: the lookup name, then the resource name.
 */
export const E_DUPLICATE_LOOKUP = createError<[name: string, resource: string]>(
  'Duplicate lookup "%s" defined on resource "%s".',
  'E_DUPLICATE_LOOKUP'
)

/**
 * Thrown when a resource loads with a view, an action, or a lookup that has
 * no callback ([[0195]]). The definition was created and `use` was never
 * called on it, so a request to it would have nothing to run. Args fill the
 * message: the kind, the name, then the resource name.
 */
export const E_MISSING_CALLBACK = createError<[kind: string, name: string, resource: string]>(
  'The %s "%s" on resource "%s" has no callback. Call use() on it.',
  'E_MISSING_CALLBACK'
)

/**
 * Thrown when `use` is called a second time on one definition ([[0195]]).
 * A definition runs one callback, and a second would replace the first in
 * silence. Args fill the message: the kind, the name, then the resource name.
 */
export const E_DUPLICATE_CALLBACK = createError<[kind: string, name: string, resource: string]>(
  'The %s "%s" on resource "%s" already has a callback. Call use() one time.',
  'E_DUPLICATE_CALLBACK'
)

/**
 * Thrown when a payload does not pass an action's schema. The schema's errors
 * ride on `cause`, so whoever catches this — a host turning it into a response,
 * a form mapping errors back onto fields — has the full report rather than a
 * flattened message. Args fill the message: the action's address key.
 */
export const E_ACTION_VALIDATION_FAILED = createError<[action: string]>(
  'Validation failed for action "%s".',
  'E_ACTION_VALIDATION_FAILED'
)

/**
 * Thrown by `ctx.fail()` when a handler refuses the payload — an email already
 * taken, a card declined, a slot booked while the form was open. The schema
 * could not have known any of it, and the handler is the only place that can,
 * so it says so in the same terms the schema does: the errors ride on `cause`
 * and reach a form as `ValidationError[]`, equal in shape to a
 * validation failure. Args fill the message: the action's address key.
 */
export const E_ACTION_FAILED = createError<[action: string]>(
  'Action "%s" refused the payload.',
  'E_ACTION_FAILED'
)

/** Thrown when a regular form contains another regular form. */
export const E_NESTED_FORM = createError('A form cannot contain another form.', 'E_NESTED_FORM')

/**
 * Thrown when a resource is loaded by a name the app never registered. This is
 * where a request's address is turned into something real, so an unknown name is
 * a not-found rather than a mistake in the code, and a host can map it to
 * whatever response it wants. Args fill the message: the resource name.
 */
export const E_UNKNOWN_RESOURCE = createError<[name: string]>(
  'Resource "%s" is not registered on the app.',
  'E_UNKNOWN_RESOURCE'
)

/**
 * Thrown when a view or an action is invoked without the params it declares
 * ([[0094]]). A declaration is a statement of what the resolver or handler
 * needs to run at all, so this fails before either runs rather than handing
 * them an incomplete address to discover. A host judges the address's arity
 * first and returns a not-found response before it reaches this code. Args fill the
 * message: the resource name, then the view or action name.
 */
export const E_MISSING_PARAMS = createError<[resource: string, name: string]>(
  '"%s/%s" declares params and was invoked without them.',
  'E_MISSING_PARAMS'
)

/** Thrown when an action target does not supply the action's declared args. */
export const E_ACTION_TARGET_ARGS_MISMATCH = createError<
  [resource: string, action: string, expected: number, received: number]
>('Action target "%s/%s" needs %s args, but received %s.', 'E_ACTION_TARGET_ARGS_MISMATCH')

/** Thrown when a link or visit target does not supply the view's declared args. */
export const E_VIEW_TARGET_ARGS_MISMATCH = createError<
  [resource: string, view: string, expected: number, received: number]
>('View target "%s/%s" needs %s args, but received %s.', 'E_VIEW_TARGET_ARGS_MISMATCH')

/**
 * Thrown when a link or visit target names a filter the target view does not
 * register at the view scope ([[0169]]). Args fill the message: the resource,
 * the view, then the filter name.
 */
export const E_VIEW_TARGET_FILTER_UNKNOWN = createError<
  [resource: string, view: string, filter: string]
>(
  'View target "%s/%s" names the filter "%s", which the view does not register.',
  'E_VIEW_TARGET_FILTER_UNKNOWN'
)

/**
 * Thrown at declaration when a number-range filter's scale is not one
 * ([[0170]]): `min` at or above `max`, or a `step` at or below zero. Args
 * fill the message: the filter name, then what is wrong.
 */
export const E_INVALID_NUMBER_RANGE = createError<[name: string, reason: string]>(
  'Invalid scale for number-range filter "%s": %s.',
  'E_INVALID_NUMBER_RANGE'
)

/** Thrown when a target arg resolves to undefined. */
export const E_TARGET_ARG_UNDEFINED = createError<
  [resource: string, target: string, position: number]
>('Target "%s/%s" received undefined for arg %s.', 'E_TARGET_ARG_UNDEFINED')

/**
 * Thrown when two embedded zones on one page share an ID ([[0208]]). The ID is
 * how a refresh asks for a zone and the zone's namespace in the URL, so a
 * duplicate leaves neither of them reachable. That is a broken tree rather
 * than bad data, which is why it throws instead of being reported.
 *
 * A view request resolves every zone at every depth, so a duplicate throws
 * on the first render. Give one of the two an explicit ID with `setId`. Args
 * fill the message: the duplicated ID.
 */
export const E_DUPLICATE_ZONE = createError<[id: string]>(
  'Duplicate zone ID "%s" on one page. Give one of the zones an explicit ID with setId().',
  'E_DUPLICATE_ZONE'
)

/**
 * Thrown when two zones on one resource share a name ([[0208]]). Args fill
 * the message: the zone name, then the resource name.
 */
export const E_DUPLICATE_ZONE_DEFINITION = createError<[name: string, resource: string]>(
  'Duplicate zone "%s" defined on resource "%s".',
  'E_DUPLICATE_ZONE_DEFINITION'
)

/**
 * Thrown when a zone ID holds a character the URL format cannot carry
 * ([[0208]]). The ID is the zone's namespace in the query string, under the
 * same alphabet a zone name has. A default ID contains the args, so an arg
 * outside the alphabet throws this too. Args fill the message: the ID.
 */
export const E_INVALID_ZONE_ID = createError<[id: string]>(
  'Invalid zone ID "%s". Use letters, digits, "_" and "-" only, in the ID and in each arg.',
  'E_INVALID_ZONE_ID'
)

/**
 * Thrown at emit when a table's footer names a field the table does not have.
 * A footer row puts its values under named fields, so a name that matches none
 * has nowhere to go — that is a typo rather than missing data, and missing
 * data is what an undefined value already covers. Args fill the message: the
 * footer row's label, then the unknown field name.
 */
export const E_UNKNOWN_FOOTER_FIELD = createError<[label: string, field: string]>(
  'Table footer "%s" puts a value under field "%s", which the table does not have.',
  'E_UNKNOWN_FOOTER_FIELD'
)

/**
 * Thrown at emit when a table's footer puts a value under the first field. The
 * label of a footer row occupies the columns drawn before the first field it
 * names, so naming the first leaves the label nowhere to sit. Args fill the
 * message: the footer row's label, then the first field's name.
 */
export const E_FOOTER_LABEL_HAS_NO_ROOM = createError<[label: string, field: string]>(
  'Table footer "%s" puts a value under "%s", the first field, leaving its label nowhere to sit.',
  'E_FOOTER_LABEL_HAS_NO_ROOM'
)

/**
 * Thrown at emit when a list has no title. The title is the one position a
 * row must fill ([[0159]]): it is the main line and the row link.
 */
export const E_LIST_WITHOUT_TITLE = createError(
  'A list must have a title. Pass at least one field as `title` to setFields().',
  'E_LIST_WITHOUT_TITLE'
)

/**
 * Thrown at emit when a list position holds more fields than it draws
 * ([[0159]]). Leading and trailing hold one field or a stacked pair; meta
 * holds up to four. Args fill the message: the position, then its limit.
 */
export const E_LIST_POSITION_OVERFULL = createError<[position: string, limit: number]>(
  'List position "%s" holds more than %d fields.',
  'E_LIST_POSITION_OVERFULL'
)

/**
 * Thrown at emit when a bar list has no label field. The label names each
 * bar; without it the bars cannot be told apart.
 */
export const E_BAR_LIST_WITHOUT_LABEL = createError(
  'A bar list must have a label. Pass one field as `label` to setFields().',
  'E_BAR_LIST_WITHOUT_LABEL'
)

/**
 * Thrown at emit when a bar list has no value field. The value gives the
 * width of each bar, so a bar list without one has no bars.
 */
export const E_BAR_LIST_WITHOUT_VALUE = createError(
  'A bar list must have a value. Pass one number field as `value` to setFields().',
  'E_BAR_LIST_WITHOUT_VALUE'
)

/**
 * Thrown at emit when the value of a bar list is not a number field. The
 * width of a bar reads the value as a quantity. Args fill the message: the
 * field name, then its kind.
 */
export const E_BAR_LIST_VALUE_NOT_NUMBER = createError<[name: string, kind: string]>(
  'Bar list value "%s" is a %s field. The value must be a number field.',
  'E_BAR_LIST_VALUE_NOT_NUMBER'
)

/**
 * Thrown at emit when a spark area chart has no x field. The x field gives
 * the position of each row, so a chart without one has no points.
 */
export const E_SPARK_AREA_CHART_WITHOUT_X = createError(
  'A spark area chart must have an x field. Pass one field as `x` to setFields().',
  'E_SPARK_AREA_CHART_WITHOUT_X'
)

/**
 * Thrown at emit when a spark area chart has no series. Each series is an
 * area, so a chart without one draws nothing.
 */
export const E_SPARK_AREA_CHART_WITHOUT_SERIES = createError(
  'A spark area chart must have a series. Pass at least one number field as `series` to setFields().',
  'E_SPARK_AREA_CHART_WITHOUT_SERIES'
)

/**
 * Thrown at emit when a spark area chart series is not a number field. An
 * area is a quantity over the positions. Args fill the message: the field
 * name, then its kind.
 */
export const E_SPARK_AREA_CHART_SERIES_NOT_NUMBER = createError<[name: string, kind: string]>(
  'Spark area chart series "%s" is a %s field. Series must be number fields.',
  'E_SPARK_AREA_CHART_SERIES_NOT_NUMBER'
)

/**
 * Thrown at emit when a category bar has no values. Each value is a segment,
 * so a bar without one draws nothing.
 */
export const E_CATEGORY_BAR_WITHOUT_VALUES = createError(
  'A category bar must have values. Pass at least one number field as `values` to setFields().',
  'E_CATEGORY_BAR_WITHOUT_VALUES'
)

/**
 * Thrown at emit when a category bar value is not a number field. The width
 * of a segment reads the value as a quantity. Args fill the message: the
 * field name, then its kind.
 */
export const E_CATEGORY_BAR_VALUE_NOT_NUMBER = createError<[name: string, kind: string]>(
  'Category bar value "%s" is a %s field. Values must be number fields.',
  'E_CATEGORY_BAR_VALUE_NOT_NUMBER'
)

/**
 * Thrown at emit when a line chart has no x field. The x field places each
 * row on the axis, so a line chart without one has no points.
 */
export const E_LINE_CHART_WITHOUT_X = createError(
  'A line chart must have an x field. Pass one field as `x` to setFields().',
  'E_LINE_CHART_WITHOUT_X'
)

/**
 * Thrown at emit when a line chart has no series. Each series is a line, so
 * a line chart without one draws nothing.
 */
export const E_LINE_CHART_WITHOUT_SERIES = createError(
  'A line chart must have a series. Pass at least one number field as `series` to setFields().',
  'E_LINE_CHART_WITHOUT_SERIES'
)

/**
 * Thrown at emit when a line chart series is not a number field. A line is
 * a quantity over the axis. Args fill the message: the field name, then its
 * kind.
 */
export const E_LINE_CHART_SERIES_NOT_NUMBER = createError<[name: string, kind: string]>(
  'Line chart series "%s" is a %s field. Series must be number fields.',
  'E_LINE_CHART_SERIES_NOT_NUMBER'
)

/**
 * Thrown at emit when a timeline row has no time. The time is what makes a
 * row an event: it sets the row's place on the rail.
 */
export const E_TIMELINE_WITHOUT_TIME = createError(
  'A timeline must have a time. Pass one date field as `time` to setFields().',
  'E_TIMELINE_WITHOUT_TIME'
)

/**
 * Thrown at emit when a timeline row has no title. The title is the header
 * line and the row link.
 */
export const E_TIMELINE_WITHOUT_TITLE = createError(
  'A timeline must have a title. Pass at least one field as `title` to setFields().',
  'E_TIMELINE_WITHOUT_TITLE'
)

/**
 * Thrown at emit when a timeline position holds more fields than it draws.
 * Marker, time, and body hold one field; meta holds up to four. Args fill
 * the message: the position, then its limit.
 */
export const E_TIMELINE_POSITION_OVERFULL = createError<[position: string, limit: number]>(
  'Timeline position "%s" holds more than %d fields.',
  'E_TIMELINE_POSITION_OVERFULL'
)

/**
 * Thrown when two filters in one declaration share a name. A filter's name is
 * its key in the owning namespace, so two filters claiming one name would
 * overwrite each other. It throws where `defineFilters` runs — once, at
 * module load. Args fill the message: the filter name.
 */
export const E_DUPLICATE_FILTER = createError<[name: string]>(
  'Duplicate filter "%s" in one declaration. A filter name must be unique within its declaration.',
  'E_DUPLICATE_FILTER'
)

/**
 * Thrown when a filter is read by a name the declaration does not have. The
 * types already refuse an unknown name, so reaching this means the name came
 * from somewhere untyped. Args fill the message: the filter name.
 */
export const E_UNKNOWN_FILTER = createError<[name: string]>(
  'Cannot get unknown filter "%s" from the declaration.',
  'E_UNKNOWN_FILTER'
)

/**
 * Thrown when a filter's name holds a character the URL format cannot carry.
 * A filter's name is a key in the query string ([[0111]]), so brackets,
 * separators, percent signs and every other special character would corrupt
 * the format at the source. Args fill the message: the filter name.
 */
export const E_INVALID_FILTER_NAME = createError<[name: string]>(
  'Invalid filter name "%s". Use letters, digits, "_" and "-" only.',
  'E_INVALID_FILTER_NAME'
)

/**
 * Thrown when a zone's name holds a character the URL format cannot carry.
 * A zone's name is its namespace in the query string ([[0111]]), under the
 * same alphabet a filter name has. Args fill the message: the zone name.
 */
export const E_INVALID_ZONE_NAME = createError<[name: string]>(
  'Invalid zone name "%s". Use letters, digits, "_" and "-" only.',
  'E_INVALID_ZONE_NAME'
)

/**
 * Thrown when a state atom's field name holds a character the URL format
 * cannot carry. The field is the atom's key under its keyword ([[0124]]),
 * under the same alphabet a filter name has. Args fill the message: the
 * field name.
 */
export const E_INVALID_STATE_FIELD_NAME = createError<[name: string]>(
  'Invalid state field name "%s". Use letters, digits, "_" and "-" only.',
  'E_INVALID_STATE_FIELD_NAME'
)

/**
 * Thrown when a sortable column's name starts with "-" or contains a comma.
 * The sort value's own syntax ([[0125]]) reserves both: "-" is the
 * descending prefix and the comma separates columns. Args fill the message:
 * the column name.
 */
export const E_INVALID_SORT_COLUMN = createError<[name: string]>(
  'Invalid sort column "%s". A column must not start with "-" or contain a comma.',
  'E_INVALID_SORT_COLUMN'
)

/**
 * Thrown when one page holds a zone ID and a view-scope state field under
 * one name, inside one keyword's group. View fields and zone IDs share a
 * level there ([[0124]], [[0208]]), so one name cannot be both. A view
 * request resolves every zone, so the collision throws deterministically.
 * Args fill the message: the name, then the keyword.
 */
export const E_ZONE_STATE_COLLISION = createError<[name: string, keyword: string]>(
  'The name "%s" is a zone ID and a view-scope state field under the "%s" keyword. Rename one of the two.',
  'E_ZONE_STATE_COLLISION'
)

/**
 * Thrown when `defineSorter` receives no columns. A sorter with no sortable
 * column can parse nothing and decorate no header, so the empty list is an
 * authoring fault, not a state.
 */
export const E_EMPTY_SORT_COLUMNS = createError<[]>(
  'A sorter needs at least one column.',
  'E_EMPTY_SORT_COLUMNS'
)

/**
 * Thrown when `defineSorter` receives one column name two times. One column
 * cannot sort two ways, and a silent removal would hide the authoring
 * fault. Args fill the message: the column name.
 */
export const E_DUPLICATE_SORT_COLUMN = createError<[name: string]>(
  'Duplicate sort column "%s". Declare each column one time.',
  'E_DUPLICATE_SORT_COLUMN'
)

/**
 * Thrown when two atoms of one kind in one scope declare the same field
 * name ([[0124]]). Both would read and write one URL key, and their
 * controls would fight over it. The second definition renames through its
 * options. Args fill the message: the field name, then the keyword.
 */
export const E_DUPLICATE_STATE_FIELD = createError<[name: string, keyword: string]>(
  'Duplicate state field "%s" under the "%s" keyword in one scope. Rename one atom through its options.',
  'E_DUPLICATE_STATE_FIELD'
)

/**
 * Thrown when one table's sorter and paginator write to different scopes.
 * A sort write then resets only its own boundary's page ([[0126]]), and the
 * other scope's page stays stale over a reordered result. One scope owns a
 * table's state pair. Args fill the message: the two scope names, where the
 * view scope reads "the view".
 */
export const E_MIXED_STATE_SCOPES = createError<[sorter: string, paginator: string]>(
  'The table\'s sorter ("%s") and paginator ("%s") write to different scopes. Register both on one scope.',
  'E_MIXED_STATE_SCOPES'
)

/**
 * Thrown when two atom kinds under one keyword declare different result
 * flags ([[0124]], [[0126]]). The client resets state by keyword, so one
 * keyword cannot both define the result and not. An extension kind takes
 * its own keyword instead. Args fill the message: the keyword.
 */
export const E_KEYWORD_CONFLICT = createError<[keyword: string]>(
  'Two atom kinds under the "%s" keyword declare different result flags. Give each kind its own keyword.',
  'E_KEYWORD_CONFLICT'
)

/**
 * Thrown when a middleware stops the pipeline without a response: it did not
 * call `next` and returned nothing ([[0109]]). The request would hang without
 * an answer, and that is an authoring fault rather than an application state.
 * Args fill the message: the request's `resource/name` pair.
 */
export const E_NO_RESPONSE = createError<[address: string]>(
  'Middleware ended the request "%s" without a response.',
  'E_NO_RESPONSE'
)

/**
 * Thrown by `ctx.ensureIsLoggedIn()` when the address is private and no user
 * is signed in ([[0205]]). The kernel converts it to a redirect to the login
 * page for a view, a zone, or an action over HTTP, and to the `401` error
 * response with this code for a lookup or a request without HTTP.
 */
export const E_UNAUTHENTICATED = createError(
  'The address is private and no user is signed in.',
  'E_UNAUTHENTICATED',
  401
)

/**
 * Thrown when a context helper makes a response that the request kind cannot
 * return ([[0206]]). `ctx.view()` answers view and zone requests, and
 * `ctx.lookup()` answers lookup requests. Args fill the message: the helper,
 * then the request kind.
 */
export const E_WRONG_REQUEST_KIND = createError<[helper: string, kind: string]>(
  'Cannot use ctx.%s() for the request kind "%s".',
  'E_WRONG_REQUEST_KIND'
)

/**
 * Thrown when a relation field builds without a display. A relationship
 * must say how it displays — a field of the target resource, or a group
 * of them ([[0130]]). Args fill the message: the field's name.
 */
export const E_MISSING_RELATION_DISPLAY = createError<[name: string]>(
  'The relation "%s" declares no display. Name a field of the target resource.',
  'E_MISSING_RELATION_DISPLAY'
)

/**
 * Thrown at resolve when a condition reads a path that no control in the form
 * writes ([[0152]]): a path with no field, a `has` field, or a quantifier over
 * a key with no repeater. A condition reads the form's store, and only a
 * control puts a value there, so the condition could never hold. That is an
 * authoring mistake, not bad data, so it fails loud. Args fill the message:
 * the path, then what was found there.
 */
export const E_CONDITION_PATH_WITHOUT_FIELD = createError<[path: string, found: string]>(
  'The condition path "%s" %s. A condition reads only what a control in the form writes. ' +
    'Place a field for it, or a hidden field for a value the person never edits.',
  'E_CONDITION_PATH_WITHOUT_FIELD'
)

/**
 * Thrown at resolve when a lookup arg names a field that is not on the same
 * record as the input ([[0154]]): the form at the top, the group inside a
 * group, the row inside a repeater. The client reads the arg from a control
 * on that record, so a name with no control there never fills and the
 * lookup is never asked. That is an authoring mistake, so it fails loud.
 * Args fill the message: the field the arg names, then the input's name.
 */
export const E_LOOKUP_ARG_WITHOUT_FIELD = createError<[arg: string, input: string]>(
  'The lookup arg "%s" of "%s" has no field on the same record. ' +
    'An arg is read from a control beside the input: place the field there.',
  'E_LOOKUP_ARG_WITHOUT_FIELD'
)

/**
 * Thrown when an agent tool's request answers with an error response: a
 * missing address, a rejected authorization, or a resolver's own error. The
 * runtime hands the message to the model as a tool error, so the model can
 * correct the call or tell the person. Args fill the message: the tool's
 * name, then the response code.
 */
export const E_AGENT_TOOL_FAILED = createError<[tool: string, code: string]>(
  'The agent tool "%s" answered with "%s".',
  'E_AGENT_TOOL_FAILED'
)

/**
 * Thrown when an action with agent options has a schema that cannot say
 * what it accepts as JSON Schema. A model is told what to send through
 * JSON Schema, so a schema without that conversion cannot become a tool.
 * Every current schema library provides it. Args fill the message: the
 * action's `resource/action` pair.
 */
export const E_AGENT_SCHEMA_WITHOUT_JSON = createError<[address: string]>(
  'The action "%s" has agent options, but its schema does not convert to JSON Schema. ' +
    'Use a schema library that implements Standard JSON Schema.',
  'E_AGENT_SCHEMA_WITHOUT_JSON'
)

/**
 * Thrown when an action with agent options declares a param that its schema
 * also names as a field. A tool's input is one flat object, so the two
 * would land on one key. Args fill the message: the action's
 * `resource/action` pair, then the key.
 */
export const E_AGENT_PARAM_COLLISION = createError<[address: string, key: string]>(
  'The action "%s" declares the param "%s" and its schema names a field with the same key. ' +
    'Rename one of them.',
  'E_AGENT_PARAM_COLLISION'
)

/**
 * Thrown at produce when a segments block takes a declaration that holds
 * more or fewer than one filter ([[0168]]). The block draws one filter; a
 * declaration meant for the bar goes to `setFilters`. Args fill the
 * message: the number of filters declared.
 */
export const E_SEGMENTS_ONE_FILTER = createError<[count: number]>(
  'A segments block draws one filter. The declaration it was given holds %s.',
  'E_SEGMENTS_ONE_FILTER'
)

/**
 * Thrown at produce when a segments block takes a filter that is not a
 * select ([[0168]]). The row draws options, and only a select has them.
 * Args fill the message: the filter name, then its kind.
 */
export const E_SEGMENTS_NOT_SELECT = createError<[name: string, kind: string]>(
  'A segments block draws a select filter. The filter "%s" is a "%s" filter.',
  'E_SEGMENTS_NOT_SELECT'
)

/**
 * Thrown at produce when a segments block takes a select of cardinality
 * `many` ([[0168]]). "All" is the empty value, and a multi-valued select has
 * no "All". Args fill the message: the filter name.
 */
export const E_SEGMENTS_MANY = createError<[name: string]>(
  'A segments block draws a select filter of cardinality one. The filter "%s" takes many values.',
  'E_SEGMENTS_MANY'
)

/**
 * Thrown at produce when a segments block takes a select with an option
 * valued `all` ([[0168]]). The key is reserved for the empty segment in
 * `counts` and `labels`. Args fill the message: the filter name.
 */
export const E_SEGMENTS_RESERVED_ALL = createError<[name: string]>(
  'The filter "%s" has an option valued "all", which a segments block reserves for its ' +
    'empty segment. Rename the option.',
  'E_SEGMENTS_RESERVED_ALL'
)

/**
 * Thrown at resolve when a tabs block holds no tab ([[0174]]). A header with
 * nothing to switch between is a wrong block.
 */
export const E_TABS_EMPTY = createError(
  'A tabs block needs at least one tab. Pass tabs to tabs().',
  'E_TABS_EMPTY'
)

/**
 * Thrown at resolve when two tabs of one block share a name ([[0174]]). The
 * name is how the block opens a tab, so it must be unique. Args fill the
 * message: the name.
 */
export const E_TABS_DUPLICATE_TAB = createError<[name: string]>(
  'Two tabs are named "%s". A tab name must be unique within its block.',
  'E_TABS_DUPLICATE_TAB'
)

/**
 * Thrown at resolve when `initial` names a tab the block does not hold
 * ([[0174]]). Args fill the message: the name.
 */
export const E_TABS_UNKNOWN_INITIAL = createError<[name: string]>(
  'The initial tab "%s" is not one of the tabs. Name one of them.',
  'E_TABS_UNKNOWN_INITIAL'
)

/**
 * Thrown at emit when a widget has neither a stat nor a chart ([[0172]]). A
 * context alone frames nothing.
 */
export const E_WIDGET_EMPTY = createError(
  'A widget needs a stat, a chart, or both. Call setStat() or setChart().',
  'E_WIDGET_EMPTY'
)

/**
 * Thrown at emit when a widget's stat takes a field that is not a number
 * field ([[0172]]). The field formats the value, the prior, and the change,
 * and only a number field formats a number. Args fill the message: the
 * field name, then its kind.
 */
export const E_STAT_FIELD_NOT_NUMBER = createError<[name: string, kind: string]>(
  'The stat field "%s" is a %s field. A stat takes a number field.',
  'E_STAT_FIELD_NOT_NUMBER'
)

/**
 * Thrown at emit when a widget's stat takes a currency field with no code on
 * it ([[0172]]). A stat has no row to read a per-record currency from, so the
 * code must be on the field. Args fill the message: the field name.
 */
export const E_STAT_CURRENCY_WITHOUT_CODE = createError<[name: string]>(
  'The stat field "%s" is a currency with no code. Set `currency` on the field.',
  'E_STAT_CURRENCY_WITHOUT_CODE'
)
