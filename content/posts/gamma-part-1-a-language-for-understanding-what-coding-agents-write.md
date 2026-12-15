---
date: '2026-12-15'
title: "Gamma, Part 1: A Language for Understanding What Coding Agents Write"
draft: false
description: "Why I started designing an experimental language not for AI agents to write, but for humans to read and verify what agents wrote — the PL research behind Gamma, the design bets we kept and threw out, and what it looks like five days in."
---

> **AI authorship notice:** This post, along with the studies, compiler, runtime, and experiments in [`miguelbranco80/gamma`](https://github.com/miguelbranco80/gamma) (commit [`5840f0e`](https://github.com/miguelbranco80/gamma/tree/5840f0e)), was produced with AI coding agents under my direction over five days in December 2026. All examples run locally against simulated services and SQLite databases. Full studies, journal notes, and runnable tests live in [the repository](https://github.com/miguelbranco80/gamma#readme).

Lately everyone seems to be designing a programming language for AI agents. The funny part is that coding agents are perfectly happy with TypeScript, Python, and Rust. *We* are the ones struggling to keep up.

When an agent writes or refactors a stateful service, I can ask it to explain what it did. The explanation is usually clear and convincing. Then I ask whether what it just told me is actually true across crashes, retries, timeouts, and next week's rewrite — and suddenly we are in a much longer conversation. **Gamma** ([`miguelbranco80/gamma`](https://github.com/miguelbranco80/gamma), named after the Euler–Mascheroni constant γ) is an early experiment in moving part of that conversation into the compiler, TLA+, and Lean. Not a language for agents to write faster, but a language for *us* to understand what agents wrote and prove what the hell it actually does.

Yes, this is already my [second programming language this year](/posts/draft-testing-how-far-we-can-push-coding-models/). Draft was a summer evening toy pushing how far a model could go on a native LLVM compiler. Gamma picks up directly where my [Pi Durable verification post](/posts/verification-oriented-systems-engineering-with-coding-agents/) left off: what happens when you stop trying to bolt formal methods onto brownfield TypeScript and instead design the language around verification and crash recovery from the start?

It is very early days — five days of work, still moving fast, and still an open question whether a standalone language earns its keep over a good library. Because there is too much material for one post, I am splitting it into parts. **Part 1** covers the underlying problem, the programming-language research behind Gamma, the design bets we kept (and threw out), and what the language looks like right now. **Part 2** will walk through the actual experiments — including the places where both the compiler and the formal models fooled us.

## Five contracts mainstream compilers cannot see

In our [Pi Durable study](/posts/verification-oriented-systems-engineering-with-coding-agents/), every real bug lived at a seam — deferred edits meeting storage rejections, crash-reopen bookkeeping meeting a host `wake()` call — never inside an isolated algorithm. Proving a pure core in Dafny left the thin async TypeScript wrapper exposed to four out of four planted shell bugs, brownfield TypeScript hit verifier walls immediately, and out-of-band specs rotted.

When coding agents make producing features cheap, software does not decay because individual functions are hard to write. It decays because **five contracts live only in prose and convention**, invisible to mainstream compilers:

- **Aliasing and state invariants:** who can mutate what, and what stays untouched across a transition.
- **Effect and failure physics:** what is pure, what commits locally to disk, and what fires a non-recoverable external call that can time out or crash *after* the remote side acted and *before* your database recorded the reply.
- **Unfinished obligations and liveness:** which child tasks, timers, or in-flight requests *must* finish or drain before a scope exits, and whether the host knows it must stay awake to recover them.
- **Protocol behavior across time and upgrades:** deadlocks, retries, and waking up work paused on Tuesday under `v1` after deploying `v2` on Friday.
- **Module firewalls and independent intent:** stopping an agent editing one file from forging an approval owned by another, or quietly weakening a check to make CI pass.

An agent can satisfy strict TypeScript and a green unit-test suite while quietly violating all five.

## Mining forty years of PL — and where the ideas collide

Before inventing syntax, we mapped thirteen languages and runtimes (plus older landmarks like Haskell, Pony, Ada/SPARK, CompCert, and Session Types) by *which* of those five contracts each one enforces — and what still leaks out.

### Rust's accidental gift to formal verification

For forty years, verifying real imperative code (C, Java, TypeScript) ran straight into **heap aliasing**:

```text
a.x = 1;
b.x = 2;
// Is a.x still 1?
```

Without a global heap model and heavy separation logic, a prover cannot answer that question because `a` and `b` might point to the same memory. Rust's borrow checker banned aliased mutation (`&T` shared immutable, or `&mut T` exclusive mutable) to eliminate memory bugs — and accidentally broke that forty-year verification wall.

Exclusive `&mut` references give provers two huge gifts. First, in-place mutation becomes mathematically isomorphic to a pure functional state transition, which is how [Aeneas](https://aeneasverif.github.io/) translates mutable Rust into Lean 4 without a heap model. Second, frame conditions ("everything else stayed untouched") become free, which makes erased SMT contracts in [Verus](https://verus-lang.github.io/verus/guide/) practical on real systems code.

Where Rust stops short for durable control planes is linearity and effects. Rust's types are *affine*: they stop you using a resource twice, not *forgetting* it at zero times — so dropping a `Future` or child handle at `.await` compiles cleanly, leaving half-finished work behind. And Rust has no effect system, so any function can still read the wall clock or hit the network behind your back.

### The rest of the map

Different smaller traditions each solved one of the remaining pieces:

- **Strict linear types (Austral, Idris 2)** enforce exact-once consumption: if starting a child job returns a linear handle, the program will not compile until every branch — including errors, timeouts, and cancellations — explicitly settles or transfers it.
- **Module firewalls (OCaml / OxCaml)** use `.mli` signatures and abstract opaque types so only the validating module can construct an `ApprovalToken`, blocking any other file from forging one.
- **Static algebraic effects (Koka)** put clocks, I/O, and exceptions into the type signature, making pure logic genuinely pure and swapping real I/O for a deterministic fault simulator trivial.
- **Fault containment and live upgrades (Erlang/OTP, Unison)** tackle the operational reality static provers tend to ignore: machines die mid-flight, and suspended computations outlive the code version that started them.
- **Protocol modeling and proofs (TLA+, P, Reliable State Machines, Lean 4)** sit *one layer above* types. Types check local structural rules on every save. TLA+ checks global interleavings, deadlocks, and temporal liveness ("an interrupted payment eventually resolves") and can validate real runtime traces back against the spec. Microsoft's [Reliable State Machines](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.ECOOP.2019.18) pairs state transitions with a durable transactional inbox/outbox so crash recovery is handled once at the runtime boundary. Lean proves unbounded arithmetic and path bounds where finite model checking stops.

Two recent languages — [ETAS](https://arxiv.org/abs/2607.17780) (effect-typed agent policies with static action traces) and [Nulang](https://nulang.org/) (fusing supervised actors, Pony linear capabilities, algebraic effects, and durable persistence) — are already exploring nearby ground. Reading them early helped clarify what was genuinely open versus already tried.

### Four real collisions

A literal kitchen-sink fusion of Erlang, Rust, OCaml, Koka, Austral, TLA+, and Lean collapses under its own weight because their core bets pull against each other:

1. **Linearity vs. ergonomics.** Making *every* value strictly linear turns everyday code into ceremony. Keeping ordinary data plain and immutable while making only *protocol obligations* (`ChildHandle`, in-flight checks) linear looked like the narrow middle ground worth testing.
2. **Dependent types vs. human readability.** We actually sketched a dependent-type / Quantitative Type Theory redesign to bind approvals, amounts, and deadlines statically in the types. It produced signatures like `retry(1 p: P(Waiting(o, n, wake)), t: Instant, 0 due: wake <= t, 0 fresh: t < o.cutoff) -> Move(...)`. Staring at that made the verdict obvious: if a human cannot read it, a language built to understand agent code has already lost.
3. **Static proofs vs. live `v1 → v2` upgrades.** Provers excel inside one frozen version of a program; durable services suspend on `v1` and wake up days later on `v2` with old timers and in-flight replies still arriving.
4. **Proved pure core vs. effectful shell and distributed reality.** As Marc Brooker's [Part II post-mortem](https://www.brooker.co.za/blog/2026/12/08/incorrectness.html) and our Dafny experiment showed, proving the pure core still leaves timeouts, cancellation, error mapping, and `wake()` exposed unless you shrink the shell by generating the runner mechanically — and pretending a bank transfer looks like a local function call hides `UncertainCrash`.

## How we tested these bets (and what got thrown out)

One thing coding agents genuinely change for PL work is the cost of falsifying bad ideas. Instead of debating designs on paper for months, I used agents as a research lab: keeping a dated journal of dead ends, pitting a cold second agent (Codex) against drafts and compilers built by the first (Gemini) to hunt for flaws with deliberate mutations, and running every language bet against a strict control — idiomatic, exhaustive TypeScript on the **exact same** transactional SQLite runtime. If a disciplined library catches the same bugs at comparable edit cost, the rule is simple: keep the library and drop the language.

That adversarial loop killed bad assumptions fast — both before code existed (exposing crash windows between SQLite commits and outbound network calls, premature cancellation before child work drained, and retry caps that double-paid after an outage outlived a bank's idempotency window) and after tests were green (catching a linear-type leak hidden inside a pattern match and a TLA+ codegen bug where flipping `>=` to `<` produced a byte-identical model).

Out of that back-and-forth, four concrete architectural decisions settled what Gamma is today:

- **Standalone language, not a TypeScript DSL.** We seriously considered wrapping Gamma as an embedded library or macro layer inside TypeScript. The problem is structural: host-language hacks in TypeScript cannot forbid `Date.now()`, `fetch`, or dropped obligations cleanly. Gamma stays a small standalone language with typed TypeScript bindings and CI tooling, callable from an existing app or run as the main service.
- **Explicit crash physics, atomic outbox, and derived `wake()`.** Nothing runs continuously inside a Gamma machine. It is passive state paused in SQLite that wakes when an event or external reply arrives, commits the next state and outbound commands in one SQLite transaction, and goes back to sleep. Every external call declares a timeout and forces handling `TimedOut` and `UncertainCrash` (unless marked `readonly`), abandoning live work forces an explicit durable `Draining` state, and host `wake()` is derived mechanically from persisted state so it cannot drift from recovery logic.
- **State machines *and* sequential tasks over one core.** We compared explicit statecharts (clean for reactive multiplexers like batching writers and schedulers, verbose for multi-step workflows) against direct-style `await` (clean for sequential steps, awkward for overlapping events and live upgrades). Gamma supports both — `machine` for reactive protocols and `task` with named `await ... as Checkpoint` states for sequential work — lowering both through one decision representation and runtime.
- **Single-source compilation, with the policy kept outside.** One `.gamma` source compiles into executable TypeScript, a TLA+ model checked by TLC in CI (including validating real SQLite traces back against the model), and targeted Lean 4 obligations for arithmetic and path bounds. Crucially, safety invariants and liveness checks live in a separate owner-controlled policy file so an agent refactoring the implementation cannot silently weaken its own spec.

## What Gamma looks like in code

```text
program.gamma (types, pure functions, external calls, machine or task, migrations)
      │
      ├──► gamma check   (types, refinements, linear handles, sealed modules, upgrades)
      ├──► gamma build   ──► typed TypeScript + SQLite outbox runtime & derived wake()
      ├──► gamma tla     ──► TLA+ model + TLC in CI (safety, liveness, trace validation)
      └──► gamma lean    ──► Lean 4 checks (arithmetic & path bounds beyond finite TLC)
```

Here is the smallest complete runnable example from the repo — a payment worker that dies after a bank debit commits and before saving the receipt:

```gamma
module Payout
version 1

type Cents = Int where self > 0

external Bank {
  send pay(id: String, cents: Cents,
           timeout: Duration)
    -> Posted(String) | TimedOut | UncertainCrash
  send readonly lookup(id: String,
                       timeout: Duration)
    -> Found(String) | Missing | TimedOut
}

states v1 {
  Paying
  Checking
  terminal Paid(String)
  terminal NeedsReview
}

machine Payout(id: String, cents: Cents)
uses Bank {
  init() => {
    send Bank.pay(id, cents, timeout: 5s)
    enter Paying
  }

  state Paying {
    on Bank.pay::Posted(receipt) => {
      enter Paid(receipt)
    }
    on Bank.pay::{TimedOut | UncertainCrash} => {
      send Bank.lookup(id, timeout: 5s)
      enter Checking
    }
  }

  state Checking {
    on Bank.lookup::Found(receipt) => {
      enter Paid(receipt)
    }
    on Bank.lookup::{Missing | TimedOut} => {
      enter NeedsReview
    }
  }
}
```

Edit `Paying` so `UncertainCrash` blindly sends `Bank.pay` again instead of calling `Bank.lookup`, and the program still type-checks. A test that checks only whether the workflow finishes in `Paid` passes both versions — except one debits $42 and the other debits $84.

To catch that before it ships, the owner keeps a short policy separate from the implementation:

```gamma
contract {
  invariant no_blind_retry:
    always (
      (seen(Bank.pay::UncertainCrash)
       || seen(Bank.pay::TimedOut))
      ==> !pending(Bank.pay)
    )

  witness recovered:
    seen(Bank.pay::UncertainCrash)
    && seen(Bank.lookup::Found)
    && is_terminal
}
```

Both halves matter. The `invariant` tells TLC to reject any path that queues another `Bank.pay` after an uncertain result. The `witness` demands at least one reachable path that actually recovers a receipt after a crash — because a broken refactor that refuses every payment satisfies every safety invariant effortlessly.

## Early days, and where the models already broke

Five days in, Gamma compiles in milliseconds, runs TLC and Lean in CI, and has been tested across payments, a competing Git publisher, small apps agents wrote from the docs alone, and parts of Pi Durable. We are still nowhere near claiming that a standalone language beats a disciplined TypeScript or Rust library in day-to-day maintenance.

In fact, the sharpest results so far are two opposite ways our single-source verification failed once we put it under real experiments:

- **Changing the program without changing the model.** In a parallel-check payout workflow, changing one argument so our mock compliance service checked `1` while the bank paid `100` passed every test and generated a **byte-identical TLA+ model**, because our compiler had tracked *whether* compliance ran while discarding *what amount* it checked.
- **Changing the model without changing the program.** In a five-release pilot where fresh agents maintained the same app in Gamma and TypeScript, extracting a completely harmless one-line helper function broke the generated TLA+ model in all three Gamma runs — and on the fifth release, all three agents working on Gamma quietly bypassed Gamma and wrote the new feature in the TypeScript wrapper instead.

**Part 2** will walk through those controlled experiments in detail — the `1 vs. 100` attribution study, the five-release maintenance comparison against TypeScript, porting pieces of Pi Durable into Gamma, and the rabbit hole of verifying the verifier itself.

Right now, Gamma is mostly a research instrument for one stubborn question: when a coding agent tells you it refactored a stateful service without breaking anything, which parts of that claim belong in the type checker, which belong in a model checker or theorem prover, and which *must* stay completely independent of the compiler so a single bug cannot bless both the code and the check?

---

## References and companion repository

**Companion repository (`miguelbranco80/gamma`, pinned at [`5840f0e`](https://github.com/miguelbranco80/gamma/tree/5840f0e))**

- [README.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/README.md) · [FIRST_15_MINUTES.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/FIRST_15_MINUTES.md) · [QUICKSTART.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/QUICKSTART.md) — runnable crash-recovery demo, language guide, and CLI walkthrough.
- [02-studies/systems-and-languages.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/02-studies/systems-and-languages.md) · [02-studies/execution-models.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/02-studies/execution-models.md) — comparative map of 13 systems, 5 historical pillars, and 7 control-flow models.
- [03-designs/gamma-thesis.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/03-designs/gamma-thesis.md) · [03-designs/standalone-gamma.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/03-designs/standalone-gamma.md) · [03-designs/safe-changes.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/03-designs/safe-changes.md) — initial thesis, standalone decision, and mid-course reassessment.
- [04-bench/verification-results.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/04-bench/verification-results.md) · [04-bench/safety-attribution.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/04-bench/safety-attribution.md) · [04-bench/agent-maintenance.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/04-bench/agent-maintenance.md) — controlled experiments and negative results for Part 2.
- [journal/README.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/journal/README.md) · [ISSUES.md](https://github.com/miguelbranco80/gamma/blob/5840f0e/ISSUES.md) — chronological index of all 191 research notes and known open gaps.

**Prior posts and primary references**

- Earlier posts: [Draft: Testing How Far We Can Push Coding Models](/posts/draft-testing-how-far-we-can-push-coding-models/) · [Can LLM-Authored Durable Code Compete with Workflow Engines?](/posts/can-llm-authored-durable-code-compete-with-workflow-engines/) · [Verification-Oriented Systems Engineering with Coding Agents](/posts/verification-oriented-systems-engineering-with-coding-agents/) ([`sloppy-pi-proofs`](https://github.com/miguelbranco80/sloppy-pi-proofs)).
- Marc Brooker, [*Building Correct Systems Software*](https://www.brooker.co.za/blog/2026/11/30/correctness.html) (30 Nov 2026) and [*Correct Software II: What Went Wrong*](https://www.brooker.co.za/blog/2026/12/08/incorrectness.html) (8 Dec 2026).
- Joe Armstrong, [*Making reliable distributed systems in the presence of software errors*](https://erlang.org/download/armstrong_thesis_2003.pdf) (2003 PhD thesis) · Suvam Mukherjee et al., [*Reliable State Machines*](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.ECOOP.2019.18) (ECOOP 2019) · Sebastian Burckhardt et al., [*Durable Functions*](https://www.microsoft.com/en-us/research/publication/durable-functions-semantics-for-stateful-serverless/) (OOPSLA 2021).
- Leslie Lamport, [*Specifying Systems*](https://lamport.azurewebsites.net/tla/book.html) · A. Jesse Jiryu Davis, [*Conformance Checking at MongoDB*](https://www.mongodb.com/company/blog/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs) · George Necula, [*Translation Validation for an Optimizing Compiler*](https://people.eecs.berkeley.edu/~necula/Papers/tv_pldi00.pdf) (PLDI 2000).
- Languages and tools: [Verus](https://verus-lang.github.io/verus/guide/) · [Aeneas](https://aeneasverif.github.io/) · [OxCaml](https://oxcaml.org/) · [Koka](https://koka-lang.github.io/) · [Unison](https://www.unison-lang.org/docs/at-a-glance/) · [Austral](https://austral-lang.org/spec/spec.html) · [Idris 2](https://www.idris-lang.org/) · [Lean 4](https://lean-lang.org/theorem_proving_in_lean4/) · [Veil](https://veil.dev/) · [P Language](https://p-org.github.io/P/) · [ETAS](https://arxiv.org/abs/2607.17780) · [Nulang](https://nulang.org/).
