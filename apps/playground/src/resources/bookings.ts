import { defineResource, fields, panel, table, widgets } from "@backlit/sdk";
import { calendar } from "@backlit/calendar";

import { from } from "../data/query.ts";

/**
 * The bookings calendar. Nothing in Backlit knows what a calendar is — the node,
 * its builder and the block that draws it all come from `@backlit/calendar`, and
 * the only thing that made them reachable is listing the extension on the app.
 *
 * Rows are read from `data/bookings.json` through the query language.
 */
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

bookings.view("calendar", (_, view) => {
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
      widgets.stat("Booked", String(rows.length)).setIcon("bookings"),
      widgets
        .stat(
          "Confirmed",
          String(rows.filter((row) => row.status === "confirmed").length),
        )
        .setIcon("activity")
        .setTone("success"),
      widgets
        .stat(
          "Cancelled",
          String(rows.filter((row) => row.status === "cancelled").length),
        )
        .setIcon("activity")
        .setTone("danger"),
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

bookings.view("list", (_, view) => {
  view.setTitle("Bookings").setDescription("The same appointments, as a list.");

  const rows = from("bookings").sort("startsAt").all();
  return panel([
    table()
      .setFields(
        bookings.pick("summary", "customer", "owner", "startsAt", "status"),
      )
      .withData(rows),
  ])
    .setTitle("All bookings", { icon: "bookings" })
    .setDescription(`${rows.length} in total`);
});

export default bookings;
