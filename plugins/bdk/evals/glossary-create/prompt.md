---
description: "Glossary: a project without a glossary gets it at the configured docs/glossary.md, with the settled terms, their words to avoid and no implementation details."
tags: [block]
max_turns: 20
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Okay, after the session with the bookkeeping folks we've settled the vocabulary. What we've been calling transactions, records or line items is an Entry: one amount of money recorded in the ledger, positive for income, negative for an expense. An Expense is an Entry with a negative amount; don't call it a debit. Income is an Entry with a positive amount, not a credit or a deposit. The Balance is the sum of all Entries. Technically we compute the balance with a reduce in src/ledger.js, cache it in localStorage and retry the save three times when it fails. Please write the agreed language down for the project.
