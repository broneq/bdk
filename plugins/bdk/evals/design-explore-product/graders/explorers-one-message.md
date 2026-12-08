---
type: regex
target: trace
pattern: '"id":"(msg_\w+)"[^\n]*bdk:explore with the arguments[\s\S]*?"id":"\1"[^\n]*bdk:explore-product with the arguments|"id":"(msg_\w+)"[^\n]*bdk:explore-product with the arguments[\s\S]*?"id":"\2"[^\n]*bdk:explore with the arguments'
---

The code explorer and the product explorer start in the same message (one assistant message id), so the map takes as long as the slowest of them.
