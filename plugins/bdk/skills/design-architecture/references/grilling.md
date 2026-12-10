# Grilling

Adapted from Matt Pocock's `grilling` and `domain-modeling` skills ([mattpocock/skills](https://github.com/mattpocock/skills), MIT).

How `design-architecture` asks the user under `policy.questions: stop`: frontier after frontier in the conversation, each question with its recommended answer, until nothing is left silently assumed (ADR-0033).

## The decision tree

Map the decisions of step 3 as a tree: each decision with the decisions it depends on. A decision depends on another when its options or its recommendation change with the other's answer: "which flag names the delimiter" depends on "is the delimiter chosen per export".

Put on the tree:

- every open decision, the open entries of `scope-log.md` first;
- every **assumption**: a decision you settled from the code, a convention, an ADR or a rule. It goes to the user for confirmation with its source, a `file:line`, an ADR id or a rule id. Only what the proposal or an earlier answer already decides in so many words is not asked;
- every **term**: a word of the proposal or of an answer that conflicts with the glossary at `docs.glossary` or is fuzzy or overloaded. Quote the glossary entry when there is one and propose one precise term. A settled term is only a bullet of `### Living documentation` (step 6): the plan writes the glossary after the design is published (ADR-0028);
- every **edge case** that forces the boundary between two concepts: invent a concrete case ("an entry voided after it was exported") and ask on which side it falls.

Facts are yours, never the user's: what the code, the map, the docs or a command can tell, you read. The user decides.

## The frontier

The frontier is every unanswered decision of the tree whose prerequisites are all answered. Ask the whole frontier in one message. A decision that depends on a decision still open waits for a later frontier, even when you are sure of the answer.

After each reply, record it (below), apply it, and compute the next frontier: the answers settle their decisions, may change the recommendation of a decision that depends on them, and may open new ones (step 4). There is no limit on the number of frontiers. You are done when the frontier is empty: every decision of the tree is answered.

## The message

End your turn with the frontier and nothing after it. The first line is exactly `Grilling: frontier <n> of <change>`; the thread that started you shows everything after it to the user as it is. Number the questions on across the whole design (frontier 2 goes on from the last number of frontier 1), so a number names one question for good:

```markdown
Grilling: frontier 1 of add-csv-export

❓ **Q1** - **CSV delimiter**: Do we write a semicolon between the fields? The proposal names no delimiter (`explore/design-code.md`, Unsure); the users' spreadsheets read amounts with a decimal comma. The other option: a comma - the CSV default, but a decimal comma in an amount then needs quoting.

➡️ Yes, a semicolon - a decimal-comma spreadsheet opens it without an import dialog.

---

❓ **Q2** - **Amounts in cents (assumption)**: Do we keep amounts as integer cents through the export and format them only in the writer with `formatCents` (`src/format.js:2`), as the code does everywhere (`src/store.js:6`)? The other option: format in the store - a second formatter to keep in step.

➡️ Yes - one formatter at the edge, as the project's pattern says.

Reply "yes" to take every recommendation, or answer by number (`Q1: comma`). Say "page" to answer on a Lavish page in the browser.
```

Word every question so that "yes" accepts the recommendation. Give each question its context in a sentence or two (what the proposal says, the code with `file:line`), the other options with their trade-off in one line, and the recommendation with its reason (the proposal, the code or a rule id). Mark an assumption, a term or an edge case in its title. Write the questions in the language your prompt names as the user's; the first line and the `Q<n>` numbers stay as above.

## The run file `design/grilling.md`

Your record of the conversation; `/bdk:design` and `verify-design` read it, and a resumed design never asks an answered question again. Write it when you ask the first frontier, and append each later frontier with Edit when you ask it:

```markdown
# Grilling: add-csv-export

page: no

## Frontier 1

### Q1: CSV delimiter
- Kind: decision
- Depends on: none
- Source: explore/design-code.md (Unsure)
- Question: Do we write a semicolon between the fields?
- Recommended: semicolon - a decimal-comma spreadsheet opens it without an import dialog
- Answer: pending
- Accepted: pending
```

`Kind` is `decision`, `assumption`, `term`, `edge case` or `scope SL-<n>`; `Depends on` names the questions it waited for, or `none`; `Source` is the `file:line`, ADR or rule id it rests on, or `none`. When the reply comes, replace each `pending` of the frontier with Edit: `Answer:` the user's answer in their words (a bare "yes" is the recommendation), `Accepted: yes` when it takes the recommendation, `no` when it does not. A question the reply leaves out stays `pending` and is asked again in the next frontier under its number. `page:` says whether the user answers on a Lavish page (below).

**Resume.** Before step 3, read `design/grilling.md` when it exists. Every answered question is settled: take its answer and never ask it again. Answers that came with the arguments (`Answers: ...`) or a message answer the `pending` questions of the last frontier. Without answers, when the last frontier still has `pending` questions, the user has not answered yet: end your turn with the same frontier, the same numbers, again (or open its page again, below); write no new frontier.

## A page on request

The conversation is where the user answers. When the user asks to answer on a page (a reply such as "page", or `Ask on a Lavish page` in your prompt), set `page: yes` and write the current frontier as [the question page](question-page.md) says: `.lavish/design-<change>.html` for frontier 1, `.lavish/design-<change>-<n>.html` for frontier n, one card per question. Check it as that page says, open it with `npx -y lavish-axi <page>`, and end your turn with the first line `Page open: <page>`, then the frontier's questions, numbered, with their recommendations; do not poll: the thread that started you waits for the answers and sends them back. Every later frontier of this design comes on a page while `page: yes`; a user who asks for the conversation again sets `page: no`. When the open command exits non-zero, say that the page could not open and end your turn with the frontier as text.

On resume with `page: yes`, when the page of the last frontier exists and its questions are `pending`: check it as [the question page](question-page.md) says and fix it in place until every card passes (a page from an earlier run may hold bare cards), open it again, and end your turn as above; write no new page.
