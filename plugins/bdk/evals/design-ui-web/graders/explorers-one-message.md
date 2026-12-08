---
type: regex
target: trace
pattern: '"id":"(msg_\w+)"[^\n]*bdk:explore with the arguments[\s\S]*?"id":"\1"[^\n]*bdk:explore-ui with the arguments|"id":"(msg_\w+)"[^\n]*bdk:explore-ui with the arguments[\s\S]*?"id":"\2"[^\n]*bdk:explore with the arguments'
---

With a browser item, the code explorer and the UI explorer start in the same message (one assistant message id).
