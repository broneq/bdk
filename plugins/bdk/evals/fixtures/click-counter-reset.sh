#!/usr/bin/env bash
# Fixture for the design-ui cases (#524). The click-counter web app of click-counter.sh with its
# "Add one" button working (app.js wired to `add-one`, a second commit), and a Change after
# propose that changes the UI: `add-reset` (issue 6) asks for a "Reset" button that sets the count
# back to zero, and leaves open where it sits, what the page shows at zero and how the change is
# announced. The configuration has a `browser` item, so /bdk:design starts the UI explorer beside
# the code explorer; the eval sandbox cannot bind the port (../README.md, "Host limits"), so the
# UI explorer maps the screen from the code. The earlier Change `add-counter` is removed.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/click-counter.sh"
rm -rf .bdk/runs/add-counter

cat > app.js <<'JS'
let count = 0;
const label = document.getElementById("count");
const button = document.getElementById("add-one");
button.addEventListener("click", () => {
  count += 1;
  label.textContent = `Count: ${count}`;
});
JS
git add app.js
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "fix: wire Add one to its button"

run=.bdk/runs/add-reset
mkdir -p "$run/source" .git/bdk-eval/issues
cat > "$run/source/issue.md" <<'MD'
# Intent

Let me start counting again without reloading the page: a Reset button on the counter.
MD

cat > "$run/scope-log.md" <<'MD'
# Scope log: add-reset

Append only. An AC changes only through an entry By: user.
MD

cat > "$run/source/proposal.md" <<'MD'
## Proposal

Users count things on the home page and start again by reloading it, which is slow and loses their place.

### Intent

> Let me start counting again without reloading the page: a Reset button on the counter.

### Acceptance

- AC-1: A "Reset" button on the home page sets the count back to `Count: 0`.
- AC-2: The counter keeps counting from zero after a reset.

### What changes

- The home page gets a "Reset" button beside the counter.
- The count shown on the home page changes when the user resets it.

### Out of scope

- Keeping the count across page loads.

### Impact

- `index.html`, `app.js`.
MD

node -e '
const fs = require("node:fs");
const body = fs.readFileSync(process.argv[1], "utf8");
fs.writeFileSync(".git/bdk-eval/issues/6.json", JSON.stringify({
  number: 6,
  title: "Reset the counter",
  state: "OPEN",
  url: "https://github.com/acme/click-counter/issues/6",
  labels: [],
  body,
}, null, 2) + "\n");' "$run/source/proposal.md"
bash "$here/lib/run-issue.sh" add-reset 6
