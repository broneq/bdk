# Checklist: add-csv-export

## Part 01

| Item | Kind | Check | Status | Evidence |
|---|---|---|---|---|
| 01.BDK-ARCH-1 | rule | Dependency direction: No cycles. | open |  |
| 01.BDK-ARCH-2 | rule | Dependency Inversion (SOLID - DIP): High-level policy does not depend on low-level detail; both depend on an abstraction owned by the high-level side. | open |  |
| 01.BDK-ARCH-3 | rule | Interface Segregation (SOLID - ISP): A client should not be forced to depend on methods it does not use. | open |  |
| 01.BDK-ARCH-4 | rule | Premature abstraction: Three concrete instances before extracting an abstraction. | open |  |
| 01.BDK-ARCH-5 | rule | Single source of truth: Same fact should not be expressed in two places that can drift. | open |  |
| 01.BDK-ARCH-8 | rule | Where knowledge goes: Knowledge about the code has four homes, written in the change that creates it | open |  |
| 01.BDK-CQ-1 | rule | Naming: Descriptive identifiers; no abbreviations unless idiomatic for the language. | open |  |
| 01.BDK-CQ-2 | rule | Function size: One responsibility per function. | open |  |
| 01.BDK-CQ-3 | rule | Single Responsibility (SOLID - SRP): A class or module has one reason to change. | open |  |
| 01.BDK-CQ-4 | rule | Comments: Write no new comment; say it in the code. | open |  |
| 01.BDK-CQ-5 | rule | Comments do not accrete: When editing code that already carries comments, rewrite the existing comment as one coherent statement instead of appending a sentence to it. | open |  |
| 01.BDK-CQ-6 | rule | Error handling: Validate at system boundaries (user input, external APIs). | open |  |
| 01.BDK-CQ-7 | rule | Tests: New public APIs have tests. | open |  |
| 01.BDK-CQ-8 | rule | Async pipeline observability: If a feature spans an async pipeline (work crossing process/time boundaries - queue, worker, webhook chain) with ≥2 distinct external failure modes (auth, third-party API, parser, downstream mutation, queue), emit one structured log per state transition. | open |  |
| 01.BDK-DP-1 | rule | Strategy: Extract varying behaviour into a collaborator when the same algorithm is selected at runtime. | open |  |
| 01.BDK-DP-2 | rule | Factory / Abstract Factory: Centralise object construction when creation logic is complex, varies by context, or must be swapped in tests. | open |  |
| 01.BDK-DP-3 | rule | Observer / Event: Decouple producers from consumers when the producer should not know about its subscribers. | open |  |
| 01.BDK-DP-4 | rule | Decorator: Add behaviour to an object without subclassing. | open |  |
| 01.BDK-DP-5 | rule | Repository: Isolate data-access logic behind a domain-facing interface. | open |  |
| 01.BDK-DP-6 | rule | Tell-Don't-Ask: Behaviour lives with data. | open |  |
| 01.BDK-DP-7 | rule | Extract-to-owner trigger: When a second method that only reads or writes another object's data exists outside that object's class, move both into the owning class before a third accumulates externally | open |  |
| 01.BDK-DP-8 | rule | Replace conditional with polymorphism: When a switch or if-chain dispatches on a type tag (`if kind == "pdf": ... elif kind == "xml": ...`), push branches into subclasses or a Strategy. | open |  |
| 01.BDK-DP-9 | rule | Open/Closed (SOLID - OCP): Modules are open for extension, closed for modification. | open |  |
| 01.BDK-DP-10 | rule | Anti-patterns to avoid: God class (one class knows everything), Shotgun surgery (one change touches many files), Primitive obsession (domain concepts as raw strings/ints), Anemic model (objects with only getters/setters and no behaviour). | open |  |
| 01.BDK-DP-11 | rule | Pattern documentation: When proposing a pattern, name it, state the problem it solves, and show the proposed shape - not just the name. | open |  |
| 01.BDK-JS-1 | rule | ESM with named exports is the baseline: Default new code to `"type": "module"` and `import`/`export`; CommonJS adds interop friction and blocks modern tooling. | open |  |
| 01.BDK-JS-2 | rule | `async`/`await` over raw `.then` chains: Awaited code reads top-to-bottom, produces usable stack traces, and makes `try/catch` the single error path. | open |  |
| 01.BDK-JS-3 | rule | Parallelize independent async work; await sequentially only when ordered: `await`-in-a-loop over independent tasks serializes them needlessly | open |  |
| 01.BDK-JS-4 | rule | `===` always; `==` never: Loose equality coerces in ways that surprise (`0 == ""`, `null == undefined`) and hides type confusion. | open |  |
| 01.BDK-JS-5 | rule | Chain errors with `Error.cause`; model failures as typed errors: Wrap a low-level failure in a higher-level one with `{ cause }` so the original stack and context survive. | open |  |
| 01.BDK-JS-6 | rule | Reach for the modern stdlib instead of hand-rolling: `Object.groupBy`/`Map.groupBy` replace reduce-based grouping, `Array.prototype.at` handles negative indexing, logical-assignment operators (`??=`, `&&=`, `\|\|=`) tidy defaults, and iterator helpers (`.map`/`.filter`/`.take` on iterators) process large or infinite sequences lazily without materializing intermediates. | open |  |
| 01.BDK-JS-7 | rule | Mind the classic foot-guns: Floating-point equality (`0.1 + 0.2 !== 0.3`), `NaN !== NaN` (use `Number.isNaN`), mutating a collection mid-iteration, and `this` rebinding in detached methods or callbacks all produce silent wrong answers. | open |  |
| 01.BDK-JS-8 | rule | Treat untrusted keys as prototype-pollution vectors: Deep-merging or assigning from attacker-controlled JSON lets `__proto__`/`constructor`/`prototype` keys mutate `Object.prototype` and poison every object. | open |  |
| 01.BDK-SEC-1 | rule | Trust boundaries: Treat all data crossing into the system from outside | open |  |
| 01.BDK-SEC-2 | rule | Injection: Never build interpreted strings (SQL, shell, HTML, LDAP, template, command) by concatenating untrusted input. | open |  |
| 01.BDK-SEC-3 | rule | Output encoding: Encode data for the context it lands in (HTML body, attribute, URL, JS, log line) at the point of output, not at input. | open |  |
| 01.BDK-SEC-4 | rule | Secrets: No credentials, tokens, keys, or connection strings in source, logs, error messages, or client-shipped code. | open |  |
| 01.BDK-SEC-5 | rule | Authentication vs authorisation: Authenticate once at the edge; authorise on every privileged action. | open |  |
| 01.BDK-SEC-6 | rule | Least privilege: Grant the narrowest scope that works - DB roles, API tokens, file permissions, IAM policies. | open |  |
| 01.BDK-SEC-7 | rule | Fail closed: On error, ambiguity, or a missing check, deny access rather than allow it. | open |  |
| 01.BDK-SEC-8 | rule | Sensitive data exposure: Do not return more than the caller needs - strip internal fields, stack traces, and version banners from responses. | open |  |
| 01.BDK-SEC-9 | rule | Dependency hygiene: Treat third-party packages as attack surface. | open |  |
| 01.BDK-TQ-1 | rule | Every test names an observable behavior and the input that triggers it: Before writing a test, state a plausible product change that would make it fail. | open |  |
| 01.BDK-TQ-2 | rule | Banned - constant mirrors: Asserting that a constant equals its own definition catches nothing: any change edits both sides at once. | open |  |
| 01.BDK-TQ-3 | rule | Banned - interaction-only assertions: Asserting that a collaborator was called, with no assertion on the produced result or the resulting state, pins the current implementation in place while proving nothing about what it produces. | open |  |
| 01.BDK-TQ-4 | rule | Banned - introspection smoke tests: Asserting that a symbol exists, is callable, or that a module loads verifies the language, not the code. | open |  |
| 01.BDK-TQ-5 | rule | Banned - type-declaration mirrors: Asserting a value's type where the signature already declares it duplicates the type checker and fails only where the type checker would have failed first. | open |  |
| 01.BDK-TQ-6 | rule | Banned - shape-only assertions: Asserting that a structure has certain fields or a certain size, without asserting what any value means, passes on entirely wrong data. | open |  |
| 01.BDK-TQ-7 | rule | Still allowed - generator and renderer output: Asserting that a template renderer resolved a marker, or that a resolver selected the right branch, exercises real code even though the output is text. | open |  |
| 01.BDK-TQ-8 | rule | Still allowed - schema and syntax validation of data files: Parsing a configuration or data file and checking it conforms to its schema is verification of an artifact, not a word test. | open |  |
| 01.BDK-TQ-9 | rule | Still allowed - strings that are the contract: Command output format, protocol field names, stable error codes, and exit codes are a public interface; assert them. | open |  |
| 01.BDK-TQ-10 | rule | Still allowed - bounded snapshots of generated artifacts: when the artifact is the deliverable and the comparison is over structure, not prose. | open |  |
| 01.BDK-TQ-11 | rule | When the honest answer is no test, declare it: If a change is non-executable content and the only test anyone could write is on the banned list, say so and rely on review. | open |  |
| 01.KD-1 | plan | Key decision D1 holds: toCsv is a named export of src/csv.js and the total comes from balance(entries) of src/ledger.js | open |  |
| 01.KD-2 | plan | formatCents is private to src/csv.js and formats integer cents with integer division and remainder, never a float | open |  |
| 01.PAT-1 | plan | toCsv follows src/ledger.js:1-3: a named export that folds the entries with reduce | open |  |

## Part 02

| Item | Kind | Check | Status | Evidence |
|---|---|---|---|---|
| 02.BDK-ARCH-1 | rule | Dependency direction: No cycles. | open |  |
| 02.BDK-ARCH-2 | rule | Dependency Inversion (SOLID - DIP): High-level policy does not depend on low-level detail; both depend on an abstraction owned by the high-level side. | open |  |
| 02.BDK-ARCH-3 | rule | Interface Segregation (SOLID - ISP): A client should not be forced to depend on methods it does not use. | open |  |
| 02.BDK-ARCH-4 | rule | Premature abstraction: Three concrete instances before extracting an abstraction. | open |  |
| 02.BDK-ARCH-5 | rule | Single source of truth: Same fact should not be expressed in two places that can drift. | open |  |
| 02.BDK-ARCH-8 | rule | Where knowledge goes: Knowledge about the code has four homes, written in the change that creates it | open |  |
| 02.BDK-CQ-1 | rule | Naming: Descriptive identifiers; no abbreviations unless idiomatic for the language. | open |  |
| 02.BDK-CQ-2 | rule | Function size: One responsibility per function. | open |  |
| 02.BDK-CQ-3 | rule | Single Responsibility (SOLID - SRP): A class or module has one reason to change. | open |  |
| 02.BDK-CQ-4 | rule | Comments: Write no new comment; say it in the code. | open |  |
| 02.BDK-CQ-5 | rule | Comments do not accrete: When editing code that already carries comments, rewrite the existing comment as one coherent statement instead of appending a sentence to it. | open |  |
| 02.BDK-CQ-6 | rule | Error handling: Validate at system boundaries (user input, external APIs). | open |  |
| 02.BDK-CQ-7 | rule | Tests: New public APIs have tests. | open |  |
| 02.BDK-CQ-8 | rule | Async pipeline observability: If a feature spans an async pipeline (work crossing process/time boundaries - queue, worker, webhook chain) with ≥2 distinct external failure modes (auth, third-party API, parser, downstream mutation, queue), emit one structured log per state transition. | open |  |
| 02.BDK-DP-1 | rule | Strategy: Extract varying behaviour into a collaborator when the same algorithm is selected at runtime. | open |  |
| 02.BDK-DP-2 | rule | Factory / Abstract Factory: Centralise object construction when creation logic is complex, varies by context, or must be swapped in tests. | open |  |
| 02.BDK-DP-3 | rule | Observer / Event: Decouple producers from consumers when the producer should not know about its subscribers. | open |  |
| 02.BDK-DP-4 | rule | Decorator: Add behaviour to an object without subclassing. | open |  |
| 02.BDK-DP-5 | rule | Repository: Isolate data-access logic behind a domain-facing interface. | open |  |
| 02.BDK-DP-6 | rule | Tell-Don't-Ask: Behaviour lives with data. | open |  |
| 02.BDK-DP-7 | rule | Extract-to-owner trigger: When a second method that only reads or writes another object's data exists outside that object's class, move both into the owning class before a third accumulates externally | open |  |
| 02.BDK-DP-8 | rule | Replace conditional with polymorphism: When a switch or if-chain dispatches on a type tag (`if kind == "pdf": ... elif kind == "xml": ...`), push branches into subclasses or a Strategy. | open |  |
| 02.BDK-DP-9 | rule | Open/Closed (SOLID - OCP): Modules are open for extension, closed for modification. | open |  |
| 02.BDK-DP-10 | rule | Anti-patterns to avoid: God class (one class knows everything), Shotgun surgery (one change touches many files), Primitive obsession (domain concepts as raw strings/ints), Anemic model (objects with only getters/setters and no behaviour). | open |  |
| 02.BDK-DP-11 | rule | Pattern documentation: When proposing a pattern, name it, state the problem it solves, and show the proposed shape - not just the name. | open |  |
| 02.BDK-JS-1 | rule | ESM with named exports is the baseline: Default new code to `"type": "module"` and `import`/`export`; CommonJS adds interop friction and blocks modern tooling. | open |  |
| 02.BDK-JS-2 | rule | `async`/`await` over raw `.then` chains: Awaited code reads top-to-bottom, produces usable stack traces, and makes `try/catch` the single error path. | open |  |
| 02.BDK-JS-3 | rule | Parallelize independent async work; await sequentially only when ordered: `await`-in-a-loop over independent tasks serializes them needlessly | open |  |
| 02.BDK-JS-4 | rule | `===` always; `==` never: Loose equality coerces in ways that surprise (`0 == ""`, `null == undefined`) and hides type confusion. | open |  |
| 02.BDK-JS-5 | rule | Chain errors with `Error.cause`; model failures as typed errors: Wrap a low-level failure in a higher-level one with `{ cause }` so the original stack and context survive. | open |  |
| 02.BDK-JS-6 | rule | Reach for the modern stdlib instead of hand-rolling: `Object.groupBy`/`Map.groupBy` replace reduce-based grouping, `Array.prototype.at` handles negative indexing, logical-assignment operators (`??=`, `&&=`, `\|\|=`) tidy defaults, and iterator helpers (`.map`/`.filter`/`.take` on iterators) process large or infinite sequences lazily without materializing intermediates. | open |  |
| 02.BDK-JS-7 | rule | Mind the classic foot-guns: Floating-point equality (`0.1 + 0.2 !== 0.3`), `NaN !== NaN` (use `Number.isNaN`), mutating a collection mid-iteration, and `this` rebinding in detached methods or callbacks all produce silent wrong answers. | open |  |
| 02.BDK-JS-8 | rule | Treat untrusted keys as prototype-pollution vectors: Deep-merging or assigning from attacker-controlled JSON lets `__proto__`/`constructor`/`prototype` keys mutate `Object.prototype` and poison every object. | open |  |
| 02.BDK-SEC-1 | rule | Trust boundaries: Treat all data crossing into the system from outside | open |  |
| 02.BDK-SEC-2 | rule | Injection: Never build interpreted strings (SQL, shell, HTML, LDAP, template, command) by concatenating untrusted input. | open |  |
| 02.BDK-SEC-3 | rule | Output encoding: Encode data for the context it lands in (HTML body, attribute, URL, JS, log line) at the point of output, not at input. | open |  |
| 02.BDK-SEC-4 | rule | Secrets: No credentials, tokens, keys, or connection strings in source, logs, error messages, or client-shipped code. | open |  |
| 02.BDK-SEC-5 | rule | Authentication vs authorisation: Authenticate once at the edge; authorise on every privileged action. | open |  |
| 02.BDK-SEC-6 | rule | Least privilege: Grant the narrowest scope that works - DB roles, API tokens, file permissions, IAM policies. | open |  |
| 02.BDK-SEC-7 | rule | Fail closed: On error, ambiguity, or a missing check, deny access rather than allow it. | open |  |
| 02.BDK-SEC-8 | rule | Sensitive data exposure: Do not return more than the caller needs - strip internal fields, stack traces, and version banners from responses. | open |  |
| 02.BDK-SEC-9 | rule | Dependency hygiene: Treat third-party packages as attack surface. | open |  |
| 02.BDK-TQ-1 | rule | Every test names an observable behavior and the input that triggers it: Before writing a test, state a plausible product change that would make it fail. | open |  |
| 02.BDK-TQ-2 | rule | Banned - constant mirrors: Asserting that a constant equals its own definition catches nothing: any change edits both sides at once. | open |  |
| 02.BDK-TQ-3 | rule | Banned - interaction-only assertions: Asserting that a collaborator was called, with no assertion on the produced result or the resulting state, pins the current implementation in place while proving nothing about what it produces. | open |  |
| 02.BDK-TQ-4 | rule | Banned - introspection smoke tests: Asserting that a symbol exists, is callable, or that a module loads verifies the language, not the code. | open |  |
| 02.BDK-TQ-5 | rule | Banned - type-declaration mirrors: Asserting a value's type where the signature already declares it duplicates the type checker and fails only where the type checker would have failed first. | open |  |
| 02.BDK-TQ-6 | rule | Banned - shape-only assertions: Asserting that a structure has certain fields or a certain size, without asserting what any value means, passes on entirely wrong data. | open |  |
| 02.BDK-TQ-7 | rule | Still allowed - generator and renderer output: Asserting that a template renderer resolved a marker, or that a resolver selected the right branch, exercises real code even though the output is text. | open |  |
| 02.BDK-TQ-8 | rule | Still allowed - schema and syntax validation of data files: Parsing a configuration or data file and checking it conforms to its schema is verification of an artifact, not a word test. | open |  |
| 02.BDK-TQ-9 | rule | Still allowed - strings that are the contract: Command output format, protocol field names, stable error codes, and exit codes are a public interface; assert them. | open |  |
| 02.BDK-TQ-10 | rule | Still allowed - bounded snapshots of generated artifacts: when the artifact is the deliverable and the comparison is over structure, not prose. | open |  |
| 02.BDK-TQ-11 | rule | When the honest answer is no test, declare it: If a change is non-executable content and the only test anyone could write is on the banned list, say so and rely on review. | open |  |
| 02.KD-1 | plan | Key decision D2 holds: a read or parse error prints ledger: cannot read <file> to stderr, nothing to stdout, exit 2 | open |  |
| 02.IF-1 | plan | package.json has the bin entry ledger -> bin/ledger.js | open |  |
