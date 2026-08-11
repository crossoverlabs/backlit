# 0043. Load frontend regions independently

- Status: Accepted; previous-content retention was not implemented
- Date: 2026-07-23

## Context

The client fetches the manifest and views independently. It can wait for all data or show each region when its data is ready.

## Decision

Show the shell immediately. Load navigation and view content independently. A pending request or error in one region must not clear other regions.

Use a generic loading placeholder. The client does not know a view structure before it receives the node.

The original decision kept previous content during a state change in the same view and removed it when the view address changed.

## Consequences

- A slow or failed region changes only that region.
- The manifest does not need a list of view structures.
- Current code removes previous data when the address changes. It does not implement the original previous-content rule.
