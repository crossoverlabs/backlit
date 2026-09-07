import { z } from "zod";
import {
  callout,
  form,
  defineResource,
  fields,
  panel,
  table,
} from "@backlit/sdk";

import { from } from "../data/query.ts";

/**
 * The customer list. It carries an email (a text format), lifetime order count
 * and spend (integer and currency numbers), a toned status badge, and a join
 * date. Orders reference these records by name and id. Rows are read from
 * `data/customers.json` through the query language, highest spend first.
 */
const customers = defineResource("customers", [
  fields.number("id", { label: "ID" }),
  fields.text("name", { label: "Name" }),
  fields.text("email", { label: "Email", displayVariant: "email" }),
  fields.number("orders", { label: "Orders", displayVariant: "integer" }),
  fields.number("spent", {
    label: "Spent",
    displayVariant: { kind: "currency", currency: "USD" },
  }),
  fields.enum(
    "status",
    [
      { value: "active", label: "Active", tone: "success" },
      { value: "inactive", label: "Inactive", tone: "neutral" },
    ],
    { label: "Status", displayVariant: "badge" },
  ),
  fields.date("joinedAt", { label: "Joined", displayVariant: "date" }),
]);

/**
 * How customer records are offered to another form's picker ([[0099]]). The
 * declared fields are the whole of what it serves — a consumer's display and
 * pick narrow from them by name. The query matches name or email. An empty
 * query also returns data before the user enters text.
 *
 * It is exported because consumers reference the definition itself, the same
 * way links target `customerDetail` rather than a string.
 */
export const customersLookup = customers.lookup("picker", (ctx, lookup) => {
  const searchQuery = ctx.searchQuery.trim().toLowerCase();
  const rows = (
    from("customers").all() as { name: string; email: string }[]
  ).filter(
    (customer) =>
      searchQuery === "" ||
      customer.name.toLowerCase().includes(searchQuery) ||
      customer.email.toLowerCase().includes(searchQuery),
  );

  return lookup
    .setFields(customers.pick("id", "name", "email"))
    .withData(rows.slice(0, 8));
}).setAgentOptions({
  description: "Find customers by name or email. Returns id, name, and email.",
  search: true,
});

/**
 * What a new customer must arrive as. The schema lives with the action, not
 * the fields ([[0083]]): the same action stays callable by an MCP tool or an
 * agent, and every caller gets the same validation. The `notes` key exists
 * only here — nothing on the resource vouches for it, the schema alone does.
 */
const createCustomer = customers.action(
  "create",
  z.object({
    name: z.string().min(2),
    email: z.email(),
    // The option set is the field's; the validator restates nothing.
    status: z.enum(customers.get("status").getOptionValues()),
    notes: z.string().optional(),
  }),
  // The email check is the half of validation a schema cannot do: it is a
  // question about what is already stored, and the result changes between one
  // submission and the next. `ctx.fail` is how the handler says so in the same
  // terms the schema refuses in, keyed by the field the person has to fix.
  //
  // Nowhere to write yet — the data set is a JSON file — so a payload that
  // survives the check lands on the list rather than being persisted. The
  // notice travels with the redirect and is read on the page it arrives at.
  async (ctx) => {
    const taken = from("customers").all() as { email: string }[];

    if (taken.some((customer) => customer.email === ctx.data.email)) {
      ctx.fail(
        { email: "A customer with this email already exists." },
        { code: "E_EMAIL_TAKEN" },
      );
    }

    return ctx
      .redirectTo(customerList)
      .notify({ text: `${ctx.data.name} was added.`, tone: "success" });
  },
);

/**
 * What an edit submits. The action declares the param it is addressed with
 * ([[0094]]): the handler is told which customer it is changing, and the
 * schema never mentions one — a payload that could name its own record is a
 * payload that can be pointed at someone else's.
 */
const updateCustomer = customers.action(
  "update",
  ["id"],
  z.object({
    name: z.string().min(2),
    email: z.email(),
    status: z.enum(customers.get("status").getOptionValues()),
  }),
  // Nowhere to write yet, the same as create. The notification proves the
  // address reached the handler, which is the whole point of it carrying one.
  async (ctx) =>
    ctx.refresh().notify({
      text: `Saved ${ctx.data.name} (#${ctx.paramValues.id}).`,
      tone: "success",
    }),
).setAgentOptions({
  description: "Change a customer's name, email, or status. Needs the customer id.",
});

customers.view("create", (_, view) => {
  view
    .setTitle("New customer")
    .setDescription("Add someone to the customer list.");

  const formBuilder = form(createCustomer);

  return formBuilder
    .setContent([
      panel([
        formBuilder
          .fields(
            ...customers.pick("name", "email", "status"),
            fields.text("notes", {
              label: "Notes",
              description: "Only the team sees this.",
              inputVariant: "textarea",
            }),
          )
          .peers(["name", "email"]),
      ]).setTitle("Profile", { icon: "customers" }),
    ])
    .withInitialData({ status: "active" })
    .setSubmitAction({ label: "Create customer" })
    .setClearAction({ label: "Start over" });
});

/**
 * One customer, addressed by its declared param ([[0094]]). The resolver reads
 * the value back as `ctx.paramValues.id`, typed from the declaration —
 * `from("customers").where("id", ...)` rather than the `.first()` a detail
 * screen used to settle for.
 *
 * It is exported because links target it. A link target names the view itself
 * rather than a string, so this const is what makes `orders.customer` a link.
 */
export const customerDetail = customers.view(
  "detail",
  ["id"],
  (ctx, view) => {
    const customer = from("customers")
      .where("id", Number(ctx.paramValues.id))
      .first();

    if (!customer) {
      view.setTitle("Customer not found");
      return callout(`No customer with id ${ctx.paramValues.id}.`).setTone(
        "warning",
      );
    }

    view
      .setTitle(customer.name as string)
      .setDescription(customer.email as string);

    const formBuilder = form(updateCustomer);

    return formBuilder
      .setContent([
        panel([
          formBuilder
            .fields(...customers.pick("name", "email", "status"))
            .peers(["name", "email"]),
        ]).setTitle("Profile", { icon: "customers" }),
      ])
      .withInitialData({
        name: customer.name,
        email: customer.email,
        status: customer.status,
      })
      .setSubmitAction({ label: "Save changes" });
  },
).setAgentOptions({
  description: "Open one customer's profile page. Needs the customer id.",
});

const customerList = customers.view("list", (_, view) => {
  view.setTitle("Customers").setDescription("People who've bought from you.");

  const rows = from("customers").sort("spent", "desc").all();
  return panel([
    table(rows)
      .setFields(
        customers.pick(
          "name",
          "email",
          "orders",
          "status",
          "joinedAt",
          "spent",
        ),
      ),
  ])
    .setTitle("All customers", { icon: "customers" })
    .setDescription(`${rows.length} in total`);
});

export default customers;
