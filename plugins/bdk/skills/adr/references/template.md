# BDK record

The shape of a new record when the project has no records of its own (ADR-0028). The frontmatter is the same in every format; the body is the minimal template.

```markdown
---
status: <proposed | accepted>
date: <YYYY-MM-DD, today>
governs: [<glob>, ...]       # only when the decision binds some paths, not the whole system
issues: ["#<n>", ...]        # only the issues the input names as implementing it
supersedes: ADR-<NNNN>       # only when it replaces a record
---

# <Short title: the decision, not the problem>

<1-3 sentences: the context, what was decided, and why.>

## Considered Options

- <Rejected option>: <why it lost.>

## Consequences

- <A downstream effect a reader would not expect.>
```

- The two sections are optional: write Considered Options only when the rejected alternatives are worth remembering (someone will suggest them again), Consequences only when an effect is not obvious. A record can be one paragraph.
- Leave out a frontmatter key that has no value; never write an empty list.
- `implemented-by`, `superseded_by` and the statuses `partially-implemented`, `implemented` and `superseded` are set by `bdk adr status` and by the record that supersedes this one, never on a new record.
- A file name is `<NNNN>-<slug>.md`: four digits and the title in kebab-case.

Example:

```markdown
---
status: accepted
date: 2026-12-04
governs: [src/ledger/**]
---

# Amounts are integer cents

Every amount is stored and computed as an integer number of cents and formatted only at the edge. Floating-point sums drifted by a cent in month-end totals, and accountants reconcile to the cent.

## Considered Options

- A decimal library: exact too, but one more dependency in every module that touches money.
```
