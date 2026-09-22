import { defineResource, fields } from "@backlit/sdk";

import { from } from "../data/query.ts";
import states from "./states.ts";

/**
 * The cities of a state. Each record points at its state by code, which is
 * what the lookup below filters on.
 */
const cities = defineResource("cities", [
  fields.text("code", { label: "Code" }),
  fields.text("name", { label: "Name" }),
  fields.ref("state", () => states, { label: "State", display: "name" }),
]);

/**
 * The cities of one state ([[0154]]). The param is the state code the person
 * picked beside the city field; the consumer supplies it as an arg.
 */
export const citiesLookup = cities.lookup(
  "byState",
  { params: ["state"] }).use((ctx, lookup) =>
    lookup
      .setFields(cities.pick("code", "name"))
      .withData(from("cities").where("state", ctx.paramValues.state).all()));

export default cities;
