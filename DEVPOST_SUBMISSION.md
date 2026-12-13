# C-Lens: What does a correct answer hide?

**ConstructEd 2026 · Understand and Diagnose**

Ask two beginners for the value of `7 / 3` in C. Both say `2`. One rounded to the nearest whole number. The other moved down to the next lower number. Which question would you ask each learner next?

## Educational Problem (30%)

An instructor who sees only `2` has little evidence about the rule a learner will use next. A CS1 student may bring familiar calculator habits into C. Someone coming from Python may expect the behavior of `//`, which rounds down. Both rules can produce the correct value here and fail on a closely related expression.

C-Lens gives the instructor a way to see the initial value, the learner’s reasoning and a second prediction side by side. The learner gets to test a rule before seeing the C result.

**Pre-survey prevalence**

[INSERT PRE-SURVEY PREVALENCE DATA, n = 20–30]

## Originality & Design (25%)

The first click locks a value. Only then does C-Lens ask “How did you decide?” The choices use the same conversational style, with the five listed rules shuffled once per session. **Other** stays last. A separate confidence question lets a learner acknowledge a guess without turning uncertainty into a rule.

The Level 1 **Value × Reason** matrix chooses a small change that separates the learner’s stated reasoning from C.

| Initial answer and reason | Next prediction | What the comparison reveals |
| --- | --- | --- |
| `2` by rounding to nearest | `8 / 3` | Rounding gives `3`. C gives `2`. |
| `2` by moving down | `-7 / 3` | A number line shows floor at `-3` and truncation toward zero at `-2`. |
| `3` by moving up | `8 / 3` | C gives `2` for both positive quotients. |
| `2.33` by keeping the fraction | `7 / 2` | Changing the first operand to `7.0` changes the result from `3` to `3.5`. |

A learner who chose `3` but said they dropped the fractional part sees that the rule would give `2`. They can revise or keep the mismatch and compare operand types. Guesses and open-ended reasons also take that comparison without receiving a misconception label. A consistent C answer and rule go straight to an unseen transfer item.

The design draws on Treagust’s two-tier diagnostic approach and Qian and Lehman’s review of introductory programming misconceptions. Python Tutor illustrates program execution, and SMoL Tutor explores misunderstandings of language behavior. C-Lens focuses on using an answer and a stated rule to select a second C expression whose prediction can be checked. The [literature and prior-art notes](README.md#prior-art--literature-grounding) give the sources.

## Prototype Quality & Architecture (25%)

The prototype runs entirely in the browser with Vite, React, TypeScript, Tailwind CSS and Lucide icons. The pure diagnostic engine is separate from the lesson data, React components and session storage. Vitest checks the 54 combinations of value, reason and confidence, along with shuffling, prediction alignment, retries, storage and export.

Level 1 adapts to the learner’s response. Levels 2 and 3 are **Interactive Counterexample Labs**. Both show the learner’s original prediction and require an interaction before transfer. Switching between assignment and equality updates memory, condition value and branch together. The array lab distinguishes forming a pointer before the array from dereferencing a one-past-the-end pointer. Each action halts the simulation.

In Judge mode, try both spotlight rules and select **Preview Sample Report**. Those previews leave the learner’s record untouched. The separate `?pilot=1` mode removes both previews. **Export Session JSON** downloads the current record and offers a copyable preview. Between learners, confirm **Reset Demo** to remove the saved record for the active mode. The next session is saved only after a learner changes the workspace. The app requests no account, name or student ID. Learners should leave identifying details out of written responses.

### AI Usage Disclosure

OpenAI Codex helped implement the supplied design, produce the interface and illustrations, write and run tests, and draft the documentation. The app uses deterministic rules and makes no calls to AI services. The sample learner is fictional. No survey or pilot findings are claimed.

## Evaluation & Future Roadmap (20%)

### 1. Pre-build prevalence check

For the planned sample of 20–30 CS1 learners, collect open-ended answers and explanations for `7 / 3` before showing any choices or examples. Code explanations separately from numerical correctness. Report the actual collection date and identify any responses collected after the build as a later baseline.

| Valid responses | Answered `2` | Answered `2` with a non-C rule | Unclear or missing reasoning |
| --- | --- | --- | --- |
| [TO BE FILLED AFTER PILOT TEST] | [X] | [Y] | [Z] |

### 2. Diagnostic accuracy

Use **Rule-to-Counterexample Alignment** as a consistency check. Among pilot records with a Boolean `counterexampleAlignedWithRule`, divide the number marked `true` by the total marked `true` or `false`. Count `null` separately. A matching prediction supports the hypothesized rule. Independent review of learner explanations is needed to check that interpretation.

| Scorable predictions | Aligned | Not aligned | N/A | Alignment rate |
| --- | --- | --- | --- | --- |
| [TO BE FILLED AFTER PILOT TEST] | [A] | [B] | [N] | [A / (A + B)] |

### 3. Same-cohort post-lab transfer

Of the [X] learners who answered `2` on `7 / 3` using a non-C rule, [Y] answered `-19 / 5` correctly on their first post-lab attempt.

Define this cohort using Level 1 records with `initialAnswer = "2"` and `routeClassification = "consistent_misconception"` in pilot mode. Count `post_lab_first_try` in the numerator. Keep the whole cohort in the denominator, including `solved_after_retry`, `attempted_unsolved` and `not_started` outcomes.

The individual report answers a separate question. **Post-Lab First-Try Transfer** counts first-try successes across levels where the learner submitted at least one transfer answer after a lab. It includes unfinished attempts (`attempted_unsolved`) and excludes levels without a submission (`not_started`). Level 1 direct transfers (`none_go_transfer`) are excluded from both counts. Their first-try success appears as **Direct First Try** and retains the `post_lab_first_try` outcome in the export.

| Cohort size | First try | Solved after retry | Attempted, unsolved | No attempt | First-try rate |
| --- | --- | --- | --- | --- | --- |
| [TO BE FILLED AFTER PILOT TEST] | [Y] | [R] | [U] | [M] | [Y / X] |

Review each learner’s optional `explanationText` independently of the selected value.

| Score | Explanation rubric | Count |
| --- | --- | --- |
| 0 | Missing, wrong or circular explanation. | [TO BE FILLED AFTER PILOT TEST] |
| 1 | Mentions dropping decimals but omits the operand types or the direction for a negative quotient. | [TO BE FILLED AFTER PILOT TEST] |
| 2 | Explains that `int / int` truncates toward zero, so `-3.8 → -3`. | [TO BE FILLED AFTER PILOT TEST] |

### 4. One learner–system mismatch

Review a case where the learner’s own explanation challenges the selected route. Document the evidence and how it changed the prototype.

| Learner’s explanation and prediction | System route and expected prediction | Where they diverged | Revision and retest result |
| --- | --- | --- | --- |
| [TO BE FILLED AFTER PILOT TEST] | [Route] | [Observed discrepancy] | [Change and outcome] |

### Next steps

The current transfer task measures immediate use of a rule. Long-term retention requires a delayed check. A one-week follow-up would use a new, structurally similar question before showing feedback. Further pilots could explore C misconceptions about remainders with negative operands and conversions between signed and unsigned types.
