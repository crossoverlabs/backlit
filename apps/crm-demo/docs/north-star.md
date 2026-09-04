# North star

The CRM demo is a real estate agency in Gurgaon, India. It has one agency and many
agents. It handles sales and lettings.

## The one goal

An agent runs one full working day in the CRM. Every screen in that day is Backlit
resources. The demo has no custom frontend code.

The one exception is the sign-in page. It is a plain React page outside the shell on
purpose. It tests how a host adds a custom page beside Backlit, and it sets the agent
the middleware puts on every request.

## The day

The day is five journeys. Each journey is an acceptance test that runs against the
seeded database. A Backlit change that breaks one journey fails the test.

1. A website lead arrives. The agent qualifies it, sets the requirements, and sees the
   matching properties.
2. The agent schedules a viewing from a matching property and completes it with
   feedback. The deal moves to the viewing stage.
3. The buyer makes an offer. The seller counters. The buyer accepts. The property goes
   under offer.
4. The deal closes. The property is sold, the commission is computed, and the other
   deals on the property close as lost.
5. The agent starts the next morning on the dashboard. The agent sees the overdue tasks
   and the viewings for today, and clears them.

## Journey status

Each journey was run by hand in the browser on the seeded database on 2026-09-04.

| Journey | Result                                                                               |
| ------- | ------------------------------------------------------------------------------------ |
| 1       | Runs. Log call, qualify, matching listings, deal opened from a row.                  |
| 2       | Runs. Viewing scheduled from the deal in a drawer, completed, deal moved to viewing. |
| 3       | Runs. Buyer offer, seller counter, counter accepted, property under offer.           |
| 4       | Runs. Closed won with commission, property sold, other deals lost.                   |
| 5       | Runs. Dashboard shows the day; a viewing and a task cleared from it.                 |

The journey tests in `tests/journeys/` are not written yet.

## What the north star decides

- A missing Backlit affordance is `must` only when a journey cannot complete without
  it. See [the gap log](./gap-log.md).
- Reports, contact merge, media upload, and maps are not on the path. They are second
  pass work.
- Each journey is a test in the demo app.

## Demo data

All data is India oriented.

- Currency: INR. Prices show with Indian digit grouping, for example `₹1,25,00,000`.
- City: Gurgaon. Areas are real localities, for example DLF Phase 1 to 5, Golf Course
  Road, Sohna Road, Sushant Lok, South City, Palam Vihar, Sector 56, and the New
  Gurgaon sectors.
- Property types include builder floors, society apartments, and plots. Plot areas use
  square yards. Built areas use square feet.
- Contacts have Indian names, `+91` phone numbers, and six-digit PIN codes.
- Agents, lost reasons, tags, and lead sources use words an Indian agency uses.
