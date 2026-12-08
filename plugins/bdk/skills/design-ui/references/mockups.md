# Mockups

How `design-ui` draws the options of a decision whose layout prose leaves open. A mockup lets the user choose by looking, and lets the planner and the E2E tester see what was chosen; it is a sketch of one screen in one or more states, not the product's code.

## When

Only for an open decision of layout: where a control sits, how a state looks, what a dialog or a message holds. A decision prose settles ("the button reads Reset") gets no mockup.

## The file

- `.bdk/runs/<change>/design/ui/<screen>-<option>.html`, kebab-case, one file per option, the recommended option first in the question.
- One self-contained HTML file: inline `<style>`, no script beyond what shows a state, nothing loaded from another host (no CDN, no web font, no image URL), so it opens offline from the run directory.
- Built from the screen as the UI map shows it: the same headings, controls and copy, with only what the option changes added or moved. Use the project's tokens (colours, spacing, font stack) when the map names them; plain system styling otherwise.
- Every state the decision touches, side by side or one under another, each under a small caption (`Empty`, `Error: request failed`), so one file shows the whole option.
- A comment at the top: the change, the question (`U<n>`), the option, and the files and lines of the screen it is drawn from.

## Check before showing

Read the file back and check: it opens without a network (no `http` URL in `src` or `href`), each state the question names is drawn and captioned, the controls a user needs carry their visible labels, and the copy is in the product's language. Fix it in place, then show it.
