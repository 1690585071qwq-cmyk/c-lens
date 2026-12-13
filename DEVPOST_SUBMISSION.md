# C-Lens: What does a correct answer hide?

**ConstructEd 2026 · Understand and Diagnose**

[Try the Judge demo](https://1690585071qwq-cmyk.github.io/c-lens/) · [Watch the demo on YouTube (1:28)](https://youtu.be/BRkLccQVcHk) · [Chinese pilot mode](https://1690585071qwq-cmyk.github.io/c-lens/?pilot=1&lang=zh)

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

A learner who chose `3` but said they dropped the fractional part sees that the rule would give `2`. They can revise or keep the mismatch and compare operand types. Guesses and open-ended reasons also take that comparison without receiving a misconception label. A consistent C answer and rule go straight to transfer.

**Why ask for two answers?** A positive quotient alone lets rounding down pass. A negative quotient alone lets rounding up pass. Version 1.1 pairs `14 / 5` with `-17 / 4`. Rounding to nearest or up gives `3` on the first item. Rounding down gives `-5` on the second. Keeping fractions gives `2.8` and `-4.25`. Only truncation toward zero gives `2` and `-4` among these five rules applied consistently. The learner must get both right in one submission.

The design draws on Treagust’s two-tier diagnostic approach and Qian and Lehman’s review of introductory programming misconceptions. [Python Tutor](https://pythontutor.com/c.html) illustrates program execution. See the [literature and prior-art notes](README.md#prior-art--literature-grounding).

[Lu and Krishnamurthi (OOPSLA 2024)](https://cs.brown.edu/people/sk/Publications/Papers/Published/lk-smol-tutor/paper.pdf) describe how [SMoL Tutor](https://smol-tutor.xyz/) teaches scope, mutation and closures across languages. Their study used Lisp-style SMoL implemented in Racket. An incorrect multiple-choice prediction can trigger an explanation that refutes the associated misconception and a follow-up question. The companion [Stacker](https://smol-tutor.xyz/stacker/) lets learners trace execution.

C-Lens asks for a reason and confidence even when the value is correct. For `7 / 3 = 2`, the learner’s reasoning can lead to `8 / 3` or `-7 / 3` in standard C11 syntax. The instructor can then check whether the learner’s next prediction follows the stated rule.

## Prototype Quality & Architecture (25%)

The prototype runs entirely in the browser with Vite, React, TypeScript, Tailwind CSS and Lucide icons. The diagnostic engine is separate from the lesson data, React components and session storage.

Level 1 adapts to the learner’s response. Levels 2 and 3 are **Interactive Counterexample Labs**. Both show the original prediction. Level 2 requires inspecting both `if (a == 5)` and `if (a = 0)`. Both take the `else` branch, but only the assignment changes `a`. In Level 3, learners must select at least one boundary. They can then compare `arr[-1]` and `arr[5]` without resetting. Writes stay disabled until reset.

In Judge mode, try both spotlight rules and select **Preview Sample Report**. Those previews leave the learner’s record untouched. The separate `?pilot=1` mode removes both previews. **EN / 中文** switches languages while preserving progress. Between learners, confirm **Reset Demo** to clear the active mode’s saved record.

**Export Session JSON** opens a preview with explicit download and copy controls. Schema 1.1 keeps the first revised mismatch in `initialMismatchSnapshot`, each submitted answer or pair in `transferHistory`, and the conditions or indices explored in `labVisitedStates`. Answer values and diagnostic IDs stay consistent across languages. The app requests no account, name or student ID. Learners should leave identifying details out of written responses.

### Automated QA

**171/171 Vitest tests passed**, including all 54 Level 1 combinations of answer, reason and confidence. The suite checks paired transfer, baseline exclusions, lab requirements, migration from 1.0 and the bilingual JSON export flow.

A separate adversarial browser check used **five simulated personas** in isolated headless Microsoft Edge sessions driven by Playwright at 1280×720 and 390×844. The checks identified eight P0/P1 issues and verified the fixes. The final browser pass reported no console errors or failed network requests.

- We varied correct-option positions and balanced choice lengths to reduce unintended clues.
- A transfer with at least one attempt and no correct answer exports as `attempted_unsolved`. Eligible unfinished attempts stay in the remediation denominator.
- We clarified how C handles integer division, array pointer boundaries and assignment in conditions under [C11 §§6.5.5, 6.5.6 and 6.5.16](README.md#c-semantics).

### AI Usage Disclosure

OpenAI Codex helped implement the supplied design, produce the interface and illustrations, write and run tests, and draft the documentation. The app uses deterministic rules and makes no calls to AI services. The Judge previews use fictional examples. Only the two human pilot sessions contribute to the results below.

## Evaluation & Future Roadmap (20%)

### Small-scale pilot validation (n = 2)

Two learners used Simplified Chinese pilot mode (`?pilot=1&lang=zh`). Their [P1](pilot-data/p1-pilot-zh.json) and [P2](pilot-data/p2-pilot-zh.json) exports come from **schema 1.0**, with a single Level 1 transfer item, `-19 / 5`. The sessions illustrate two routes from the same initial answer. They cannot establish prevalence or retention.

**P1 · Novice.** P1 chose `2` for `7 / 3`, selected `floor` and reported `somewhat_sure`. On `-7 / 3`, P1 predicted `-3`. That prediction followed the stated rule exactly. The number line showed why C gives `-2`. On the new expression `-19 / 5`, P1 chose the correct `-3` on the first attempt.

**P2 · Experienced C learner.** P2 chose `2` with `truncate` and `certain`. C-Lens skipped the counterexample (`none_go_transfer`). P2 answered `-19 / 5` correctly on the first attempt. This checked that a learner already using the C rule could proceed directly.

| Lab | P1’s initial response | P2’s initial response | Transfer result |
| --- | --- | --- | --- |
| Assignment · `if (a = 5)` | `No match, a = 1` with `compare`, `guessing` | `Match, a = 5` with `store`, `certain` | Both got `if (x = -2)` right on the first try after the lab. |
| Array bounds · `arr[5] = 99` | `Grows the array to hold 6 elements` with `checked`, `guessing` | Undefined behavior with `outside`, `certain` | Both identified the out-of-bounds access at `scores[4]` on the first try after the lab. |

### What the counts mean

| Level 1 measure | Observed | How we counted |
| --- | --- | --- |
| Correct value with a non-C rule | **1/2** | P1 chose `floor`. P2 chose `truncate`. |
| Rule-Prediction Alignment | **1/1 (100%)** | P1’s prediction matched `floor` (`counterexampleAlignedWithRule = true`). P2 had no counterexample and was excluded. |
| Same-cohort first-try transfer on the 1.0 item | **1/1 (100%)** | Only P1 answered `2` with a non-C rule. P1 solved `-19 / 5` on the first try. |

Alignment checks whether the stated rule predicts the next answer. Establishing diagnostic accuracy would require an independent assessment of the learner’s reasoning.

### How the pilot changed the prototype

The earlier report counted P2’s correct assignment and array responses alongside remediation attempts. Under 1.1, a correct initial answer with the matching reason and **Certain** confidence on either level establishes a correct baseline. A first-try transfer success there displays **Baseline Correct**.

The **Post-Lab Remediation First-Try** metric counts first-try successes out of eligible levels attempted, including unfinished attempts. It excludes direct and baseline-correct levels. Reclassifying the same historical outcomes gives P1 **3/3 Post-Lab Remediation First-Try** and P2 **1/1 Direct First Try** plus **2/2 Baseline Correct**. P2 had no eligible remediation attempts.

The old negative item let both truncation and rounding up produce `-3`. This motivated the new pair. Neither participant took it. The archived traces also lack visit histories, so we cannot tell whether either learner inspected both conditions or tried an array boundary. Version 1.1 requires those interactions and records them. [Archive notes](pilot-data/README.md) explain what migration preserves.

**Both learners skipped every optional explanation.** That left written evidence for 0/2 learners. Each blank scores 0 for missing evidence. P1’s prediction that the array grows conflicted with the selected reason `checked`, which predicts a safe stop. P1 reported guessing. An explanation could help an instructor interpret this pairing.

### Planned classroom study and criteria for rejecting claims

We will invite **20–30 CS1 learners** to explain each transfer choice briefly and track response rates. A human reviewer will score the explanations separately from answer accuracy.

| Level | 0 points | 1 point | 2 points |
| --- | --- | --- | --- |
| Integer division | Missing, incorrect or circular | Mentions dropping the fraction but omits the operand types or direction for negatives | Explains that `int / int` truncates toward zero, so `2.8 → 2` and `-4.25 → -4` |
| Assignment | Missing, incorrect or circular | Explains either the stored value or the branch | Explains that `x = -2` stores `-2` and yields a nonzero value, so the `if` branch runs |
| Array bounds | Missing, incorrect or circular | Identifies the invalid index but omits the access or fix | Explains that `i <= 4` reaches `scores[4]`, where `+=` attempts an out-of-bounds read and write, and that `i < 4` avoids it |

We set the following thresholds before the planned study. The subgroup consists of learners who answer `2` on `7 / 3` with `routeClassification = "consistent_misconception"`. If fewer than five have a scorable counterexample prediction, the subgroup findings will be **inconclusive**. Otherwise we will reject each claim for this study if its rate falls below its threshold.

| Claim to test | Planned minimum | How we will measure it |
| --- | ---: | --- |
| The stated rule predicts the next answer | 80% | Aligned predictions among subgroup members with a Boolean alignment result |
| Learners apply the rule immediately | 70% | Both parts correct on the first submission, across the full subgroup |
| Learners apply the rule after one week | 60% | Both parts of an unseen positive and negative pair correct before feedback, across the same original subgroup |

For both transfer rates, missing submissions count as no demonstrated success. We will report follow-up participation and attrition explicitly. These are planned decision criteria. The two earlier sessions do not test them.
