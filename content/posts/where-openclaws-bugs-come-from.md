---
date: '2026-11-27'
title: "Where OpenClaw's Bugs Come From"
draft: false
description: "Tracing 1,202 merged fixes in openclaw/openclaw back to the changes that caused them — where bugs concentrate, what tests and automated review miss, and why piling on more AI reviews still hits a wall."
---

> **AI authorship notice:** This post summarizes the study, scripts, and data in [`miguelbranco80/openclaw-bug-origins`](https://github.com/miguelbranco80/openclaw-bug-origins) (commit [`654afa2`](https://github.com/miguelbranco80/openclaw-bug-origins/tree/654afa2d6664a4f775bcac026cd6c008a01054b4)), which was executed and written up with AI coding agents under my direction. It is an informal, independent look at the public [`openclaw/openclaw`](https://github.com/openclaw/openclaw) repository between 10 September and 22 November 2026, and is not affiliated with the project. It judges changes, not people. Full tables, charts, methodology, and revisions live in [the repository README](https://github.com/miguelbranco80/openclaw-bug-origins#readme), [`PROTOCOL.md`](https://github.com/miguelbranco80/openclaw-bug-origins/blob/main/PROTOCOL.md), and [`CORRECTIONS.md`](https://github.com/miguelbranco80/openclaw-bug-origins/blob/main/CORRECTIONS.md).

Between 10 September and 22 November 2026, 39,210 commits and 35,826 pull requests landed on `openclaw/openclaw`’s `main` branch. Roughly half carried the title `fix`, and almost none were reviewed by a second person.

When a codebase moves that fast, it is easy to guess what causes the bugs: missing tests, rushed merges, overloaded maintainers, or outside contributors. To check those guesses against the actual git history, we drew a random sample of 1,202 merged fixes touching product code, had models trace each one back to what it repaired and which earlier change introduced the problem, and compared those bugs against every commit and pull request from the same ten-and-a-half-week window.

Two things came out clearly. First, you can tell beforehand which small slice of changes carries about half of the bugs, and shipping tests did not protect against them. Second, trying to catch those bugs before merge by piling on more AI reviews only got halfway there, and buried the real bugs under a pile of other findings.

## Background: how the repository produces its code

Before reading any bug rate, it helps to see how commits actually arrive on `main`, measured directly from git and GitHub with no model judgment involved.

The repository runs around the clock like a production line. The most active account committed on all 74 days of the period at a median of 290 commits a day, 2.3 minutes apart, pausing for more than six hours only twice. Across all pull requests, **88.8%** were merged by their own author, **1.0%** were reviewed by a second person before merge, and the median pull request stayed open 70 minutes.

Almost all of the traffic is upkeep rather than new features: 96.6% of commits are not titled `feat`. Roughly half are titled `fix`, and 47% of the busiest account's pull requests belong to eight long-running branch-prefix campaigns of 100 or more pull requests each (such as `perf-micro`, `solid2`, `deslop`, and `dbasync`), backed by standing agent instructions checked into `.agents/skills/`.

Only **14%** of the traced bugs (118 of 832) closed an issue filed by someone outside the project. Most fixes are the project going back over its own code rather than answering user reports. Note also that commits carry no agent attribution, so nothing here compares agent-written code against human-written code — it measures a high-velocity, mostly self-merged, bot-reviewed process.

## Where the bugs concentrate

We traced 832 bugs back to a causing change; 505 of those causing commits landed inside the 10 September to 22 November commit list where every change could be counted against the full baseline. Four patterns stood out.

**New code carries most of the bugs, and half were never regressions.** Changes that add at least one new code file account for 13.7% of commits and **69%** of the traced bugs (346 of 505) — 3.18 times the rate of edit-only changes even after holding size, kind of title, and landing time equal. Changes titled `feat` caused 123.7 bugs per 100 commits, compared with 18 for `fix` and 8.3 for everything else. Across all 832 traced bugs, 443 were new code that never worked from day one, against 389 regressions that broke working behavior (the second model we checked, Claude Opus 5.5, put that split even higher on November fixes at 105 against 51). Regression tests for old behavior cannot catch code that was wrong on arrival.

**Large changes carry more bugs per change, not per file.** A bug-causing change touched a median of 36 files against 4 for an ordinary commit, and commits over 100 files carried roughly 131 times the bugs per commit of 1-to-5-file commits. Divide by files changed, however, and the rate sits flat between 8.9 and 15.3 bugs per 1,000 files across every size bucket. Big changes carry more bugs because they put more surface area in flight at once, not because each file in them is sloppier.

**Three pre-merge warning signs isolate nearly half the bugs.** Three signals are visible before a pull request merges: the project's review bot (`ClawSweeper`) objected (`needs changes` or `blocked`), the pull request stayed open a day or more, or it touched more than 30 files.

| Changes with | Share of changes | Share of traced bugs | Later-fixed bugs per change |
|---|---:|---:|---:|
| Two or more signs | 6.8% | 48% | 1.28 |
| No sign | 63% | 19% | 0.05 |

**Shipping tests or screenshots did not mark safety.** Out of 505 traced bugs, **494** came from changes that also edited test files. The repository's instructions ask for a test with every fix, so tests arrive routinely without catching the bug the change carries. Likewise, among interface changes, pull requests with a screenshot or video carried 3.72 times the bugs at equal size and month — presumably because harder UI changes attract screenshots, not because screenshots hurt.

## What review caught — and what did not matter

The project relies on an automated review bot rather than a second human reviewer, and its behavior turned up the oddest result in the data.

Across 645 bug-causing changes the bot reviewed before merge, it named the actual bug in **21** (and raised a related concern without naming the failure in 82). Yet changes merged while the bot said `needs changes` or `blocked` — 20.8% of pull requests — carried **3.42 times** the bugs of changes it called `ready` at equal size and month, accounting for **63%** of traced bugs. In 346 of the 418 objected-and-merged cases, its open complaints were about something unrelated to the bug, such as missing proof. Its verdict marks risk reliably even when its comments point at the wrong thing, whether because messy changes trigger unrelated objections or because risky pull requests are more often pushed past an open review.

Several common intuitions failed to show up once we compared like with like:

- **Individual workload showed no effect.** The busiest account landed 54% of commits and had the same bug rate as everyone else: 17 bugs per 100 commits against 17.4 for all other authors combined. An author's busy days were no worse than their quiet ones. (At the repository level, changes landed on the project's busiest third of days did carry 1.73 times the bugs of its quietest third, and that held after adjusting for kind of work.)
- **Occasional contributors were safer.** Authors with 20 commits or fewer carried 0.47 times the bugs of the most active account.
- **Fast merges and direct commits looked safe mostly because they are routine.** Pull requests merged within an hour initially showed 0.28 times the bugs of those open a day or more, and straight-to-main commits showed 0.42 times the bugs of pull requests. Once size, landing time, and six kinds of work were held equal, both gaps shrank into ranges that include no difference.
- **Shared files carried more bugs, and outside reports waited longer.** Editing files that two or more other authors had changed in the prior two weeks carried 1.67 times the bugs. Outside-reported bugs came from the same kinds of causing change as internal fixes, but took a median of 35.2 days from cause to fix against 17.2 days for fixes with no outside report.

## Trying to catch the bugs beforehand

Knowing which 6.8% of pull requests carry half the bugs is only useful if looking harder at them actually finds the bugs before merge. We checked this two ways, and the outcome was mostly negative.

Inside the study, we ran a blind review on 30 smaller November bug-causing changes (at most 30 files) that the bot had already reviewed, giving models the repository at merge time with no hint. Two strong models (`gpt-6.2-sol` and `Claude Opus 5.5`) together named **10 of 30** known bugs (7 each, overlapping on 4), compared with 2 named by the bot at the time. Most of the other problems they flagged looked real — 17 were later fixed on `main` by someone else. More tellingly, **9 of the 30** bugs depended on how a browser, database, filesystem, or external tool behaves and could not be seen from reading the code at all. No model caught any of those nine.

Outside the formal study, I ran a hand-built test on 30 flagged risky changes (two or more warning signs, up to 150 files, user-visible bugs; 29 already reviewed by the bot) documented in [`one-off/looking-harder.md`](https://github.com/miguelbranco80/openclaw-bug-origins/blob/main/one-off/looking-harder.md). One plain AI review wrote down the known bug in **2 of 30**. Piling on roughly **25 reviews per change** — different prompts, a stronger model, second passes, and narrow checklists — got the pooled count up to **14 of 30**.

The catch was the pile: around **110 reported problems per pull request**. Those reports were mostly real (an agent checked 47 of them on built checkouts and 43 actually reproduced), just problems the project never fixed. Asking a model to pick the three findings per change most likely to hit a user did not separate later-fixed bugs from the rest (12% of its picks were later fixed, against 11% of the reports it passed over). Trying to build and exercise changes in a sandbox caught 0 of 6 by checking stated promises and 0 of 7 by comparing before and after.

## What we learned, and where the study stops

These numbers come from ten and a half weeks of one unusual repository, and every bug classification is a model's judgment in hindsight from diffs and pull request text — nothing in the main study was executed or confirmed with a failing test. We cross-checked the 300 November fixes with a second model from a different company (`Claude Opus 5.5` alongside `gpt-6.2-sol`). The two models disagreed sharply on what counts as a bug in the first place — calling 33% versus 11% of November `fix` commits non-bugs (8% across all 1,202 for `gpt-6.2-sol`) — yet where both traced a bug to a cause, they named the same commit in 108 of 130 cases, and the structural findings held across both periods.

Within those limits, a few practical points stand out (these are my reading of the data, not results proven by the study):

**Stop treating every change the same.** The unflagged 63% of pull requests carry 0.05 later-fixed bugs per change; slowing them down is unlikely to pay off. The flagged 6.8% carry 1.28 later-fixed bugs per change and are small enough to examine properly.

**Treat automated objections as a stop sign, even when the comment looks off-target.** A fifth of changes merged over `needs changes` or `blocked` and accounted for 63% of traced bugs. Requiring a second look before merging over a bot objection is the cheapest rule the data suggests.

**Do not confuse tests or extra diff reviews with a safety net.** Almost every buggy change arrived with tests, half the bugs were new code that never worked, a third of sampled bugs could not be seen by reading code at all, and 25 pooled AI reviews still missed half of the known bugs while producing a list too long for any maintainer to act on.

That leaves an open question. If you can already tell before merge which small slice of changes carries most of the bugs, and reading the diff harder still misses half of them, what actually catches them — tighter module boundaries, explicit specifications, or running changes against adversarial harnesses instead of adding another review prompt?

---

## References and companion repository

**Companion repository (`openclaw-bug-origins`)**

- [README.md](https://github.com/miguelbranco80/openclaw-bug-origins#readme) — all 25 findings, SVG charts, tables, and recomputation commands.
- [PROTOCOL.md](https://github.com/miguelbranco80/openclaw-bug-origins/blob/main/PROTOCOL.md) — full experimental setup, dataset schema, and reproduction pipeline.
- [CORRECTIONS.md](https://github.com/miguelbranco80/openclaw-bug-origins/blob/main/CORRECTIONS.md) — what changed between the November 300-fix release (`published-2026-11`) and the full 1,202-fix extension.
- [one-off/looking-harder.md](https://github.com/miguelbranco80/openclaw-bug-origins/blob/main/one-off/looking-harder.md) — the informal 30-change review and sandbox tests outside the main study.

**Related empirical software engineering studies cited in the report**

- J. Śliwerski, T. Zimmermann, A. Zeller, [*When Do Changes Induce Fixes?*](https://www.st.cs.uni-saarland.de/papers/msr2005/msr2005.pdf) (MSR 2005).
- K. Herzig, S. Just, A. Zeller, [*It's Not a Bug, It's a Feature: How Misclassification Impacts Bug Prediction*](https://www.st.cs.uni-saarland.de/publications/files/herzig-icse-2013.pdf) (ICSE 2013).
- A. Bacchelli, C. Bird, [*Expectations, Outcomes, and Challenges of Modern Code Review*](https://www.microsoft.com/en-us/research/?p=164195) (ICSE 2013).
- C. Sadowski, E. Söderberg, L. Church, M. Sipko, A. Bacchelli, [*Modern Code Review: A Case Study at Google*](https://research.google/pubs/pub47025/) (ICSE-SEIP 2018).
