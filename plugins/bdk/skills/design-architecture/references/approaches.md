# Approaches and self-critique

How `design-architecture` weighs a branching decision before it recommends one answer.

## One approach

- **Essence**: one sentence.
- **Components**: the modules involved, what each owns, where the boundaries run. Name the modules the code already has; mark a new one as new.
- **Data flow**: how data moves on the happy path and on the main failure path.
- **Trade-offs**: concrete and in the project's units ("one more file read per export", "every caller changes its import"), across behaviour for the user, failure handling, coupling, operational cost and evolution. Build cost is stated, not weighed: prefer quality, simplicity, robustness and long-term maintainability.
- **Diagram**: a Mermaid diagram when the approaches differ in shape; the same diagram type for each, so they compare side by side.

Then one recommendation with its reason, tied to what the proposal, the code or the user said.

## Non-functional needs of the recommendation

Go through each need below. Skip a need that does not apply, and write nothing about it. For one that applies, the key decision of the recommendation states its answer, concrete and in the project's terms ("`GET /budgets/:month/expenses` sits behind `requireUser` and lists only the caller's rows"), or the answer is an open decision for the user:

- **Security and data exposure**, when the decision adds or changes a public interface, reads input from outside, or moves data across a trust boundary: who may call it and how that is checked, which input is validated where, which data leaves the system and who may see it.
- **Performance at ten times today's load**, when the decision adds work on a path that grows with users or data: what it costs per call at that load and what bounds it (a page size, a limit, an index, a cache).
- **Observability**, when the decision adds a path that can fail in production without a user seeing why: what is logged or measured so the failure can be found.
- **Data migration**, when the decision changes stored data or its format: what happens to the data that exists, and whether the change can be rolled back.
- **Compatibility**, when the decision changes a public interface (an API, a command, an exported function) or a file format others read: whether existing callers and files keep working, and if not, how they move (a new version, a deprecation, a migration).

A need whose answer is a risk also lands in `### Risks`.

## Self-critique of the recommendation

Answer with specifics ("the export holds the whole range in one string; at about 100 000 entries it passes 10 MB"), never "could be a concern". Cover at least one of each:

- **Bottleneck or limit**: what every call passes through; what saturates at ten times today's load.
- **Failure mode or operational risk**: what happens when a dependency, a write or the input fails; what the user sees and can do.
- **Hidden cost**: duplicated data, a second source of truth, two components that must agree, something new the maintainer must understand.
- **Unconfirmed assumption**: scale, format, consistency or behaviour the user did not confirm.

Each answer lands in the `### Risks` of the issue's `## Key decisions` as `[risk] -> mitigation`, or as an open decision for the user.

## When only one approach is viable

Say so, and give for each alternative you considered the constraint or code it breaks.
