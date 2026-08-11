# 0108. Show transport failures in the interface

- Status: Accepted
- Date: 2026-08-11

## Context

ADR 0107 gives every protocol error response a surface in the renderer. Transport
failures have none: a server that is down, a lost connection, or a response without a
protocol body throws `E_REQUEST_FAILED`, and the failure is visible only in the
console. The interface must state these conditions explicitly.

## Decision

The renderer owns a global banner at the shell level. Banner is the industry term
for this surface: Material Design, Polaris, Primer, Atlassian, and PatternFly all
use it. "Status bar" is not used — on Apple and Android platforms it names the
system strip with the clock and battery.

### Store and API

The Backlit provider holds a banner store with two operations:

- `report(entry)` — adds or replaces one entry.
- `clear(key)` — removes one entry.

An entry has a `key`, a `tone` (`danger` or `warning`, the contract's `Tone`), and
`text`. The banner renders the current entries. With zero entries, the banner is not
rendered.

### Keyed entries

Entries are keyed state, not a queue. A repeated failure replaces its entry. Recovery
removes it: the source that reported an entry clears it when the condition ends. The
banner shows current conditions, not history.

### Built-in sources

- The query layer reports `E_REQUEST_FAILED` under a fixed key and clears it on the
  next successful request.
- A connectivity source listens to the browser's `offline` and `online` events and
  reports and clears a fixed key.

The API is open: host and extension code can report and clear entries with their own
keys.

### Boundaries

The banner carries ambient conditions that have no better place. A failure with its
own surface does not use the banner: a protocol error response follows ADR 0107, and
a renderer crash stays with the error boundary. A form submission that fails inline
answers at the form.

## Consequences

- A server outage and a lost connection are stated in the interface, not only in
  the console.
- The renderer needs a `Banner` component and a banner store in the provider.
- The query layer must observe request failures and successes to report and clear.
- Entry text for the built-in sources is renderer wording, decided with the UI-states
  rules.
- Extensions get one shared surface for ambient warnings instead of inventing their
  own.
