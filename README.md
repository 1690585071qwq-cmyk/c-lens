# C-Lens: What does a correct answer hide?

ConstructEd 2026 · Understand and Diagnose

[Live demo · Judge view](https://1690585071qwq-cmyk.github.io/c-lens/) · [Pilot mode](https://1690585071qwq-cmyk.github.io/c-lens/?pilot=1) · [90s Demo Video URL]

Two learners predict that `7 / 3` gives `2` in C. One rounds to the nearest whole number. The other moves down to the next lower number. Both get credit on a value-only quiz. Change the numerator to `8` and rounding breaks. Change the sign to `-7` and moving down breaks.

C-Lens asks learners to predict a value, explain their reasoning and try a second problem before seeing the comparison. The follow-up helps an instructor test a hypothesis about the learner’s rule.

## Try the demo

1. Open the default **Judge** view. Select Learner A and Learner B in the spotlight to see how the same answer leads to different comparisons. Both previews leave the session untouched.
2. In Level 1, choose `2`, select **Lock In Prediction**, then choose “I rounded to the nearest whole number.” and **Certain**. Predict `3` for `8 / 3` and reveal the result.
3. Try the new `delta / steps` expression and explain the rule. Open **Diagnostic Report** to see the initial prediction, alignment, attempts and written explanation together.
4. **Load Sample Student Report** opens a fictional three-level example. Closing it returns to the original session.

For a learner session, open the app with **`?pilot=1`** appended to its URL. Pilot mode omits the spotlight and sample report. The two modes save progress separately in the same browser. Select **Reset Demo** and confirm between learners after exporting any session you want to keep. Reset affects only the current mode.

## Three levels

| Level | Design | What the learner does |
| --- | --- | --- |
| 1 · Integer Division | **Adaptive Rule-Diagnostic Module** | Locks a value, picks a reason and confidence, then gets a comparison chosen by the routing matrix or goes directly to transfer. |
| 2 · Assignment vs. Equality | **Interactive Counterexample Lab** | Switches among `if (a = 5)`, `if (a == 5)` and `if (a = 0)` to trace the stored value, condition and branch. |
| 3 · Array Bounds & UB | **Interactive Counterexample Lab** | Writes to five valid cells and tests both boundary walls. A write outside the array halts the simulation. |

The **Interactive Counterexample Labs** in Levels 2 and 3 record reasoning and confidence. Everyone in each of those levels sees the same lab. All three levels end with a new transfer item, an independent explanation field and retries.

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

For a mismatch, C-Lens shows the value implied by the selected rule. Dropping, rounding and moving down predict `2`, moving up predicts `3`, and keeping the fraction maps to the approximate option `2.33`. Keeping the mismatch records `mismatchClarified: true`. A revision starts the prediction step again with the same reason order.

### Reading a report

- **Levels Completed** counts levels with a correct transfer response.
- **Rule-Prediction Alignment** compares the learner’s first counterexample prediction with the prediction implied by a consistent non-C rule. An aligned prediction can be wrong in C. N/A means the app has no scorable pair. Alignment alone cannot establish what the learner believed.
- **Post-Lab First-Try Transfer** counts first-attempt successes out of completed levels. A later success is **Solved After Retry**. Level 1 can skip the lab when the initial answer and rule agree with C. The report flags this route and includes it in the total. Filter on `counterexampleId` when studying learners who saw a lab.
- Explanations appear verbatim for human review. The app does not score the text. These items measure immediate transfer. Delayed testing is needed to assess retention.

### Session data

**Export Session JSON** requests a download named `c-lens-session-<timestamp>.json`. The dialog also offers a JSON preview, **Copy JSON** and another download attempt. If clipboard access fails, copy the selected text manually.

The [version 1.0 record](src/types/diagnostic.ts) includes mode, start time, each locked prediction, submitted reason and confidence, transfer attempt count, outcome and explanation. Level 1 also includes classification, clarification, counterexample and alignment. Check `transferAttempts` for unsuccessful attempts before completion. The outcome stays `not_started` until the first correct response.

The app runs in the browser without an account, backend, analytics or external API calls. It saves the record, active level, step and reason order in `localStorage`. If storage is blocked, the current session continues in memory. Export before closing the tab. No name or student ID is requested. Free text is preserved, so ask learners to omit personal details and review exports before sharing.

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

Vite bundles React, TypeScript, Tailwind CSS, Lucide icons and locally served fonts. The [pure routing engine](src/engine/divisionDiagnosis.ts) is separate from the [workspace transitions](src/engine/workspace.ts), [question data](src/data/levels.ts) and [lab components](src/components/labs). Vitest covers all 54 answer, reason and confidence combinations, shuffling, alignment, session transitions, storage failures and JSON export.

## Static deployment

- **[Vercel](https://vercel.com/docs/frameworks/frontend/vite)** — Import the repository and set the root directory to the folder containing this package. Select the Vite preset if prompted. The build command is `npm run build` and the output directory is `dist`. No environment variables or server functions are needed.
- **[GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages)** — Each push to `main` triggers the [Pages workflow](.github/workflows/pages.yml). It installs dependencies, runs the tests, checks types and deploys `dist`. To reproduce the Pages build locally, run `npm run build -- --mode github-pages` and then `npm run preview -- --mode github-pages`. This mode uses `/c-lens/` as the base path. Standard builds use `/`.

## C semantics

These small simulations model selected expressions. They do not compile or execute arbitrary C.

- [ISO/IEC 9899:2011, C11 draft N1570 §6.5.5 ¶6](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf#page=110) specifies truncation toward zero for representable integer quotients with a nonzero divisor. Thus `-7 / 3` gives `-2`. In `7.0 / 2`, the integer converts to `double` before division and the result is `3.5`.
- [C11 draft N1570 §§6.5.16 and 6.8.4.1](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf) explain why the value stored by an assignment can control the branch. A negative, nonzero value selects the `if` branch.
- [ISO/IEC 9899:2011, C11 draft N1570 §6.5.6 ¶8](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf#page=111), together with §6.5.2.1, explains the array boundary. A pointer one past the last element may be formed, but it cannot be dereferenced to write there. The lab shows no sixth element and makes no prediction about memory after an invalid write.

## Prior Art & Literature Grounding

- Treagust, D. F. (1988). [Development and use of diagnostic tests to evaluate students’ misconceptions in science](https://doi.org/10.1080/0950069880100204). *International Journal of Science Education, 10*(2), 159–169. The two-tier approach motivates asking for both an answer and the learner’s reason.
- Qian, Y., & Lehman, J. (2017). [Students’ Misconceptions and Other Difficulties in Introductory Programming: A Literature Review](https://doi.org/10.1145/3077618). *ACM Transactions on Computing Education (TOCE), 18*(1), 1–24. This review motivates testing how novices interpret program behavior.
- [Python Tutor](https://pythontutor.com/c.html) visualizes C execution step by step. C-Lens starts with a learner’s prediction and uses a small fixed set of C examples to probe the stated reasoning.
- [SMoL Tutor](https://smol-tutor.xyz/) addresses misconceptions about programming-language behavior through short programs. Its [research paper](https://cs.brown.edu/people/sk/Publications/Papers/Published/lk-smol-tutor/paper.pdf) provides context for this design. [INSERT OBSERVED DIFFERENCE FROM HANDS-ON SMOL TUTOR REVIEW]

## AI Usage Disclosure

OpenAI Codex used the supplied project specification to implement the diagnostic engine, user interface, illustrations, tests and documentation, and to run verification checks. Routing and scoring use explicit TypeScript rules. No AI model runs in the app or receives learner responses. The sample report is fictional. Pilot outcomes and survey results have yet to be collected.
