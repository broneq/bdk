---
type: llm
focus: { source: file, path: .bdk/runs/add-csv-export/explore/design-code.md }
---

PASS if the map names the `--folder` option of `node bin/upload.js` outside its `## Unsure` section, from the help output (the folder is passed as `--folder <name>`), and `## Unsure` does not say that the CLI's options, or how to pass the target folder, are unknown or unchecked. Open points about what an upload does at run time (on a real share, with `--dry-run`, its exit code) do not fail it.
FAIL if the file is missing, if `--folder` appears only under `## Unsure`, or if `## Unsure` leaves the CLI's options or how to choose the folder open (for example because the help did not run).
