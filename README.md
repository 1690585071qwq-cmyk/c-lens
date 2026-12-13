# C-Lens: What does a correct answer hide?

ConstructEd 2026 · Understand and Diagnose

[Live demo · Judge view](https://1690585071qwq-cmyk.github.io/c-lens/) · [Pilot mode](https://1690585071qwq-cmyk.github.io/c-lens/?pilot=1) · [中文试测](https://1690585071qwq-cmyk.github.io/c-lens/?pilot=1&lang=zh) · [90s Demo Video URL]

In the Judge demo, two fictional learners predict that `7 / 3` gives `2` in C. One rounds to the nearest whole number. The other moves down to the next lower number. Both get credit on a value-only quiz. Change the numerator to `8` and rounding breaks. Change the sign to `-7` and moving down breaks.

C-Lens asks learners to predict a value, explain their reasoning and try a second problem before seeing the comparison. The follow-up helps an instructor test a hypothesis about the learner’s rule.

## Try the demo

English is the default. Use **EN / 中文** to switch languages without losing your answers or changing the order of the choices. The toggle updates the URL so you can reload or share either language. Append `?lang=zh` for [the Simplified Chinese Judge view](https://1690585071qwq-cmyk.github.io/c-lens/?lang=zh) or `?pilot=1&lang=zh` for a Chinese learner session.

1. Open the default **Judge** view. Select Learner A and Learner B in the spotlight to see how the same answer leads to different comparisons. Both previews leave the session untouched.
2. In Level 1, choose `2`, select **Lock In Prediction**, then choose “I rounded to the nearest whole number.” and **Certain**. Predict `3` for `8 / 3` and reveal the result.
3. Try the new `delta / steps` expression and explain the rule. Open **Diagnostic Report** to see the initial prediction, alignment, attempts and written explanation together.
4. **Preview Sample Report** opens a fictional three-level example. It leaves the current session and its export unchanged.

For a learner session, open the app with **`?pilot=1`** appended to its URL. Pilot mode omits the spotlight and sample report. The two modes save progress separately in the same browser. Between learners, export any session you want to keep, then confirm **Reset Demo**. Reset removes only the current mode’s saved record. The app writes to storage when the learner changes the workspace. Opening the app, viewing a preview and resetting leave an empty session unsaved.

## Three levels

| Level | Design | What the learner does |
| --- | --- | --- |
| 1 · Integer Division | **Adaptive Rule-Diagnostic Module** | Locks a value, picks a reason and confidence, then gets a comparison chosen by the routing matrix or goes directly to transfer. |
| 2 · Assignment vs. Equality | **Interactive Counterexample Lab** | Switches among `if (a = 5)`, `if (a == 5)` and `if (a = 0)` to trace the stored value, condition and branch. |
| 3 · Array Bounds | **Interactive Counterexample Lab** | Writes to five valid cells and tests both boundary walls. The simulation stops at either boundary. |

The **Interactive Counterexample Labs** in Levels 2 and 3 record reasoning and confidence. Everyone in each level sees the same lab with their locked prediction. To continue, switch expressions at least once in Level 2 and select a cell or boundary in Level 3. Both levels use balanced fixed positions for the initial answers and reasons, with **Other** last. Transfer choices vary the correct position across levels. Level 1 lists the values in numeric order.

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

### Reading a report

- **Levels Completed** counts levels with a correct transfer response.
- **Rule-Prediction Alignment** compares the learner’s first counterexample prediction with the prediction implied by a consistent non-C rule. An aligned prediction can be wrong in C. N/A means the app has no scorable pair. Alignment alone cannot establish what the learner believed.
- **Post-Lab First-Try Transfer** divides first-attempt successes by all levels where a learner attempted transfer after a lab. Each level counts once, including attempts still in progress. Level 1 with `counterexampleId = "none_go_transfer"` skips the lab and is excluded from both counts. A correct direct transfer still counts toward **Levels Completed**.
- The one-sentence explanation is optional. The app trims surrounding whitespace and leaves scoring to a human reviewer. These items measure immediate transfer. Delayed testing is needed to assess retention.

### Session data

**Export Session JSON** requests a download named `c-lens-session-<timestamp>.json`. The dialog also offers a JSON preview, **Copy JSON** and another download attempt. If clipboard access fails, copy the selected text manually.

The [version 1.0 record](src/types/diagnostic.ts) includes mode, locale (`en` or `zh`), start time, each locked prediction, submitted reason and confidence, transfer attempt count, outcome and explanation. Level 1 also includes classification, clarification, counterexample and alignment. The locale reflects the language selected at export. Answer values and diagnostic IDs are identical across languages. Learner text stays in its original language.

| `transferOutcome` | Meaning | Report label |
| --- | --- | --- |
| `not_started` | No transfer answer submitted | Not started |
| `attempted_unsolved` | At least one submission, none correct yet | In progress |
| `post_lab_first_try` | Correct on submission one | Post-Lab First Try, or Direct First Try for a skipped lab |
| `solved_after_retry` | Correct after an earlier miss | Solved After Retry |

The app runs in the browser without an account, backend, analytics or external API calls. It saves the record, active level, step and reason order in `localStorage`. If storage is blocked, the current session continues in memory. Export before closing the tab. No name or student ID is requested. Free text is preserved, so ask learners to omit personal details and review exports before sharing.

## Mini-pilot results (n = 2)

Both participants in the [Chinese mini-pilot](https://1690585071qwq-cmyk.github.io/c-lens/?pilot=1&lang=zh) answered `2` for `7 / 3`. Their anonymized session exports show why the next question mattered.

| Learner | Stated rule | Follow-up | First attempt at `-19 / 5` |
| --- | --- | --- | --- |
| P1 · Novice | Round down (`floor`) | Predicted `-3` for `-7 / 3`, consistent with that rule. The number line showed C’s result of `-2`. | Correct (`-3`) after the lab |
| P2 · Experienced C learner | Drop the fractional part (`truncate`) | Skipped the lab and went directly to transfer. | Correct (`-3`) on the direct route |

Both learners skipped the optional explanations. The results show immediate performance on a new item. We still need written reasoning and a delayed check to assess understanding over time. See the [pilot results and next steps](DEVPOST_SUBMISSION.md#evaluation--future-roadmap-20) for all three levels and the scoring rules.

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

Vite bundles React, TypeScript, Tailwind CSS, Lucide icons and locally served fonts. The [pure routing engine](src/engine/divisionDiagnosis.ts) is separate from the [workspace transitions](src/engine/workspace.ts), [question data](src/data/levels.ts) and [lab components](src/components/labs). All **135 Vitest tests** passed, covering the 54 answer, reason and confidence combinations, shuffling, alignment, session transitions, storage failures, localization and JSON export.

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

OpenAI Codex helped implement the diagnostic engine, user interface, illustrations and tests, run verification checks and draft the documentation. Routing and scoring use explicit TypeScript rules. No AI model runs in the app or receives learner responses from it. The sample report is fictional. The mini-pilot results come from the supplied summary of two anonymized session exports.
