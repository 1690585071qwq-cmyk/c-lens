# C-Lens mini-pilot archive

These two anonymized exports came from Simplified Chinese pilot mode (`?pilot=1&lang=zh`) using `schemaVersion: "1.0"`. Both learners answered `2` for `7 / 3`. Level 1 had a single transfer item, `-19 / 5`. The JSON files preserve the original records.

| Export | Observed Level 1 path | Historical outcomes under the 1.1 reporting rules |
| --- | --- | --- |
| [P1](p1-pilot-zh.json) | Chose `floor`, predicted `-3` for `-7 / 3`, then passed transfer on the first try | 3/3 Post-Lab Remediation First-Try |
| [P2](p2-pilot-zh.json) | Chose `truncate`, skipped the comparison and passed transfer on the first try | 1/1 Direct First Try and 2/2 Baseline Correct |

The exports use `post_lab_first_try` for all six successes. P2’s Level 1 route was `none_go_transfer`. In Levels 2 and 3, P2 already had the correct answer, matching reason and `certain` confidence. Separating these cases in 1.1 leaves P2 outside the remediation denominator.

The old negative transfer could also be solved by rounding up. The new pair, `14 / 5` and `-17 / 4`, separates truncation from the four other listed rules. Neither learner took that pair. Version 1.1 also requires both alternative assignment conditions and at least one array boundary before transfer. The 1.0 records cannot show whether either learner visited those states.

Migrating a saved 1.0 workspace preserves its outcomes and initializes transfer histories and lab visits as empty lists. Both learners left all explanations blank. See the [evaluation and study plan](../DEVPOST_SUBMISSION.md#evaluation--future-roadmap-20) for scoring and limitations.
