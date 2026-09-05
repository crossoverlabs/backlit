# Timeline block requirements

This document collects what a timeline must do across the panels Backlit will build:
CRM, ecommerce, HR, finance, and operations. It derives the block's positions, its
knobs, and what stays outside the block. It does not decide the API; it prepares the
decision.

## What each domain shows

| Domain     | Product surveyed                | What the timeline holds                                                                                                                     |
| ---------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Ecommerce  | Shopify order timeline          | Order events (placed, paid, fulfilled, refunded), staff comments with mentions and file attachments, customer actions, staff actions, filter by category, newest first |
| HR         | BambooHR employee history       | Job changes and compensation changes as before and after values, effective dates that can be in the future, an audit trail of who changed what and when, payroll status steps |
| Finance    | Stripe payment lifecycle        | An append-only log with second precision: initiated, authenticated, authorized, captured, failed, refunded; amounts, ids, links to the related objects; mostly the system as actor; oldest first |
| Operations | PagerDuty incident timeline     | Trigger, acknowledge, escalate, reassign, note, resolve; people and integrations as actors; second precision; what changed and by whom; time between steps |
| Dev tools  | GitHub issue timeline           | Comments with a long body beside one-line events: labeled, assigned, referenced, closed; consecutive similar events merged into one line; the event kind as the rail icon |
| CRM        | Attio, Salesforce SLDS activity | Calls, emails, notes, meetings, stage changes; the actor's avatar on the rail; relative time; day groups; expandable detail on an entry     |

Sources: [Shopify timeline](https://help.shopify.com/en/manual/shopify-admin/timeline),
[GitHub issue event types](https://docs.github.com/en/rest/using-the-rest-api/issue-event-types),
[PagerDuty incidents](https://support.pagerduty.com/main/docs/incidents),
[BambooHR audit trail](http://partners.bamboohr.com/wp-content/uploads/2016/12/Audit-Trails_FNL.pdf),
[Stripe payment records](https://docs.stripe.com/payments/payment-records),
[SLDS activity timeline](https://archive-2_6_1.lightningdesignsystem.com/components/activity-timeline/).

## Requirements

Each requirement names the domains that need it. "Must" is needed by the first
timeline. "Should" is needed before the second domain ships. "Later" waits for a
prerequisite or a real request.

### Rows

| #   | Requirement                                                                                                           | Domains                 | Level  |
| --- | --------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------ |
| R1  | Two row weights on one rail: a one-line event, and an entry with a body under its header                             | all                     | Must   |
| R2  | A row is a record read through fields on the block, or an item that describes itself ([[0162]])                     | all                     | Must   |
| R3  | A row can lead to a view when clicked                                                                                | all                     | Must   |
| R4  | A row can offer controls: note, edit, delete, open the related record                                                | ecommerce, ops, dev     | Must   |
| R5  | A row can show a before and after value set, as change details                                                       | HR, ops, ecommerce      | Should |
| R6  | A row can show attachments: files and images                                                                          | ecommerce, HR           | Later  |
| R7  | A row can mention a person or a record inside its sentence, as a link                                                 | all                     | Later  |

### Time

| #   | Requirement                                                                                        | Domains          | Level  |
| --- | -------------------------------------------------------------------------------------------------- | ---------------- | ------ |
| T1  | Every row has one event time                                                                       | all              | Must   |
| T2  | The time draws by the date field's own precision and zone ([[0158]]): seconds, minutes, or a day  | finance, ops, HR | Must   |
| T3  | The time can draw relative or absolute, by the field's display variant                             | CRM, ecommerce   | Must   |
| T4  | A time can be in the future: an effective date, a scheduled step                                   | HR, ecommerce    | Must   |
| T5  | Rows draw in the order given. Newest first and oldest first are both used, and the resolver decides | all              | Must   |
| T6  | Rows can be grouped under a day, month, or year heading on the rail                                | CRM, ecommerce, HR | Should |

### Marker

| #   | Requirement                                                                             | Domains        | Level  |
| --- | --------------------------------------------------------------------------------------- | -------------- | ------ |
| M1  | A row with no marker value draws a plain dot                                            | all            | Must   |
| M2  | A marker takes its color from a tone: an enum value's tone                              | ops, finance   | Must   |
| M3  | A marker can be the kind's icon                                                         | dev, ecommerce | Should |
| M4  | A marker can be the actor's avatar or a thumbnail                                       | CRM, ecommerce | Later  |

### Block

| #   | Requirement                                                                          | Domains | Level  |
| --- | ------------------------------------------------------------------------------------ | ------- | ------ |
| B1  | Pagination through the paginator the view registered                                 | all     | Must   |
| B2  | A compact density that drops descriptions and bodies                                 | all     | Should |
| B3  | An empty state                                                                        | all     | Must   |
| B4  | Assistive text names the row's kind; a body is associated with its header            | all     | Must   |

## What stays outside the block

These come up in every product and are not the timeline's job. Each has a home
already.

- **The sentence.** "Rahul moved DL-00101 to Closed won" is the presenter's, on the
  server. The block draws a text value. (timeline-data-representation.md)
- **Merging consecutive events.** GitHub's "added labels a, b" is one row the presenter
  produced from two events.
- **Durations between steps.** PagerDuty's time to acknowledge is a value the presenter
  computes into `meta`.
- **Filtering by category.** Staff, customer, system: the view's filters, as for any
  list.
- **The comment composer.** A form block the author places above or below the
  timeline, submitting to an action.
- **Live updates.** Zone refresh, as for every block.
- **A stepper.** A fixed sequence of steps with done, current, and pending states is a
  different visual and a different block. A timeline shows what happened.

## The positions

The positions from timeline-data-representation.md hold against every domain above:

| Position      | Takes                                          | Draws                                                     |
| ------------- | ---------------------------------------------- | --------------------------------------------------------- |
| `marker`      | one field, optional                            | on the rail: a dot by tone, an icon, later an avatar       |
| `time`        | one date field, required                       | the event time, by the field's precision, zone, and variant |
| `title`       | one field or several on a line, required       | the header line; the row link when the row has one        |
| `description` | one field or several on a line, optional       | under the title, muted                                    |
| `meta`        | up to four fields, optional                    | small values: badges, references, durations               |
| `body`        | one field, optional                            | under the header, in a card: a comment, a note, details   |

Nothing surveyed needs a seventh position. Attachments (R6) and change details (R5)
are content inside `body`, not positions.

## What `body` accepts

This is the one open question with weight. Three answers exist:

1. **A text field only.** Comments and notes. HR change details and attachments wait.
2. **A text field or a datalist block.** Change details become a datalist of before and
   after values, which already exists. Attachments wait for a file kind.
3. **Any block, as a slot.** Every layout becomes possible inside a row, which
   timeline-data-representation.md refuses.

Answer 2 covers HR and ops without a new concept. It bounds the body to two shapes.

## Prerequisites this block waits on

| Need                              | Blocks         | Requirement |
| --------------------------------- | -------------- | ----------- |
| Annotated text field kind         | links in a sentence | R7     |
| Avatar, icon, or image field kind | avatar or thumbnail marker; attachments | M4, R6 |
| File attachment field kind        | attachments    | R6          |

None of these blocks the first timeline. The first timeline ships with plain sentences,
tone dots, and text bodies.

## Proposed scope of the first timeline

- R1, R2, R3, R4, T1 to T5, M1, M2, B1, B3, B4.
- Both kinds: `record-timeline` and `item-timeline`, by the test in [[0162]].
- `body` as answer 2 above, or answer 1 if the datalist body is deferred.

Deferred with a named trigger: T6 grouping when a second domain asks, B2 density with
the dashboard's recent activity, M3 icons with the icon field kind.
