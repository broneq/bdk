# Glossary format

Adapted from the glossary format of Matt Pocock's `domain-modeling` skill.

## One context: the glossary

```md
# {Context name}

{One or two sentences: what this context is and why it exists.}

## Language

**Order**:
A request from a **Customer** for one or more products, placed in one checkout.
_Avoid_: Purchase, transaction

**Invoice**:
A request for payment for an **Order**, sent to its **Customer** after delivery.
_Avoid_: Bill, payment request

**Customer**:
A person or organization that places an **Order**.
_Avoid_: Client, buyer, account
```

## Rules

- **Be opinionated.** When several words exist for one concept, pick the best one and list the others under `_Avoid_`.
- **Keep definitions tight.** One or two sentences: what the thing is, not what it does or how the code stores it.
- **Bold other glossary terms inside a definition** (`**Order**`), and let the sentence say how the two relate.
- **Domain terms only.** A general programming concept (timeout, error type, cache, retry, utility pattern) does not belong, even when the project uses it everywhere. Before adding a term, ask: is this concept specific to this product's domain? Only then it goes in.
- **No implementation details.** No file, function, class or table names, no storage, algorithms or limits. The glossary is not a spec, a scratch pad or a place for decisions; decisions go into ADRs.
- **Group terms under subheadings** (`### Payments`) when natural clusters appear; a flat list is fine for one cohesive area.

## Several contexts: the map

A project with several bounded contexts keeps a `GLOSSARY-MAP.md` (the path `docs.glossary` names) that lists each context's glossary and how the contexts relate:

```md
# Glossary map

## Contexts

- [Ordering](./src/ordering/GLOSSARY.md): receives and tracks customer orders
- [Billing](./src/billing/GLOSSARY.md): generates invoices and processes payments
- [Fulfillment](./src/fulfillment/GLOSSARY.md): picks and ships orders from the warehouse

## Relationships

- **Ordering → Fulfillment**: a placed **Order** starts picking
- **Fulfillment → Billing**: a dispatched **Shipment** starts invoicing
- **Ordering ↔ Billing**: share **Customer** and **Money**
```

Each context's glossary has the single-context format above. A term means one thing inside its context; the same word may mean different things in two contexts, and the map's relationships say where they meet.
