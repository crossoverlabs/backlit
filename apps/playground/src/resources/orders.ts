import { z } from "zod";
import {
  callout,
  form,
  datalist,
  defineFilters,
  defineResource,
  fields,
  filters,
  linkTo,
  lookupVia,
  optionsVia,
  panel,
  section,
  submitTo,
  tab,
  table,
  tabs,
  widget,
  widgets,
  charts,
  zone,
} from "@backlit/sdk";

import { from } from "../data/query.ts";
import customers, { customerDetail, customersLookup } from "./customers.ts";
import products, { productDetail } from "./products.ts";
import countries, { countriesLookup } from "./countries.ts";
import states, { statesLookup } from "./states.ts";
import cities, { citiesLookup } from "./cities.ts";

const clock = new Intl.DateTimeFormat("en-US", { timeStyle: "medium" });

/* The headline figures: whole counts and amounts, formatted in the client's locale. */
const count = fields.number("count", { format: "integer" });
const amount = fields.number("amount", { format: "currency", currency: "USD" });

/**
 * The order list. `customer` is a `ref` into the customers resource — each row
 * carries the related record's display name and id — alongside item counts, a
 * currency total, a toned status badge, and the date the order was placed. Rows
 * are read from `data/orders.json` through the query language, newest first.
 */
const orders = defineResource("orders", [
  fields.number("id", { label: "ID" }),
  fields.text("reference", { label: "Order" }),
  fields.ref("customer", () => customers, {
    display: fields.text("name").configure({
      link: linkTo(
        () => customerDetail,
        (record: { id: number }) => [record.id],
      ),
    }),
    inputVariant: lookupVia(customersLookup, { value: "id", label: "name" }),
    label: "Customer",
  }),
  fields.number("items", { label: "Items", format: "integer" }),
  fields.number("total", {
    label: "Total",
    format: "currency",
    currency: "USD",
  }),
  fields.enum(
    "status",
    [
      { value: "pending", label: "Pending", tone: "warning" },
      { value: "paid", label: "Paid", tone: "info" },
      { value: "shipped", label: "Shipped", tone: "info" },
      { value: "delivered", label: "Delivered", tone: "success" },
      { value: "cancelled", label: "Cancelled", tone: "danger" },
    ],
    { label: "Status", displayVariant: "badge" },
  ),
  fields.date("placedAt", { label: "Placed", displayVariant: "date" }),
  fields.text("email", { label: "Email", format: "email" }),
  fields.text("phone", { label: "Phone", format: "phone" }),
  fields.text("channel", { label: "Sales channel" }),
  fields.text("note", {
    label: "Note",
    description: "Shown to the courier on the label",
  }),
  fields.text("shippingMethod", { label: "Shipping method" }),
  fields.text("carrier", { label: "Carrier" }),
  fields.text("trackingNumber", { label: "Tracking number" }),
  fields.text("shipLine1", { label: "Address line 1" }),
  fields.text("shipLine2", { label: "Address line 2" }),
  fields.text("shipCity", { label: "City" }),
  fields.text("shipPostcode", { label: "Postcode" }),
  fields.text("shipCountry", { label: "Country" }),
  fields.number("subtotal", {
    label: "Subtotal",
    format: "currency",
    currency: "USD",
  }),
  fields.number("shipping", {
    label: "Shipping",
    format: "currency",
    currency: "USD",
  }),
  fields.number("tax", {
    label: "Tax",
    format: "currency",
    currency: "USD",
  }),
]);

/**
 * Orders placed on or after a date, newest first. The date is a param, so a
 * caller addresses the window it wants; the query narrows by reference or
 * customer name inside it. An agent asked for "this week" turns the week
 * into a date and asks here.
 */
orders
  .lookup("recent", { params: ["since"] }, (ctx, lookup) => {
    const since = new Date(ctx.paramValues.since);
    const searchQuery = ctx.searchQuery.trim().toLowerCase();
    const rows = (
      from("orders").all() as {
        reference: string;
        customer: { name: string };
        placedAt: string;
      }[]
    )
      .filter(
        (order) =>
          !Number.isNaN(since.getTime()) && new Date(order.placedAt) >= since,
      )
      .filter(
        (order) =>
          searchQuery === "" ||
          order.reference.toLowerCase().includes(searchQuery) ||
          order.customer.name.toLowerCase().includes(searchQuery),
      )
      .sort((a, b) => b.placedAt.localeCompare(a.placedAt));

    return lookup
      .setFields(
        orders.pick(
          "id",
          "reference",
          "customer",
          "total",
          "status",
          "placedAt",
        ),
      )
      .withData(rows.slice(0, 20));
  })
  .setAgentOptions({
    description:
      'Orders placed on or after a date, newest first. "since" is an ISO date such as 2026-07-01. ' +
      "Returns reference, customer, total, status, and the date placed.",
  });

/**
 * The fields of an order's basket. They are declared here rather than on a
 * resource because a line item is never addressed on its own — it is only ever
 * read as part of the order it belongs to.
 *
 * `item` is a group: the product and its SKU are one property, not two.
 * Grouping is decided here, where the screen is composed, which is why the
 * rows stay flat and the group reads the two keys off them.
 */
const lineItemFields = [
  fields.group(
    "item",
    [
      fields.ref("product", () => products, {
        display: fields.text("name").configure({
          link: linkTo(
            () => productDetail,
            (record: { id: number }) => [record.id],
          ),
        }),
      }),
      fields.text("sku"),
    ],
    { label: "Item" },
  ),
  fields.number("quantity", { label: "Qty", format: "integer" }),
  fields.number("unitPrice", {
    label: "Unit price",
    format: "currency",
    currency: "USD",
  }),
  fields.number("lineTotal", {
    label: "Total",
    format: "currency",
    currency: "USD",
  }),
];

/**
 * What placing an order must arrive as. `customer` is a number because that
 * is what the picker writes: the lookup's `id` field is a number field, the
 * hint picks it, and the form's binding holds that claim against this schema
 * — spell it `z.string()` and the create view below stops compiling.
 *
 * Every key behind a reveal or enable condition is optional ([[0145]]): a
 * concealed control is not in the DOM and a disabled one is not a successful
 * control, so neither reaches the payload.
 */
const placeOrder = orders.action(
  "create",
  z.object({
    customer: z.number(),
    channel: z.enum(["online", "phone", "in-store"]),
    phone: z.string().optional(),
    delivery: z.enum(["ship", "pickup"]),
    shipping: z
      .object({
        line1: z.string(),
        postcode: z.string(),
        country: z.enum(["US", "CA", "GB"]),
        state: z.string().optional(),
        city: z.string().optional(),
      })
      .optional(),
    customsNote: z.string().optional(),
    shippingMethod: z.enum(["standard", "express"]).optional(),
    sameAsShipping: z.boolean().optional(),
    billingLine1: z.string().optional(),
    billingCity: z.string().optional(),
    billingPostcode: z.string().optional(),
    subtotal: z.number(),
    discount: z.number().optional(),
    insurance: z.boolean().optional(),
    paymentTerms: z.enum(["full", "deposit"]),
    deposit: z.number().optional(),
    payNow: z.boolean().optional(),
    isGift: z.boolean().optional(),
    giftMessage: z.string().optional(),
    note: z.string().optional(),
    lines: z
      .array(
        z.object({
          sku: z.string().min(1),
          quantity: z.number().min(1),
          isGift: z.boolean().optional(),
          giftNote: z.string().optional(),
        }),
      )
      .min(1),
    giftWrap: z.boolean().optional(),
  }),
  // Nowhere to write yet — the data set is a JSON file — so a payload that
  // validates lands back on the list. The notification lists the keys that
  // arrived, which is how the effect of each condition on the payload shows.
  async (ctx) =>
    ctx.redirectTo(orderList).notify({
      text: `Order placed for customer #${ctx.data.customer} with ${Object.keys(ctx.data).join(", ")}.`,
      tone: "success",
    }),
);

/**
 * The order form, built to exercise every form of condition ([[0149]],
 * [[0150]], [[0152]]): a field, a group, a panel and a section that reveal;
 * a field and a whole block of fields that disable; a nested path, an `all`
 * group, and a comparison of two controls through a path operand.
 */
orders.view("create", (_, view) => {
  view
    .setTitle("New order")
    .setDescription(
      "Pick a customer to open the delivery section. Ship it to see the address, and switch the country away from the US for a customs note.",
    );

  const formBuilder = form(placeOrder);

  /*
   * Country, state and city are refs into reference-data resources, each a
   * closed list over its lookup ([[0154]]). The state's arg is the country
   * builder and the city's is the state builder: the client reads each
   * beside the input, inside the shipping group, and clears the dependent
   * pick when the arg changes.
   */
  const country = fields.ref("country", () => countries, {
    label: "Country",
    display: "name",
    inputVariant: optionsVia(countriesLookup, { value: "code", label: "name" }),
  });
  const state = fields.ref("state", () => states, {
    label: "State",
    display: "name",
    description: "Loaded for the selected country.",
    inputVariant: optionsVia(statesLookup, [country], {
      value: "code",
      label: "name",
    }),
  });
  const city = fields.ref("city", () => cities, {
    label: "City",
    display: "name",
    description: "Loaded for the selected state.",
    inputVariant: optionsVia(citiesLookup, [state], {
      value: "code",
      label: "name",
    }),
  });

  /*
   * Every condition the form uses, in one place. Each reads current form
   * data by a path the action input types; the composition below only
   * attaches them.
   */
  const hasCustomer = formBuilder.when("customer").isFilled();
  const byPhone = formBuilder.when("channel").equals("phone");
  const ships = formBuilder.when("delivery").equals("ship");
  const outsideUs = formBuilder.when("shipping.country").isOneOf(["CA", "GB"]);
  const billsElsewhere = formBuilder.when("sameAsShipping").equals(false);
  const discountable = formBuilder.when("subtotal").isAtLeast(100);
  const insurable = formBuilder.all(
    ships,
    formBuilder.when("subtotal").isGreaterThan(500),
  );
  const paysDeposit = formBuilder.when("paymentTerms").equals("deposit");
  const depositBelowSubtotal = formBuilder
    .when("deposit")
    .isLessThan(formBuilder.ref("subtotal"));
  const isGift = formBuilder.when("isGift").equals(true);
  const hasGiftLine = formBuilder
    .when("lines")
    .some((row) => row.when("isGift").equals(true));

  // The row template. Its conditions read the row: `row.when("isGift")` is
  // this line's flag, not another line's ([[0147]]).
  const lines = formBuilder
    .repeater("lines", (row) => [
      fields.text("sku", { label: "SKU" }),
      fields.number("quantity", { label: "Quantity" }),
      fields.boolean("isGift", { label: "This line is a gift" }),
      fields
        .text("giftNote", { label: "Gift note", inputVariant: "textarea" })
        .revealWhen(row.when("isGift").equals(true)),
    ])
    .peers(["sku", "quantity"])
    .setRowTitle("Line")
    .setAddAction({ label: "Add line" })
    .setRemoveAction({ label: "Remove" })
    .setLimits({ min: 1, max: 10 });

  const customerSection = section("Customer").setContent([
    panel([
      formBuilder
        .fields(
          ...orders.pick("customer"),
          fields.enum(
            "channel",
            [
              { value: "online", label: "Online store" },
              { value: "phone", label: "Phone" },
              { value: "in-store", label: "In store" },
            ],
            { label: "Channel" },
          ),
          fields
            .text("phone", {
              label: "Callback number",
              description: "Only asked for phone orders.",
            })
            .revealWhen(byPhone),
        )
        .peers(["customer", "channel"]),
    ]).setTitle("Who is ordering", { icon: "customers" }),
  ]);

  const itemsSection = section("Items").setContent([
    panel([lines])
      .setTitle("Line items", { icon: "products" })
      .setDescription(
        "At least one line. Mark a line as a gift to add a note to it.",
      ),
  ]);

  const deliverySection = section("Delivery")
    .setDescription("Opens once a customer is picked.")
    .revealWhen(hasCustomer)
    .setContent([
      panel([
        formBuilder.fields(
          fields.enum(
            "delivery",
            [
              { value: "ship", label: "Ship to an address" },
              { value: "pickup", label: "Collect in store" },
            ],
            { label: "Delivery" },
          ),
          fields
            .group(
              "shipping",
              [
                fields.text("line1", { label: "Address line 1" }),
                fields.text("postcode", { label: "Postcode" }),
                country,
                state,
                city,
              ],
              { label: "Shipping address" },
            )
            .revealWhen(ships),
          fields
            .text("customsNote", {
              label: "Customs note",
              description: "Shown for a shipping address outside the US.",
              inputVariant: "textarea",
            })
            .revealWhen(outsideUs),
          fields
            .enum(
              "shippingMethod",
              [
                { value: "standard", label: "Standard" },
                { value: "express", label: "Express" },
              ],
              { label: "Shipping method" },
            )
            .revealWhen(ships),
        ),
      ]).setTitle("Shipping", { icon: "orders" }),
      panel([
        formBuilder.fields(
          fields.boolean("sameAsShipping", {
            label: "Billing address is the shipping address",
            inputVariant: "toggle",
          }),
        ),
        // The block's enable condition reaches each field in it: the three
        // billing fields stay on screen and turn off together.
        formBuilder
          .fields(
            fields.text("billingLine1", { label: "Address line 1" }),
            fields.text("billingCity", { label: "City" }),
            fields.text("billingPostcode", { label: "Postcode" }),
          )
          .peers(["billingCity", "billingPostcode"])
          .enableWhen(billsElsewhere),
      ])
        .setTitle("Billing")
        .setDescription(
          "Disabled while it is the same as the shipping address.",
        )
        .revealWhen(ships),
    ]);

  const paymentSection = section("Payment").setContent([
    panel([
      formBuilder
        .fields(
          fields.number("subtotal", { label: "Subtotal" }),
          fields
            .number("discount", {
              label: "Discount",
              description: "Available on orders of 100 or more.",
            })
            .enableWhen(discountable),
          fields
            .boolean("insurance", {
              label: "Insure the shipment",
              description: "Offered for shipped orders over 500.",
            })
            .revealWhen(insurable),
          fields.enum(
            "paymentTerms",
            [
              { value: "full", label: "Pay in full" },
              { value: "deposit", label: "Pay a deposit" },
            ],
            { label: "Payment terms" },
          ),
        )
        .peers(["subtotal", "discount"]),
    ]).setTitle("Amounts", { icon: "insights" }),
    panel([
      formBuilder.fields(
        fields.number("deposit", { label: "Deposit" }),
        fields
          .boolean("payNow", {
            label: "Take the deposit now",
            description: "Only while the deposit is below the subtotal.",
          })
          .enableWhen(depositBelowSubtotal),
      ),
    ])
      .setTitle("Deposit")
      .revealWhen(paysDeposit),
  ]);

  const extrasSection = section("Extras").setContent([
    panel([
      formBuilder.fields(
        fields
          .boolean("giftWrap", {
            label: "Gift-wrap the order",
            description: "Offered when any line is a gift.",
          })
          .revealWhen(hasGiftLine),
        fields.boolean("isGift", { label: "This is a gift" }),
        fields
          .text("giftMessage", {
            label: "Gift message",
            inputVariant: "textarea",
          })
          .revealWhen(isGift),
        orders.get("note").configure({
          label: "Note for the courier",
          inputVariant: "textarea",
        }),
      ),
    ]).setTitle("Notes"),
  ]);

  return formBuilder
    .setContent([
      customerSection,
      itemsSection,
      deliverySection,
      paymentSection,
      extrasSection,
    ])
    .withInitialData({
      channel: "online",
      delivery: "ship",
      sameAsShipping: true,
      subtotal: 0,
      paymentTerms: "full",
      isGift: false,
    })
    .setSubmitAction({ label: "Place order" })
    .setClearAction({ label: "Start over" });
});

/**
 * What an edit submits. The action declares the param it is addressed with
 * ([[0094]]): the handler is told which order it is changing, and the schema
 * never mentions one. `customer` is a number for the reason create's is —
 * the picker writes what its pick names, and the pick names the id.
 */
const updateOrder = orders.action(
  "update",
  ["id"],
  z.object({
    customer: z.number(),
    status: z.enum(orders.get("status").getOptionValues()),
    note: z.string().nullish(),
  }),
  // Nowhere to write yet — the notification carries the address and the
  // picked id, which together are the proof the whole chain ran.
  async (ctx) =>
    ctx.redirectTo(orderList).notify({
      text: `Order #${ctx.paramValues.id} saved for customer #${ctx.data.customer}.`,
      tone: "success",
    }),
);

const markOrderPaid = orders.action(
  "markPaid",
  ["id"],
  z.object({}),
  async (ctx) =>
    ctx.refresh().notify({
      text: `Marked order #${ctx.paramValues.id} as paid.`,
      tone: "success",
    }),
);

const cancelOrder = orders.action("cancel", ["id"], z.object({}), async (ctx) =>
  ctx.refresh().notify({
    text: `Cancelled order #${ctx.paramValues.id}.`,
    tone: "success",
  }),
);

const changeOrderStatus = orders.action(
  "changeStatus",
  ["id"],
  z.object({
    status: z.enum(orders.get("status").getOptionValues()),
  }),
  async (ctx) =>
    ctx.refresh().notify({
      text: `Changed order #${ctx.paramValues.id} to ${ctx.data.status}.`,
      tone: "success",
    }),
);

type OrderActionRow = Record<string, unknown> & {
  id: number;
  reference: string;
  status: string;
};

/**
 * One order, opened for editing ([[0099]]'s proof in one screen). The
 * initial values hand the remapper the customer as the related record it
 * arrived as — the emit splits it into the selected option the picker opens
 * from, and the payload's number is what the schema validates on the way
 * back.
 */
orders.view("edit", ["id"], (ctx, view) => {
  const order = from("orders").where("id", Number(ctx.paramValues.id)).first();

  if (!order) {
    view.setTitle("Order not found");
    return callout(`No order with id ${ctx.paramValues.id}.`).setTone(
      "warning",
    );
  }

  view
    .setTitle(`Edit ${order.reference}`)
    .setDescription("Change who this order belongs to, or where it stands.");

  const formBuilder = form(updateOrder);

  return formBuilder
    .setContent([
      panel([
        formBuilder
          .fields(...orders.pick("customer", "status", "note"))
          .peers(["customer", "status"]),
      ]).setTitle("Order", { icon: "orders" }),
    ])
    .withInitialData({
      customer: order.customer,
      status: order.status,
      note: order.note,
    })
    .setSubmitAction({ label: "Save order" });
});

const orderList = orders.view("list", (_, view) => {
  view
    .setTitle("Orders")
    .setDescription("Every order placed, and where it is in fulfilment.");

  const rows = from("orders")
    .sort("placedAt", "desc")
    .all() as OrderActionRow[];

  return panel([
    table(rows)
      .setFields([
        ...orders.pick("reference", "customer"),
        orders.get("status").configure({
          link: linkTo(
            () => orderDetail,
            (row: OrderActionRow) => [row.id],
          ),
        }),
        ...orders.pick("placedAt", "items", "total"),
      ])
      .onRowClick(
        linkTo(
          () => orderDetail,
          (row) => [row.id],
        ),
      )
      .setRowActions([
        submitTo(
          markOrderPaid,
          (row: OrderActionRow) => [row.id],
          (row) => ({
            text: "Mark as paid",
            tooltip: `Mark ${row.reference} as paid`,
            skip: row.status !== "pending",
          }),
        ),
        submitTo(
          cancelOrder,
          (row: OrderActionRow) => [row.id],
          (row) => ({
            text: "Cancel order",
            disabled: row.status !== "pending" && row.status !== "paid",
          }),
        ).setDialog((row) => ({
          title: `Cancel ${row.reference}?`,
          description: "This action cannot be undone.",
          submitLabel: "Cancel order",
        })),
        submitTo(changeOrderStatus, (row: OrderActionRow) => [row.id], {
          text: "Change status",
        })
          .setDialog((row) => ({
            title: `Change the status of ${row.reference}`,
            description: "Select the new order status.",
            submitLabel: "Save status",
          }))
          .setFields(orders.pick("status")),
      ]),
  ])
    .setTitle("All orders", { icon: "orders" })
    .setDescription(`${rows.length} in total`);
});

/**
 * The orders overview: a band of figures over the fulfilment queue, each in its
 * own zone so either can reload without the other ([[0021]]).
 *
 * The view's own body is composition and nothing else — it declares the section
 * and the two boundaries, and queries nothing. That is the rule [[0056]] asks
 * authors to follow: composition runs on every request including a partial, so
 * anything that queries belongs inside a zone. Refreshing `figures` here costs
 * one section and one callback; the queue's rows are never read.
 *
 * Every value is formatted in the producer, because that is where the currency
 * and the locale are known; the widget carries the finished string.
 */
/**
 * The page-level filters, bound to the view: their values live in the
 * top-level query namespace, and a change reloads the complete view.
 */
const overviewFilters = defineFilters([
  filters.dateRange("placed").setLabel("Placed"),
  filters.period("bucket", ["week", "month", "quarter"]).setLabel("Group by"),
  filters.toggle("cancelled").setLabel("Include cancelled"),
]);

/**
 * The queue's own filters, bound to its zone: their values live in the
 * `queue` namespace, and a change reloads only the queue.
 */
const queueFilters = defineFilters([
  filters.text("search").setLabel("Search reference"),
  filters
    .select("status", [
      { value: "pending", label: "Pending" },
      { value: "paid", label: "Paid" },
    ])
    .setCardinality("many")
    .setLabel("Status"),
]);

orders.view("overview", { filters: overviewFilters }, (ctx, view) => {
  view
    .setTitle("Overview")
    .setDescription("How the store performed over the last 30 days.");

  return section("Last 30 days")
    .setDescription("Every order placed this period, and what is still open.")
    .setFilters(view.state.filters)
    .setContent([
      zone("figures", () => {
        // The zone consumes the view's filters through the closure: the
        // request carries every namespace at all times, so the root values
        // parse here as readily as in the view's own body.
        const { placed, bucket, cancelled } = ctx.parse(view).filters;

        let rows = from("orders").sort("placedAt").all();

        if (placed?.from !== undefined) {
          rows = rows.filter(
            (row) => String(row.placedAt).slice(0, 10) >= placed.from!,
          );
        }
        if (placed?.to !== undefined) {
          rows = rows.filter(
            (row) => String(row.placedAt).slice(0, 10) <= placed.to!,
          );
        }

        const cancelledCount = rows.filter(
          (row) => row.status === "cancelled",
        ).length;

        if (cancelled !== true) {
          rows = rows.filter((row) => row.status !== "cancelled");
        }

        const revenue = rows.reduce(
          (sum, row) => sum + (row.total as number),
          0,
        );
        const open = rows.filter(
          (row) => row.status === "pending" || row.status === "paid",
        );

        return widgets.group([
          widget()
            .setTitle("Revenue", { icon: "revenue" })
            .setStat({
              value: revenue,
              field: amount,
              tone: "success",
              // The clock is the visible proof a partial ran: refresh this
              // zone and only this line moves.
              description: `As of ${clock.format(new Date())}`,
              descriptionIcon: "trending-up",
            })
            .setChart(
              charts.sparkline(
                rows.map((row) => row.total as number),
                {
                  label:
                    bucket === undefined ? "By order date" : `By ${bucket}`,
                },
              ),
            ),
          widget()
            .setTitle("Orders", { icon: "orders" })
            .setStat({
              value: rows.length,
              field: count,
              description: `${open.length} still to ship`,
            }),
          widget()
            .setTitle("Average order", { icon: "payments" })
            .setStat({
              value: rows.length === 0 ? 0 : revenue / rows.length,
              field: amount,
              description: "Per order this period",
            }),
          widget()
            .setTitle("Cancelled", { icon: "activity" })
            .setStat({
              value: cancelledCount,
              field: count,
              tone: cancelledCount > 0 ? "danger" : "neutral",
              description:
                cancelledCount > 0 ? "Needs a look" : "None this period",
            }),
        ]);
      }),
      // The line chart ([[0176]]): the takings of every day, one point per
      // day, with the tick and the tooltip formatted through the currency
      // field.
      panel([
        widget().setChart(
          charts
            .line(
              Object.values(
                from("orders")
                  .sort("placedAt")
                  .all()
                  .reduce<Record<string, { day: string; total: number }>>(
                    (byDay, row) => {
                      const day = String(row.placedAt).slice(0, 10);
                      const entry = (byDay[day] ??= { day, total: 0 });
                      entry.total += row.total as number;
                      return byDay;
                    },
                    {},
                  ),
              ),
            )
            .setFields({
              x: fields.date("day", { label: "Day", precision: "day" }),
              series: fields.number("total", {
                label: "Takings",
                format: "currency",
                currency: "USD",
              }),
            })
            .setOptions({ curveType: "monotone" }),
        ),
      ])
        .setTitle("Takings by day", { icon: "revenue" })
        .setDescription("What every day brought in, over the whole history."),
      // The bar list ([[0164]]): every order this period, ranked by channel,
      // with the takings beside the count in the tooltip.
      panel([
        widget().setChart(
          charts
            .barList(
              Object.values(
                from("orders")
                  .all()
                  .reduce<
                    Record<
                      string,
                      { channel: string; count: number; total: number }
                    >
                  >((byChannel, row) => {
                    const channel = String(row.channel);
                    const entry = (byChannel[channel] ??= {
                      channel,
                      count: 0,
                      total: 0,
                    });
                    entry.count += 1;
                    entry.total += row.total as number;
                    return byChannel;
                  }, {}),
              ).sort((a, b) => b.count - a.count),
            )
            .setFields({
              label: fields.text("channel", { label: "Channel" }),
              values: [
                fields.number("count", { label: "Orders", format: "integer" }),
                fields.number("total", {
                  label: "Takings",
                  format: "currency",
                  currency: "USD",
                }),
              ],
            }),
        ),
      ])
        .setTitle("Orders by channel", { icon: "insights" })
        .setDescription("Every order, ranked by where it came from."),
      zone("queue", { filters: queueFilters }, (zoneCtx, queue) => {
        const { search, status } = zoneCtx.parse(queue).filters;
        const wanted = status ?? ["pending", "paid"];

        const outstanding = from("orders")
          .sort("placedAt")
          .all()
          .filter((row) => (wanted as string[]).includes(String(row.status)))
          .filter(
            (row) =>
              search === undefined ||
              String(row.reference)
                .toLowerCase()
                .includes(search.toLowerCase()),
          );

        return panel([
          table(outstanding).setFields(
            orders.pick("reference", "customer", "status", "total"),
          ),
        ])
          .setTitle("Fulfilment queue", { icon: "shipping" })
          .setDescription(`${outstanding.length} orders still to ship`)
          .setFilters(queue.state.filters);
      }),
    ]);
});

/**
 * One order, addressed by its declared param ([[0094]]) — the `.first()` this
 * screen used to settle for is gone, because the resolver is finally told
 * which order it was asked for.
 *
 * Three things are worth reading here. The shipping address is five fields
 * declared as one property, which is what a group field is for. The basket is
 * a table and the totals beside it are a datalist, because they are the same
 * data at different cardinalities and the section holds both in order. And
 * nothing owns state that changes what is fetched, so there is not a zone on
 * the page — a record that is read and not filtered reloads as one thing.
 */
export const orderDetail = orders.view("detail", ["id"], (ctx, view) => {
  const order = from("orders").where("id", Number(ctx.paramValues.id)).first();

  if (!order) {
    view.setTitle("Order not found");
    return callout(`No order with id ${ctx.paramValues.id}.`).setTone(
      "warning",
    );
  }

  const lines = order.lines as Record<string, unknown>[];
  const customerId = (order.customer as { id: number }).id;
  const customer = from("customers").where("id", customerId).first()!;

  view
    .setTitle(`Order ${order.reference}`)
    .setDescription(
      `Placed ${new Date(order.placedAt as string).toDateString()}`,
    );

  return [
    // A band that reads as one without being named. The figures are one strip,
    // not four cards, because the set is the bounded thing here.
    section().setContent([
      widgets.group([
        widget()
          .setTitle("Order total", { icon: "payments" })
          .setStat({ value: order.total as number, field: amount }),
        widget()
          .setTitle("Items", { icon: "orders" })
          .setStat({ value: order.items as number, field: count }),
        // The context around a stat with a change from a prior ([[0172]]).
        widget()
          .setTitle("Against the average", { icon: "insights" })
          .setDescription("This order beside the mean order")
          .setStat({
            value: order.total as number,
            field: amount,
            prior: 180,
            delta: "percent",
            tone: (order.total as number) >= 180 ? "success" : "warning",
          })
          .setFootnote("Mean order is $180 this quarter", {
            icon: "trending-up",
            tone: "success",
          })
          .setCaption("Recomputed nightly"),
      ]),
    ]),

    // The order's own contents run down the band; who it is for and where it is
    // going sit beside it. Whether that ends up as two columns is decided by
    // whatever draws it.
    section()
      .setContent([
        // The order's details and its lines are two bands a reader takes one
        // at a time ([[0174]]); the customer stays beside both.
        tabs([
          tab("details", "Details")
            .setIcon("orders")
            .setContent([
              panel([
                datalist(order).setFields(
                  orders.pick(
                    "reference",
                    "placedAt",
                    "status",
                    "channel",
                    "note",
                  ),
                ),
              ])
                .setTitle("Order details", { icon: "orders" })
                .setActions([
                  ...(order.status === "pending"
                    ? [
                        submitTo(markOrderPaid, [order.id as number], {
                          text: "Mark as paid",
                        }),
                      ]
                    : []),
                  ...(order.status === "pending" || order.status === "paid"
                    ? [
                        submitTo(cancelOrder, [order.id as number], {
                          text: "Cancel order",
                        }).setDialog({
                          title: `Cancel ${order.reference}?`,
                          description: "This action cannot be undone.",
                          submitLabel: "Cancel order",
                        }),
                      ]
                    : []),
                  submitTo(changeOrderStatus, [order.id as number], {
                    text: "Change status",
                  })
                    .withInitialData({ status: order.status })
                    .setDialog({
                      title: `Change the status of ${order.reference}`,
                      description: "Select the new order status.",
                      submitLabel: "Save status",
                    })
                    .setFields(orders.pick("status")),
                ]),
            ]),
          tab("items", "Items")
            .setCount(lines.length)
            .setContent([
              // The totals summarise the lines above them, so they are the table's
              // footer rather than a list of their own. Each names the field its
              // value sits under; how far the label reaches is worked out from that.
              panel([
                table(lines)
                  .setFields(lineItemFields)
                  .withFooter([
                    {
                      label: "Subtotal",
                      values: { lineTotal: order.subtotal },
                    },
                    {
                      label: "Shipping",
                      values: { lineTotal: order.shipping },
                    },
                    { label: "Tax", values: { lineTotal: order.tax } },
                    {
                      label: "Total",
                      values: { quantity: order.items, lineTotal: order.total },
                    },
                  ]),
              ])
                .setTitle("Items")
                .setDescription(`${lines.length} lines on this order.`)
                .setFootnote(
                  "Totals exclude any refunds issued after fulfilment.",
                  {
                    icon: "activity",
                  },
                ),
            ]),
        ]),
      ])
      .setAside([
        // The customer's own fields, bound to the customer record inside an
        // orders view. A field is not tied to the resource that declared it.
        // Peers share a row and stack their labels; everything else reads left
        // to right. What that looks like is the frontend's call, not this one's.
        panel([
          datalist(customer)
            .setFields(
              customers.pick("name", "email", "orders", "spent", "joinedAt"),
            )
            .peers(["name", "email"], ["orders", "spent"]),
        ])
          .setTitle("Customer", { icon: "customers" })
          .setBadge(String(order.status), {
            tone: order.status === "cancelled" ? "danger" : "success",
          }),

        panel([
          callout(
            "This order has already shipped. Changing the address will not reroute it.",
          )
            .setTone("warning")
            .setIcon("shipping"),
          datalist(order).setFields([
            ...orders.pick("phone"),
            fields.group(
              "shipTo",
              orders.pick(
                "shipLine1",
                "shipLine2",
                "shipCity",
                "shipPostcode",
                "shipCountry",
              ),
              { label: "Shipping address" },
            ),
            ...orders.pick("shippingMethod"),
            fields.group("tracking", orders.pick("carrier", "trackingNumber"), {
              label: "Tracking",
            }),
          ]),
        ])
          .setTitle("Shipping", { icon: "shipping" })
          .setDescription("Where this order is going"),
      ]),
  ];
});

export default orders;
