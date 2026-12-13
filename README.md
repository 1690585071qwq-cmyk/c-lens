# C-Lens: What does a correct answer hide?

ConstructEd 2026 · Understand and Diagnose

[Live demo · Judge view](https://1690585071qwq-cmyk.github.io/c-lens/) · [Pilot mode](https://1690585071qwq-cmyk.github.io/c-lens/?pilot=1) · [中文试测](https://1690585071qwq-cmyk.github.io/c-lens/?pilot=1&lang=zh) · [Watch the demo on YouTube (1:28)](https://youtu.be/BRkLccQVcHk)

In the Judge demo, two fictional learners predict that `7 / 3` gives `2` in C. One rounds to the nearest whole number. The other moves down to the next lower number. Both get credit on a value-only quiz. Change the numerator to `8` and rounding breaks. Change the sign to `-7` and moving down breaks.

C-Lens asks learners to predict a value, explain their reasoning and try a second problem before seeing the comparison. The follow-up helps an instructor test a hypothesis about the learner’s rule.

## Try the demo

English is the default. Use **EN / 中文** to switch languages without losing your answers or changing the order of the choices. The toggle updates the URL so you can reload or share either language. Append `?lang=zh` for [the Simplified Chinese Judge view](https://1690585071qwq-cmyk.github.io/c-lens/?lang=zh) or `?pilot=1&lang=zh` for a Chinese learner session.

1. Open the default **Judge** view. Select Learner A and Learner B in the spotlight to see how the same answer leads to different comparisons. Both previews leave the session untouched.
2. In Level 1, choose `2`, select **Lock In Prediction**, then choose “I rounded to the nearest whole number.” and **Certain**. Predict `3` for `8 / 3` and reveal the result.
3. Predict both `14 / 5` and `-17 / 4`, optionally explain your rule, then select **Check Answers**. Open **Diagnostic Report** to see your prediction, alignment, attempts and explanation together.
4. **Preview Sample Report** opens a fictional three-level example. It leaves the current session and its export unchanged.

For a learner session, open the app with **`?pilot=1`** appended to its URL. Pilot mode omits the spotlight and sample report. The two modes save progress separately in the same browser. Between learners, export any session you want to keep, then confirm **Reset Demo**. Reset removes only the current mode’s saved record. The app writes to storage when the learner changes the workspace. Opening the app, viewing a preview and resetting leave an empty session unsaved.

## Three levels

| Level | Design | What the learner does |
| --- | --- | --- |
| 1 · Integer Division | **Adaptive Rule-Diagnostic Module** | Locks a value, picks a reason and confidence, then gets a comparison chosen by the routing matrix or goes directly to transfer. |
| 2 · Assignment vs. Equality | **Interactive Counterexample Lab** | Switches among `if (a = 5)`, `if (a == 5)` and `if (a = 0)` to trace the stored value, condition and branch. |
| 3 · Array Bounds | **Interactive Counterexample Lab** | Tries safe writes to five valid cells and compares the two boundary warnings. |

The **Interactive Counterexample Labs** record reasoning and confidence and show each learner their locked prediction. Everyone sees the same lab for that level.

- **Level 2** starts at `if (a = 5)`. Inspect both `if (a == 5)` and `if (a = 0)` to unlock transfer. Indicators show which conditions you have visited.
- **Level 3** requires a click on `arr[-1]` or `arr[5]`. Either boundary halts writes. You can select the opposite boundary to compare warnings immediately. **Reset Array** re-enables the five valid cells.

### Level 1 · Value × Reason

The first question asks for a number before displaying the reasons. The five rule choices use everyday language and shuffle once per session. **Other** stays last and accepts a written explanation. Confidence is a separate choice.

The matrix uses the first matching row. For the last six rows, the learner chose **Somewhat sure** or **Certain**.

| Answer to `7 / 3` | Stated reason | Route | Prediction implied by the rule |
| --- | --- | --- | --- |
| Any | Other, at any confidence | Unclassified, compare `7 / 2` and `7.0 / 2` | N/A |
| Any | Any listed rule with Guessing | Low confidence, same comparison | N/A |
| `2` | Drop the fractional part | Consistent C rule, direct to transfer | N/A |
| `2` | Round to nearest | Predict `8 / 3` | `3` |
| `2` | Move down | Predict `-7 / 3` | `-3` |
| `3` | Move up | Predict `8 / 3`, then compare both positive quotients | `3` |
| `2.33` | Keep the fraction | Predict `7 / 2`, then compare operand types | `3.5` |
| Any other pair | Answer and rule disagree | Clarify, then revise or keep and compare operand types | N/A |

For a mismatch, C-Lens shows the value implied by the selected rule. Dropping, rounding and moving down predict `2`, moving up predicts `3`, and keeping the fraction maps to the approximate option `2.33`. **Revise Answer / Reason** starts the prediction step again with the same reason order. **Keep It & Continue** records `mismatchClarified: true` and shows **Mismatch kept** in the report.

### Why Level 1 checks two signs

For a positive quotient, truncation agrees with rounding down. For a negative quotient, it agrees with rounding up. The old single item, `-19 / 5`, gave `-3` under both truncation and rounding up. Version 1.1 asks for two answers together. Both must be correct in the same submission.

| Rule applied consistently | `14 / 5` | `-17 / 4` |
| --- | ---: | ---: |
| Truncate toward zero | **2** | **-4** |
| Round to nearest | 3 | -4 |
| Floor | 2 | -5 |
| Ceiling | 3 | -4 |
| Keep the fraction | 2.8 | -4.25 |

Among these five rules, only truncation gives the correct pair. A learner could still guess or switch rules, so the explanation helps interpret the result.

### Reading a report

- **Levels Completed** counts levels with a correct transfer response.
- **Rule-Prediction Alignment** compares the learner’s first counterexample prediction with the prediction implied by a consistent non-C rule. An aligned prediction can be wrong in C. N/A means the app has no scorable pair. Alignment alone cannot establish what the learner believed.
- **Post-Lab Remediation First-Try** counts first-attempt successes among eligible levels with a transfer attempt. Each level counts once, including an unsolved attempt. The calculation excludes direct Level 1 transfers and Levels 2–3 with a correct initial answer, matching reason and **Certain** confidence. If no attempts qualify, the report shows **N/A**.
- **Direct First Try** marks first-try success on the Level 1 route that skips the lab (`none_go_transfer`). **Baseline Correct** marks first-try success after a Level 2 or 3 lab when the initial response already met all three criteria. In Level 2 that means `Match, a = 5` with `store`. In Level 3 it means `Undefined behavior (no guaranteed outcome)` with `outside`. Both labels count toward completion.
- The one-sentence explanation is optional. The app trims surrounding whitespace and leaves scoring to a human reviewer. These items measure immediate transfer. Delayed testing is needed to assess retention.

### Session data

**Export Session JSON** opens a preview. Select **Download JSON** to save `c-lens-session-<timestamp>.json` or **Copy JSON** to copy the record. **Copied!** confirms success. If clipboard access fails, copy the selected text manually.

The [session record](src/types/diagnostic.ts) includes mode, locale at export, start time, locked predictions, reasons, confidence, attempt counts, outcomes and explanations. Level 1 adds classification, clarification, counterexample and alignment. Answer values and diagnostic IDs are identical across languages. Learner text stays in its original language.

The current export uses `schemaVersion: "1.1"` and adds three ways to review the learner’s path.

| Field | Evidence preserved |
| --- | --- |
| `level1.initialMismatchSnapshot` | The original answer, reason ID, confidence and value implied by the rule when a learner revises a mismatch. |
| `transferHistory` on each level | Submitted selections in order. Each Level 1 submission stores a pair such as `2 \| -4`. |
| `labVisitedStates` on Levels 2 and 3 | Conditions inspected, such as `equal5` and `assign0`, or indices tried, such as `arr[2]` and `arr[5]`. |

When the app restores a 1.0 workspace, it preserves recorded outcomes and starts histories and visit lists empty. Earlier clicks and selections cannot be reconstructed.

| `transferOutcome` | Meaning | Report label |
| --- | --- | --- |
| `not_started` | No transfer answer submitted | Not started |
| `attempted_unsolved` | At least one submission, none correct yet | In progress |
| `post_lab_first_try` | Correct on submission one | Post-Lab First Try, Direct First Try or Baseline Correct, depending on the initial response and route |
| `solved_after_retry` | Correct after an earlier miss | Solved After Retry |

The app runs in the browser without an account, backend, analytics or external API calls. It saves the record, active level, step and reason order in `localStorage`. If storage is blocked, the current session continues in memory. Export before closing the tab. No name or student ID is requested. Free text is preserved, so ask learners to omit personal details and review exports before sharing.

## Mini-pilot results (n = 2)

Both participants used Chinese pilot mode and answered `2` for `7 / 3`. Their [archived exports](pilot-data/README.md) use schema 1.0, which had one Level 1 transfer question.

| Learner | Stated rule | Follow-up | First attempt at `-19 / 5` |
| --- | --- | --- | --- |
| [P1 · Novice](pilot-data/p1-pilot-zh.json) | Round down (`floor`) | Predicted `-3` for `-7 / 3`, consistent with that rule. The number line showed C’s result of `-2`. | Correct (`-3`) after the lab |
| [P2 · Experienced C learner](pilot-data/p2-pilot-zh.json) | Drop the fractional part (`truncate`) | Skipped the lab and went directly to transfer. | Correct (`-3`) on the direct route |

Applying the 1.1 reporting rules to those same outcomes gives P1 **3/3 Post-Lab Remediation First-Try** and P2 **1/1 Direct First Try** plus **2/2 Baseline Correct**. P2 had no remediation attempts. Neither learner took the paired check. The old records cannot establish which lab states they visited. Both skipped the optional explanations.

## Future roadmap

In the [planned study with 20–30 CS1 learners](DEVPOST_SUBMISSION.md#planned-classroom-study-and-criteria-for-rejecting-claims), a reviewer will score explanations separately from answers. Missing, incorrect or circular explanations score 0.

| Level | 1 point | 2 points |
| --- | --- | --- |
| Assignment | Explains the stored value or the branch | Connects storing `-2` to the nonzero condition and the `if` branch |
| Array bounds | Identifies the invalid index | Explains how `<= 4` makes `+=` read and write outside the array at `scores[4]` and why `< 4` fixes it |

For learners who answer `2` using a consistent non-C rule, we propose rejecting each claim if its result falls below **80%** rule-prediction alignment, **70%** first-try success on the pair or **60%** success on an unseen pair a week later, respectively. Fewer than five scorable predictions would make the findings inconclusive. Missing transfer submissions count as no demonstrated success.

## Run locally

Use Node.js 22.12+ or Node.js 24 with npm. Run these commands from the directory containing `package.json`.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The following commands verify the code and start a local preview of the production bundle.

```sh
npm test
npx tsc --noEmit
npm run build
npm run preview
```

Vite bundles React, TypeScript, Tailwind CSS, Lucide icons and locally served fonts. The [pure routing engine](src/engine/divisionDiagnosis.ts) is separate from the [workspace transitions](src/engine/workspace.ts), [question data](src/data/levels.ts) and [lab components](src/components/labs). The 171 Vitest tests cover all 54 Level 1 answer, reason and confidence combinations, the paired transfer rules, lab requirements, report exclusions, session migration, localization and JSON export.

## Static deployment

- **[Vercel](https://vercel.com/docs/frameworks/frontend/vite)** — Import the repository and set the root directory to the folder containing this package. Select the Vite preset if prompted. The build command is `npm run build` and the output directory is `dist`. No environment variables or server functions are needed.
- **[GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages)** — Each push to `main` triggers the [Pages workflow](.github/workflows/pages.yml). It installs dependencies, runs the tests, checks types and deploys `dist`. To reproduce the Pages build locally, run `npm run build -- --mode github-pages` and then `npm run preview -- --mode github-pages`. This mode uses `/c-lens/` as the base path. Standard builds use `/`.

## C semantics

These small simulations model selected expressions. They do not compile or execute arbitrary C.

- [ISO/IEC 9899:2011, C11 draft N1570 §6.5.5 ¶6](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf#page=110) specifies truncation toward zero for representable integer quotients with a nonzero divisor. Thus `-7 / 3` gives `-2`. In `7.0 / 2`, the integer converts to `double` before division and the result is `3.5`.
- [C11 draft N1570 §§6.5.16 and 6.8.4.1](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf) explain why the value stored by an assignment can control the branch. A negative, nonzero value selects the `if` branch.
- [ISO/IEC 9899:2011, C11 draft N1570 §6.5.6 ¶8](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf#page=111), together with §§6.5.2.1 and 6.5.3.2, explains the array boundary. Forming `arr - 1` already causes undefined behavior. Forming `arr + 5` is valid for five elements, but dereferencing it to read or write causes undefined behavior. The transfer loop uses [compound assignment (§6.5.16.2)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf#page=121), which requires both a read and a write.

## Prior Art & Literature Grounding

- Treagust, D. F. (1988). [Development and use of diagnostic tests to evaluate students’ misconceptions in science](https://doi.org/10.1080/0950069880100204). *International Journal of Science Education, 10*(2), 159–169. The two-tier approach motivates asking for both an answer and the learner’s reason.
- Qian, Y., & Lehman, J. (2017). [Students’ Misconceptions and Other Difficulties in Introductory Programming: A Literature Review](https://doi.org/10.1145/3077618). *ACM Transactions on Computing Education (TOCE), 18*(1), 1–24. This review motivates testing how novices interpret program behavior.
- [Python Tutor](https://pythontutor.com/c.html) visualizes C execution step by step. C-Lens starts with a learner’s prediction and uses a small fixed set of C examples to probe the stated reasoning.

### How C-Lens compares with SMoL Tutor

[Lu and Krishnamurthi (OOPSLA 2024)](https://cs.brown.edu/people/sk/Publications/Papers/Published/lk-smol-tutor/paper.pdf) describe how [SMoL Tutor](https://smol-tutor.xyz/) teaches concepts shared across languages, including scope, mutation and closures. Their study used a Lisp-style teaching language implemented in Racket. On prediction questions, an incorrect multiple-choice answer can trigger feedback that refutes the associated misconception, followed by a similar question with a typed answer. The companion [Stacker](https://smol-tutor.xyz/stacker/) lets learners step through execution.

C-Lens uses standard C11 syntax for introductory C problems. Its two-tier questions pair a locked value with a stated reason, then ask for confidence. Even a correct `2` for `7 / 3` can trigger a follow-up. Rounding to nearest leads to `8 / 3`, while rounding down leads to `-7 / 3`. C-Lens checks whether the new prediction follows the stated rule before showing the C result.

## AI Usage Disclosure

OpenAI Codex helped implement the diagnostic engine, user interface, illustrations and tests, run verification checks and draft the documentation. Routing and scoring use explicit TypeScript rules. No AI model runs in the app or receives learner responses from it. The sample report is fictional. The mini-pilot results come from the two [anonymized session exports](pilot-data/README.md).
