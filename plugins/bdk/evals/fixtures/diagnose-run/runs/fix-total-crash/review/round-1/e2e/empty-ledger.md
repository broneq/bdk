Result: pass
Scenario: Empty ledger (baseline)
Spec: README.md
Item: cli (cli)

## Steps
1. `node /abs/project/bin/tally.js total` in a fresh directory -> exit 0, stdout `Total: 0.00`

## Expected
`Total: 0.00`, exit 0

## Observed
exit 0, `Total: 0.00`
