# UX checklist

What `design-ui` settles for each screen and flow a Change changes, and how `## User experience` holds it. The frontend and accessibility points follow WCAG 2.2 AA and the project's own design system; the project's components and tokens win over any generic advice here.

## Per flow

- The steps a user takes, from where they start (a route, a link, a menu) to the result, numbered.
- Each point where the flow can fail (the request fails, the input is invalid, the user has no right, the data changed meanwhile) and what the user sees and can do there: retry, correct, go back. A failure the user cannot see is a defect of the design.

## Per screen: the states

Name each state the screen can be in after the Change, what it shows and what the user can do:

- **Loading**: what shows while data or an action is pending; whether controls stay usable; what happens on a second click.
- **Empty**: what shows when there is nothing yet, and the action that fills it.
- **Error**: the message (its words, or the pattern it follows, with `file:line`), where it shows, and how the user recovers.
- **Success**: what changes on the screen, and whether a confirmation shows.
- Any other state the change brings: disabled, partial, offline, a long value, many items.

A state the screen cannot reach is named with `none` and why, so the verifier sees it was considered.

## Per new or changed control: accessibility

- A name a screen reader reads (visible label, `aria-label` only without one), and its role.
- Keyboard: reachable in a sensible focus order, works with Enter or Space, visible focus.
- Where focus goes after the action (stays, moves to the result, to the error).
- A message that appears without a page load is announced (a live region, `role="status"` or `role="alert"`).
- Contrast of text and of the control against its background: the design system's tokens, or 4.5:1 for text and 3:1 for controls.
- Target size at least 24 by 24 px; no meaning by colour alone.

## Frontend conventions

- Reuse the components, tokens and message patterns the UI map names; a new component is a decision of its own, with the reason the existing ones do not fit.
- The layout at the narrowest width the project supports (375 px when it says nothing) as well as at desktop width.
- Copy: the words a user reads, in the product's language and tone, short; the same word for the same thing as elsewhere in the product and the glossary.

## The section

`## User experience` sits after `## Proposal` and before `## Acceptance scenarios`:

```markdown
## User experience

### Flow: Reset the count
1. The user opens the home page.
2. The user clicks "Reset" next to "Add one".
3. The count shows `Count: 0`; focus stays on "Reset".
- Fails when: nothing can fail; the count lives in the page.

### Screen: Home page
- Loading: none - the page holds no data to load.
- Empty: `Count: 0`, "Reset" disabled (`index.html:6`, as "Add one" is styled).
- Error: none - no request is made.
- Success: `Count: 0` after a reset; the count is announced (`role="status"`).
- Accessibility: "Reset" is a `<button type="button">` after "Add one" in focus order; disabled state uses `disabled`, not colour alone.
- Mockup: design/ui/home-reset-inline.html (U1)
Decided without the user: "Reset" is disabled at zero - a reset of nothing would look broken (U2 recommendation).

### Needs from the architecture
- None.
```

Each decision names its question (`U<n>`) when the user answered it, its `Decided without the user:` line when policy took it, or its source (`file:line`) when it is an assumption the user confirmed. Each mockup is named by its run file; the `BDK design` comment on the tracker shows its name only.
