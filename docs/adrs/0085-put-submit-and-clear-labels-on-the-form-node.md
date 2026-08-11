# 0085. Put submit and clear labels on the form node

- Status: Accepted; closes the open point in [[0083]]
- Date: 2026-08-03

## Context

Submit invokes the one action bound to the form. Clear restores the opening draft on the client. Neither operation is a content block or a separate action.

Control placement also differs by renderer. A mobile renderer can use a fixed bottom bar, while a desktop renderer can use bottom-aligned controls.

## Decision

Add these optional label objects to the form node:

```ts
submit?: { label: string }
clear?: { label: string }
```

The renderer creates and places the controls. It can provide its own submit label when `submit` is absent. It shows no clear control when `clear` is absent.

Clear calls the client reset and restores `initial`. It sends no request.

A form has one submit action and one schema. Cancel and back controls are navigation links, not action targets.

## Consequences

- Label objects can gain additional control properties later.
- The throwaway `form-submit` block is rejected.
- A machine consumer can ignore both labels.
- A future authored action slot would be an additive change.
