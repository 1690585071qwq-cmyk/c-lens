# C-Lens: What does a correct answer hide?

**ConstructEd 2026 · Understand and Diagnose**

[Try the Judge demo](https://1690585071qwq-cmyk.github.io/c-lens/) · [Chinese pilot mode](https://1690585071qwq-cmyk.github.io/c-lens/?pilot=1&lang=zh)

Both learners in our mini-pilot answered `2` for `7 / 3` in C. One rounded down. The other dropped the fractional part. Those rules give different answers for `-7 / 3`. How could an instructor tell which learner needed a follow-up?

## Educational Problem (30%)

A value-only quiz gives both learners full credit. A CS1 student might round to the nearest integer or expect the behavior of Python’s `//`, which rounds down. Both rules give `2` here. Rounding to nearest fails on `8 / 3`. Rounding down fails on `-7 / 3`.

C-Lens gives the instructor a way to see the initial value, the learner’s reasoning and a second prediction side by side. The learner gets to test a rule before seeing the C result.

## Originality & Design (25%)

The learner locks a value before C-Lens asks “How did you decide?” The choices use the same conversational style, with the five listed rules shuffled once per session. **Other** stays last. A separate confidence question lets a learner acknowledge a guess without turning uncertainty into a rule.

The Level 1 **Value × Reason** matrix selects a small change that makes the learner’s rule and C give different results.

| Initial answer and reason | Next prediction | What the comparison reveals |
| --- | --- | --- |
| `2` by rounding to nearest | `8 / 3` | Rounding gives `3`. C gives `2`. |
| `2` by moving down | `-7 / 3` | A number line shows floor at `-3` and truncation toward zero at `-2`. |
| `3` by moving up | `8 / 3` | C gives `2` for both positive quotients. |
| `2.33` by keeping the fraction | `7 / 2` | Changing the first operand to `7.0` changes the result from `3` to `3.5`. |

A learner who chose `3` but said they dropped the fractional part sees that the rule would give `2`. They can revise or keep the mismatch and compare operand types. Guesses and open-ended reasons also take that comparison without receiving a misconception label. A consistent C answer and rule go straight to an unseen transfer item.

The design draws on Treagust’s two-tier diagnostic approach and Qian and Lehman’s review of introductory programming misconceptions. [Python Tutor](https://pythontutor.com/c.html) illustrates program execution. See the [literature and prior-art notes](README.md#prior-art--literature-grounding).

[Lu and Krishnamurthi (OOPSLA 2024)](https://cs.brown.edu/people/sk/Publications/Papers/Published/lk-smol-tutor/paper.pdf) describe how [SMoL Tutor](https://smol-tutor.xyz/) teaches scope, mutation and closures across languages. Their study used Lisp-style SMoL implemented in Racket. An incorrect multiple-choice prediction can trigger an explanation that refutes the associated misconception and a follow-up question. The companion [Stacker](https://smol-tutor.xyz/stacker/) lets learners trace execution.

C-Lens asks for a reason and confidence even when the value is correct. For `7 / 3 = 2`, the learner’s reasoning can lead to `8 / 3` or `-7 / 3` in standard C11 syntax. The instructor can then check whether the learner’s next prediction follows the stated rule.

## Prototype Quality & Architecture (25%)

The prototype runs entirely in the browser with Vite, React, TypeScript, Tailwind CSS and Lucide icons. The diagnostic engine is separate from the lesson data, React components and session storage.

Level 1 adapts to the learner’s response. Levels 2 and 3 are **Interactive Counterexample Labs**. Both show the learner’s original prediction and require an interaction before transfer. Switching between assignment and equality updates memory, condition value and branch together. The array lab distinguishes forming a pointer before the array from dereferencing a one-past-the-end pointer. Each action halts the simulation.

In Judge mode, try both spotlight rules and select **Preview Sample Report**. Those previews leave the learner’s record untouched. The separate `?pilot=1` mode removes both previews. **EN / 中文** switches languages while preserving progress. **Export Session JSON** records the locale and keeps the same answer values and diagnostic IDs in both languages. Between learners, confirm **Reset Demo** to clear the active mode’s saved record. The app requests no account, name or student ID. Learners should leave identifying details out of written responses.

### Automated QA

**135/135 Vitest tests passed.** The suite covers all 54 Level 1 combinations of answer, reason and confidence, plus shuffling, prediction alignment, retries, storage, localization and JSON export.

A separate adversarial browser check used **five simulated personas** in isolated headless Microsoft Edge sessions driven by Playwright at 1280×720 and 390×844. The checks identified eight P0/P1 issues and verified the fixes. The final browser pass reported no console errors or failed network requests.

- We varied correct-option positions and balanced choice lengths to reduce unintended clues.
- A transfer with at least one attempt and no correct answer now exports as `attempted_unsolved`. If the learner took the lab, the item stays in the post-lab denominator.
- We clarified how C handles integer division, array pointer boundaries and assignment in conditions under [C11 §§6.5.5, 6.5.6 and 6.5.16](README.md#c-semantics).

### AI Usage Disclosure

OpenAI Codex helped implement the supplied design, produce the interface and illustrations, write and run tests, and draft the documentation. The app uses deterministic rules and makes no calls to AI services. The Judge previews use fictional examples. Only the two human pilot sessions contribute to the results below.

## Evaluation & Future Roadmap (20%)

### Small-scale pilot validation (n = 2)

Two learners used Simplified Chinese pilot mode (`?pilot=1&lang=zh`). The following results summarize their anonymized JSON exports. The pilot tested whether the app could distinguish two routes from the same initial answer. Two sessions cannot establish how common a misconception is or whether a learner retained a correction.

**P1 · Novice.** P1 chose `2` for `7 / 3`, selected `floor` and reported `somewhat_sure`. On `-7 / 3`, P1 predicted `-3`. That prediction followed the stated rule exactly. The number line showed why C gives `-2`. On the new expression `-19 / 5`, P1 chose the correct `-3` on the first attempt.

**P2 · Experienced C learner.** P2 chose `2` with `truncate` and `certain`. C-Lens skipped the counterexample (`none_go_transfer`). P2 answered `-19 / 5` correctly on the first attempt. This checked that a learner already using the C rule could proceed directly.

| Lab | P1’s initial response | P2’s initial response | Transfer result |
| --- | --- | --- | --- |
| Assignment · `if (a = 5)` | `No match, a = 1` with `compare`, `guessing` | Correct, `certain` | Both got `if (x = -2)` right on the first try after the lab. |
| Array bounds · `arr[5] = 99` | `Grows the array to hold 6 elements` with `checked`, `guessing` | Correct, `certain` | Both identified the out-of-bounds access at `scores[4]` on the first try after the lab. |

### What the counts mean

| Level 1 measure | Observed | How we counted |
| --- | --- | --- |
| Correct value with a non-C rule | **1/2** | P1 chose `floor`. P2 chose `truncate`. |
| Rule-Prediction Alignment | **1/1 (100%)** | P1’s prediction matched `floor` (`counterexampleAlignedWithRule = true`). P2 had no counterexample and was excluded. |
| Same-cohort Post-Lab First-Try Transfer | **1/1 (100%)** | Only P1 answered `2` with a non-C rule. P1 solved `-19 / 5` on the first try. |

Alignment checks whether the stated rule predicts the next answer. Establishing diagnostic accuracy would require an independent assessment of the learner’s reasoning. For same-cohort transfer, we count everyone with `initialAnswer = "2"` and `routeClassification = "consistent_misconception"`, including anyone who retries, stops or skips transfer.

Across all three levels, P1 had **3/3 Post-Lab First Try**. P2 had **2/2 Post-Lab First Try** and **1/1 Direct First Try**. The individual report includes unfinished post-lab attempts and excludes unattempted items and direct transfers. A direct first-try success exports as `post_lab_first_try` paired with `none_go_transfer`.

### What we will change

**Both learners (2/2) skipped the optional one-sentence explanation on all three levels.** That left written evidence for **0/2 learners**. Each scored 0 out of 2 on the Level 1 rubric for a blank response. A partial rule earns 1 point. A full explanation earns 2 by connecting the two `int` operands to truncation toward zero, which turns `-3.8` into `-3`. The correct selections alone cannot tell us how either learner reached the transfer answer.

P1’s array answer illustrates the gap. Predicting that the array grows conflicts with the selected reason `checked`, which says C would stop the write safely. P1 marked the choice as a guess. A short explanation could help an instructor interpret that pairing.

In the next classroom pilot, we will prompt **20–30 CS1 learners** for a short phrase explaining their choice and track how many respond. One week later, learners will try a new, structurally similar item before receiving feedback so we can compare immediate transfer with retention.
