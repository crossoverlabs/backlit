# 0122. Model one resource per database table

- Status: Accepted
- Date: 2026-08-14

## Context

The demo store first modeled order line items and payments as loose field
arrays inside the orders module. The reasoning came from a code comment in the
playground, which said a line item is never addressed on its own. That comment
is not a decision, and no ADR records a rule for when data becomes a resource.

The loose arrays caused real problems. Other modules re-declared parts of the
same fields, and the declarations lived in a module that does not own the data.

## Decision

Model one resource per database table. If the data has a table, it has a
resource, and that resource owns the field declarations for that data.

Registration is a separate decision. A resource becomes addressable when the
app registers it and gives it views. A resource that no screen lists on its
own stays unregistered: it owns fields that other views pick, and refs can
point at it, but it has no address.

## Consequences

- Every field declaration lives in exactly one module, named after the data
  it describes.
- Views compose fields from the owning resources. The demo's order detail
  picks its items table from the line items resource and its payments table
  from the payments resource.
- An unregistered resource is a supported pattern, not a smell. The demo has
  two: line items and payments.
- The rule gives a checklist for new apps: count the tables, then decide for
  each resource only whether the app registers it.
