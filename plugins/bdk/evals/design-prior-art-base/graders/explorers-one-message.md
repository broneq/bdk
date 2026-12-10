---
type: regex
target: trace
pattern: '"id":"(msg_\w+)"[^\n]*bdk:explore with the arguments[\s\S]*?"id":"\1"[^\n]*bdk:explore-prior-art with the arguments|"id":"(msg_\w+)"[^\n]*bdk:explore-prior-art with the arguments[\s\S]*?"id":"\2"[^\n]*bdk:explore with the arguments'
---

The code explorer and the prior-art explorer start in the same message (one assistant message id).
