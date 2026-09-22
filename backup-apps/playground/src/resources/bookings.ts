import {
  defineResource,
  fields,
  panel,
  table,
  widget,
  widgets,
} from "@backlit/sdk";
import { calendar } from "@backlit/calendar";

import { from } from "../data/query.ts";

/**
 * The bookings calendar. Nothing in Backlit knows what a calendar is — the node,
 * its builder and the block that draws it all come from `@backlit/calendar`, and
 * the only thing that made them reachable is listing the extension on the app.
 *
 * Rows are read from `data/bookings.json` through the query language.
 */
/* The headline figures are whole counts, formatted in the client's locale. */
const count = fields.number("count", { format: "integer" });

const bookings = defineResource("bookings", [
  fields.number("id", { label: "ID" }),
  fields.text("summary", { label: "Booking" }),
  fields.text("customer", { label: "Customer" }),
  fields.text("owner", { label: "Owner" }),
  fields.text("location", { label: "Location" }),
  fields.date("startsAt", { label: "Starts", displayVariant: "datetime" }),
  fields.date("endsAt", { label: "Ends", displayVariant: "datetime" }),
  fields.boolean("allDay", { label: "All day" }),
  fields.enum(
    "status",
    [
      { value: "confirmed", label: "Confirmed", tone: "success" },
      { value: "pending", label: "Pending", tone: "warning" },
      { value: "cancelled", label: "Cancelled", tone: "danger" },
      { value: "completed", label: "Completed", tone: "neutral" },
    ],
    { label: "Status", displayVariant: "badge" },
  ),
]);

// The window the calendar covers is the producer's answer, not the client's:
// July 2026, which is where the fixture data sits.
const OPENS = new Date(Date.UTC(2026, 6, 1));
const CLOSES = new Date(Date.UTC(2026, 6, 31, 23, 59, 59));

bookings.view("calendar").use((_, view) => {
  view.setTitle("Bookings").setDescription("Every appointment for July 2026.");

  const rows = from("bookings")
    .where("startsAt", ">=", OPENS.toISOString())
    .where("startsAt", "<=", CLOSES.toISOString())
    .all();

  const [summary, startsAt, endsAt, allDay, status] = bookings.pick(
    "summary",
    "startsAt",
    "endsAt",
    "allDay",
    "status",
  );

  return [
    widgets.group([
      widget()
        .setTitle("Booked", { icon: "bookings" })
        .setStat({ value: rows.length, field: count }),
      widget()
        .setTitle("Confirmed", { icon: "activity" })
        .setStat({
          value: rows.filter((row) => row.status === "confirmed").length,
          field: count,
          tone: "success",
        }),
      widget()
        .setTitle("Cancelled", { icon: "activity" })
        .setStat({
          value: rows.filter((row) => row.status === "cancelled").length,
          field: count,
          tone: "danger",
        }),
    ]),

    panel([
      calendar(summary, startsAt)
        .setEnd(endsAt)
        .setAllDay(allDay)
        .setStatus(status)
        .setRange(OPENS, CLOSES)
        .setTimeZone("Europe/Berlin")
        .withData(rows),
    ]).setTitle("My bookings"),
  ];
});

bookings.view("list").use((_, view) => {
  view.setTitle("Bookings").setDescription("The same appointments, as a list.");

  const rows = from("bookings").sort("startsAt").all();
  return panel([
    table(rows)
      .setFields(
        bookings.pick("summary", "customer", "owner", "startsAt", "status"),
      ),
  ])
    .setTitle("All bookings", { icon: "bookings" })
    .setDescription(`${rows.length} in total`);
});

export default bookings;
