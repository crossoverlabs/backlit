# 0077. A block names its fields for the roles they fill

- Status: Accepted; the parked row-view question was settled by [[0093]], then generalized by [[0094]]
- Date: 2026-07-29

## Context

Every block holding fields has so far held a list of them — a table's `columns` ([[0008]]), a
datalist's `fields` ([[0072]]). That works because those fields are interchangeable: any column may
come first, and which one does is the author's arrangement rather than a fact about the record.

The calendar is the first block where they are not. One of its fields is when the event starts, and
nothing else can stand in for it. A list cannot say that, so something has to.

Two shapes were tried before this one, and both are worth recording because both look right at
first.

The first was the table's shape with a bag of keys beside it — `fields: Field[]`, plus
`meta.event = { title: 'summary', start: 'startsAt' }` pointing into it. It reads like
`RelationTarget`, which does name keys ([[0005]]). But that names keys on a *related* record, one
the node declares no fields for; there is nothing else it could do. Nothing in the protocol assigns
a role to a field it is already carrying by naming it in a string.

The second was a slot for the rest of the record, so that a click could open something authored. A
slot is filled once, when the view is composed, and what a click opens varies per row — so the slot
would have to be a template with a placeholder per event, which is a rendering instruction and
[[0025]] refuses those.

## Decision

**Each role is a property, holding the field that fills it.**

```ts
export type CalendarNode = {
  kind: 'calendar'
  meta: {
    title: Field
    start: DateField
    end?: DateField
    allDay?: BooleanField
    status?: EnumField
    range: { start: string; end: string }
    timeZone?: string
  }
  data: Record<string, unknown>[]
}
```

Three things follow that the pointer shape could not give:

- **Naming a field that does not exist becomes unrepresentable.** Pointers need a throw for a typo,
  the way a table footer needs `E_UNKNOWN_FOOTER_COLUMN` ([[0073]]). Here there is no name to get
  wrong.
- **The roles are typed.** `start: DateField` says a start is a date, so coercion hands the renderer
  an ISO string and nothing else can be put there. A pointer into `Field[]` could name the boolean.
- **The renderer holds the field, not a lookup.** No resolution step, and each role still draws
  through its own primitive ([[0020]]) — the title through text, the status as a toned badge —
  because they are ordinary fields. A status that is a badge on a record is the same badge on an
  event, since it is the same field.

**The window is stated, never derived.** A month with no bookings still has to draw its weeks, and
the events cannot say which ones those are. A calendar built without a range falls back to the span
its events cover, which draws something rather than nothing, but that is a fallback and not the
intent.

**The zone the days are counted on belongs on the node.** Which day an event falls on depends on
where you are standing: half past eleven at night in Berlin is the next morning in Tokyo, and the
two put the event in different cells. The producer knows whose calendar it is; the browser only
knows whose laptop it is. Left off, the reader's own zone is used and an evening event lands on
different days for different readers — which is right for a personal calendar and wrong for a
business one, so it is said rather than assumed.

**The block stays terminal.** It carries what draws an event and no more. What else there is to know
about an event is a record, and reaching a record is a question about addressing records rather than
about calendars.

## Consequences

- **The block tier gains a second shape, and both are legitimate.** A list of fields where they are
  peers, named roles where they are not. Which one a block takes follows from whether its fields can
  be swapped, so it is answered per block rather than by preference.
- **A role can be narrowed, and narrowing is a choice with a cost.** `start: DateField` closes the
  role to the kind Backlit ships, so an extension inventing its own date-like kind could not fill it.
  Widening later is easy and tightening later is not, which is the trade being taken knowingly.
- **The calendar carries five fields rather than a projection of the record**, so the payload is
  small and the same for every resource. What it cost is that nothing on the wire says what an event
  *is* beyond what a bar shows.
- **Emit is the table's, unchanged.** The roles run through `remapData` ([[0019]]), so a value that
  will not convert thins one chip and is reported, rather than failing the calendar ([[0017]]).

## What this does not settle

**Row views, which is what a click needs.** Opening an event should fetch something the author
composed — a panel, a datalist, related records, eventually actions — and render it in a dialog. That
is not a slot and not a projection: it is a view addressed by an id, which Backlit does not have.
Views today are collections, addressed as `resource/view`; a row view would be `resource/view/:id`,
with the id reaching the resolver through a context that carries it as a required value. The hole is
already visible in the playground, where `orders/detail` calls `.first()` because there is no id to
ask for. Until that exists the calendar has no click, and no `target` naming what a click opens.

**The view's query string, which is what paging needs.** Moving to another month changes what has to
be fetched. The URL is already the single source of truth for that state ([[0023]]) and [[0044]]
already records forwarding it unparsed, but nothing carries it today — so the calendar draws the
window the producer chose and has no navigation, since a control that cannot fetch is worse than no
control. Filters ([[0022]]) are the other client of the same mechanism and the better one to design
it against.

**Week and day views.** A month grid needs day arithmetic and lane packing. A time grid needs
overlap-column layout and a zone-aware hour scale, which is where a date library would finally earn
its place. Nothing has asked yet.
