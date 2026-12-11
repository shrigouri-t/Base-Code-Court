# The 18 model features: derivation and meaning

This report documents the 18 ordered inputs supplied to CodeCourt's bundled
Random Forest Regressor. They are **model features**, not 18 separate scoring
signals. CodeCourt first derives six scoring signals, combines available
signals into `base_score`, and then passes that score together with raw and
intermediate measurements to the model.

The contract and labels are in [`ml_scoring.py`](../app/core/ml_scoring.py).
Feature values are assembled per human contributor in
[`scoring.py`](../app/core/scoring.py). The feature order is significant and
must match the bundled model.

## At a glance

| # | Feature | Model value | Main source |
| ---: | --- | --- | --- |
| 1 | `commits_count` | Count of selected non-merge commits | `AuthorSize.commits` |
| 2 | `lines_added` | Sum of per-commit credited meaningful source lines | `AuthorSize.meaningful_credited` |
| 3 | `quality_modifier` | Bounded quality multiplier; defaults to 1.0 | `AuthorQuality.quality_modifier` |
| 4 | `adjusted_work` | Quality- and language-adjusted credited work, including refactoring credit | `adjusted_size` and `work_metrics` |
| 5 | `surviving_lines` | Meaningful lines at HEAD attributed to the contributor by blame | `AuthorSurvival.surviving_lines` |
| 6 | `survival_rate` | Unsmoothed surviving / meaningful-added ratio, capped at 1 | `AuthorSurvival.survival_rate` |
| 7 | `prs_reviewed` | Number of distinct PRs the contributor reviewed or commented on | `ActivityStats.prs_reviewed` |
| 8 | `issues_handled` | Issues opened plus comments on other people's issues | `ActivityStats` |
| 9 | `github_data_available` | 1 only when both review and issue signals were collected | Pipeline availability flag |
| 10 | `work_score` | Normalized work signal, on a 0–100 scale | Work signal |
| 11 | `survival_score` | Smoothed survival signal, on a 0–100 scale | Survival signal |
| 12 | `ownership_score` | Normalized surviving-line ownership signal, on a 0–100 scale | Ownership signal |
| 13 | `review_score` | Normalized review-activity signal, on a 0–100 scale | Review signal |
| 14 | `issues_score` | Normalized issue-activity signal, on a 0–100 scale | Issues signal |
| 15 | `consistency_score` | Commit-timing consistency signal, on a 0–100 scale | Consistency signal |
| 16 | `base_score` | Weighted score from the available signals, on a 0–100 scale | Signal weights and scores |
| 17 | `anomaly_flag` | 1 if any anomaly was detected for the contributor; otherwise 0 | Anomaly detector |
| 18 | `penalty_multiplier` | Bounded warning-penalty multiplier; normally 1.0 | Anomaly penalty builder |

## Raw variables used for each feature

“Raw variables” here means the concrete values read by the feature calculation
in the code. Some features use source measurements directly; others use
intermediate values calculated from those measurements. The names below are
the field names and local variables used by the scoring pipeline.

1. **`commits_count`** — `CommitDiffStats.author_key` identifies the contributor
   and `CommitDiffStats.is_merge` filters merge commits;
   `AuthorSize.commits` is the resulting count.
2. **`lines_added`** — `CommitDiffStats.meaningful_added` and
   `settings.COMMIT_MEANINGFUL_CAP` (400) produce each commit's
   `meaningful_credited`; `AuthorSize.meaningful_credited` sums those values.
   The line count comes from parsed added diff lines, source-file category,
   and `classify_added_line` results.
3. **`quality_modifier`** — `FunctionInfo.cyclomatic_complexity`,
   `FunctionInfo.nloc`, `FunctionInfo.parameter_count`,
   `FunctionTouch.added_lines_in_function`, and `FunctionTouch.weight`
   feed function and author quality. When AST metrics are usable,
   `work_metrics.control_nodes`, `work_metrics.ast_nodes_count`,
   `work_metrics.nesting_depth`, and `work_metrics.ast_files_parsed` also
   contribute. The minimum-function threshold and modifier bounds come from
   settings.
4. **`adjusted_work`** — `AuthorSize.meaningful_credited`,
   `AuthorSize.work_metrics["refactoring_lines"]`,
   `AuthorQuality.quality_modifier`, and
   `AuthorSize.work_metrics["language_weight"]`.
5. **`surviving_lines`** — Git blame's `(sha, content)` for each selected
   source-file line; `sha_to_author[sha]` maps the blame commit to an author,
   and `classify_added_line(content, extension, ...)` decides whether that
   current line is meaningful.
6. **`survival_rate`** — `AuthorSurvival.surviving_lines` and
   `AuthorSurvival.meaningful_added`; the latter is the sum of commit-level
   `meaningful_added` values, before the 400-line credit cap.
7. **`prs_reviewed`** — `ReviewEvent.reviewer_login`, `ReviewEvent.pr_number`,
   `ReviewEvent.kind`, and `IssueCommentEvent.author_login` /
   `IssueCommentEvent.issue_number`, mapped through `login_to_author`;
   `PullRequestInfo.author_login` and `PullRequestInfo.is_bot_author` exclude
   self-review and bot-authored PRs.
8. **`issues_handled`** — `ActivityStats.issues_opened` plus
   `ActivityStats.issue_comments`. These aggregate non-bot
   `IssueInfo.author_login` and `IssueCommentEvent.author_login` /
   `issue_number`, after author mapping and excluding comments on the
   contributor's own issue.
9. **`github_data_available`** — `ActivitySignals.review is not None` and
   `ActivitySignals.issues is not None`; both must be true. Those signals'
   availability depends on collected PR/issue counts, activity points, and
   whether GitHub collection was partial.
10. **`work_score`** — the author's adjusted work value (`adjusted`),
    `max_adjusted`, and `ScoringConfig.scaling` passed to `scale_value`.
11. **`survival_score`** — `AuthorSurvival.surviving_lines`,
    `AuthorSurvival.meaningful_added`, `SurvivalResult.repo_survival_rate`,
    `settings.SURVIVAL_SHRINK_K`, and survival availability/partial status;
    the smoothed result is then used as the survival signal.
12. **`ownership_score`** — `AuthorSurvival.surviving_lines`,
    the maximum `surviving_lines` across authors, and
    `ScoringConfig.scaling`.
13. **`review_score`** — per-PR `review`, `inline`, and `comment` counts
    aggregated into `review_points`; `max_review` and
    `ScoringConfig.scaling` normalize the points. The underlying events are
    submitted reviews, inline comments, and PR conversation comments.
14. **`issues_score`** — `issues_opened`, per-issue comment counts,
    `issue_points`, `max_issue`, and `ScoringConfig.scaling`. Comments on the
    issue opener's own issue are excluded before the per-issue counts.
15. **`consistency_score`** — `CommitDiffStats.authored_at`, `author_key`,
    `is_merge`, `is_bot`, `is_trivial`, and `meaningful_added`. These produce
    active ISO weeks, `total_weeks`, and `max_week_share`.
16. **`base_score`** — each available `SignalBreakdown.score`,
    `ScoringConfig.weights`, the available-signal list, and the normalized
    effective weights.
17. **`anomaly_flag`** — `anomaly_flags` (author keys from detected anomaly
    records) and whether a penalty reason exists for the author.
18. **`penalty_multiplier`** — the author's entry in `penalties`, containing
    the combined warning `raw_multiplier` and reason; it is bounded using
    `ScoringConfig.min_penalty_multiplier`.

## Shared terms and upstream derivations

### Meaningful and credited lines

Commit diffs are analyzed by [`diff_analysis.py`](../app/core/diff_analysis.py).
For source files, added lines are classified by
[`line_classifier.py`](../app/core/line_classifier.py): blank lines,
comments, imports, punctuation-only lines, and matched formatting churn are
not counted as meaningful additions. A commit's `meaningful_added` is the
count of remaining meaningful additions in source-category files.

`meaningful_credited` is capped **per commit**:

```text
commit.meaningful_credited = min(commit.meaningful_added, COMMIT_MEANINGFUL_CAP)
COMMIT_MEANINGFUL_CAP = 400
```

An author's `lines_added` is the sum of those credited counts over the selected
non-merge commits. It is not raw diff additions and it is not capped once more
at the author level. Commits are selected by the analysis window and commit
limit; merge commits are excluded.

### Quality modifier

[`quality_analysis.py`](../app/core/quality_analysis.py) uses Lizard to inspect
source functions touched by added lines. A function is included when at least
two nonblank added lines land inside it. Each function is weighted by its
number of added lines, capped at 100. Its quality is:

```text
function_quality =
    0.60 * complexity_score(cyclomatic_complexity)
  + 0.25 * size_score(nloc)
  + 0.15 * params_score(parameter_count)
```

The individual curves in [`function_metrics.py`](../app/core/function_metrics.py)
are:

- Complexity: 0.30 at complexity <= 1; 0.65 at 2; 1.0 from 3 through 15;
  linearly decreases from 1.0 at 15 to 0.2 at 39; 0.2 above 39.
- Function size: 1.0 through 40 NLOC; linearly decreases to 0.3 at 150;
  0.3 above 150.
- Parameters: 1.0 through 4 parameters; linearly decreases to 0.5 at 8;
  0.4 above 8.

The author quality `Q` is the weighted mean of function qualities, using the
same capped added-line weights. The legacy modifier is 1.0 when fewer than
five functions were analyzed; otherwise it is `0.7 + 0.5 * Q`.

When usable AST metrics exist, the modifier also reflects changed-code
structure. Let `A` be AST nodes counted, `C` control nodes, and `D` maximum
control nesting depth:

```text
control_density   = C / A
depth_density     = min(D / 5, 1)
complexity_density = min(1, 0.7 * control_density + 0.3 * depth_density)
ast_modifier      = 1.3 - 0.7 * complexity_density
quality_modifier  = clamp((legacy_modifier + ast_modifier) / 2, 0.6, 1.3)
```

If AST metrics are unavailable, the legacy modifier is used directly. If no
quality record is available at scoring time, the model input defaults to 1.0.

### Adjusted work and language weighting

Refactoring candidates are found from source files where both before and after
ASTs parse, there was at least one declaration before, and the after-version
has a positive declaration count no greater than before. The candidate line
count is bounded by meaningful deleted lines and deleted lines less matched
formatting churn. Across an author this is `refactoring_lines`; scoring
credits 40% of it:

```text
refactoring_credit = refactoring_lines * 0.40
effective_credited = lines_added + refactoring_credit
adjusted_work = round(
    effective_credited * quality_modifier * language_weight,
    2
)
```

The language weight is derived from source-file metrics, weighted by each
file's clean nontrivial source lines. If there are no such lines, the
implementation averages available metric weights; if there are no metrics, it
uses 1.0. Current extension weights include Rust/C++/Go 1.25; Python,
TypeScript, JavaScript, and Java 1.0; HTML, CSS, and shell 0.5; JSON, YAML,
and lockfiles 0.2; unlisted extensions 1.0. `adjusted_work` is a continuous
work amount; `work_score` below is its normalized signal.

### Survival and signal scaling

[`survival.py`](../app/core/survival.py) uses Git blame on selected source
files at HEAD. Blamed lines are classified with the same meaningful-line
classifier. Lines attributed to a human commit in the analyzed commit window
count toward that author's surviving total. The raw rate uses
`meaningful_added` (uncapped) as its denominator:

```text
survival_rate = min(1, surviving_lines / meaningful_added)
```

If the denominator is zero, the rate is unavailable (`None`); the model
feature converts that to 0.0. Global blame coverage below 85% makes survival
signals unavailable, but the raw per-author blame totals and raw rate can
still be present as separate model features.

For signal scores, `scale_value(x, max_x, mode)` in
[`scoring_config.py`](../app/core/scoring_config.py) returns 0 when either
value is nonpositive. Otherwise it uses one of:

```text
log:    log(1 + x) / log(1 + max_x)
sqrt:   sqrt(x) / sqrt(max_x)
linear: x / max_x
```

The result is clamped to 0–1. The default mode is logarithmic. A feature named
`*_score` below is that signal value multiplied by 100 and rounded to two
decimal places.

## Feature-by-feature derivation

### 1. `commits_count` — Commit Activity

- **Variables:** selected commits for the author; each commit's `is_merge`.
- **Calculation:** number of that author's selected commits after excluding
  merges. Bot commits are excluded from the human `sizes` passed to scoring.
- **Units / default:** commit count; zero if the author has no commits.
- **Note:** trivial commits are still counted here; the consistency signal
  applies its own trivial-commit filter.

### 2. `lines_added` — Meaningful Code Added

- **Variables:** per-commit `meaningful_added`; `COMMIT_MEANINGFUL_CAP` (400).
- **Calculation:** sum `min(meaningful_added, 400)` over the author's selected
  non-merge commits.
- **Units / default:** credited source lines; zero when no lines qualify.
- **Note:** comments, imports, blanks, punctuation-only lines, formatting
  churn, docs, config, ignored files, and additions from merge commits do not
  contribute to this feature.

### 3. `quality_modifier` — Code Quality

- **Variables:** quality of touched functions, their added-line weights, AST
  control-node density and nesting depth.
- **Calculation:** author-level modifier derived as described under
  [Quality modifier](#quality-modifier); use the AST-adjusted and bounded
  modifier when AST data exists.
- **Units / default:** multiplier, ordinarily bounded to 0.6–1.3. If the
  author has no quality record, the model input is 1.0.
- **Note:** fewer than five analyzed functions means the legacy quality
  estimate is low-confidence and starts at 1.0; AST data may still adjust it.

### 4. `adjusted_work` — Quality-Adjusted Work

- **Variables:** `lines_added`, `refactoring_lines`, `quality_modifier`,
  source `language_weight`.
- **Calculation:** `round((lines_added + 0.40 * refactoring_lines) *
  quality_modifier * language_weight, 2)`.
- **Units / default:** adjusted work units; zero when there is no credited
  work or refactoring credit. Missing language metrics use weight 1.0.
- **Note:** this field is the work amount before cross-author normalization;
  it is not the same as `work_score`.

### 5. `surviving_lines` — Surviving Lines

- **Variables:** Git blame commit SHA at HEAD, SHA-to-author mapping for
  analyzed non-merge commits, and meaningful-line classification.
- **Calculation:** count meaningful HEAD lines blamed to that human
  contributor's analyzed commits.
- **Units / default:** current surviving source lines; zero when no survival
  result/author entry exists.
- **Note:** unlike `survival_rate`, this is an uncapped count and can exceed
  the contributor's analyzed additions when history/window or attribution
  effects differ.

### 6. `survival_rate` — Code Longevity

- **Variables:** `surviving_lines`, author `meaningful_added`.
- **Calculation:** `min(1, surviving_lines / meaningful_added)`. A zero
  denominator or missing survival author becomes 0.0 for the model input.
- **Units / default:** ratio from 0 to 1 (not 0–100); model input is rounded
  to four decimal places by the score assembly.
- **Note:** this is the raw, unsmoothed ratio. It is distinct from
  `survival_score`, which uses a repository prior.

### 7. `prs_reviewed` — Review Activity

- **Variables:** `ActivityStats.prs_reviewed`, built from submitted reviews,
  inline review comments, and PR conversation comments.
- **Calculation:** count distinct PR numbers with qualifying activity by this
  author. Bot actors, unmapped logins, bot-authored PRs, and activity on the
  contributor's own PR are excluded.
- **Units / default:** distinct pull requests; zero when GitHub activity was
  not collected or no qualifying activity exists.
- **Note:** multiple events on one PR still contribute only one to this
  feature. Review-score points use a separate event-weighting calculation.

### 8. `issues_handled` — Issue Activity

- **Variables:** `issues_opened` and `issue_comments` in `ActivityStats`.
- **Calculation:** `issues_opened + issue_comments`. A comment counts here
  only for a non-PR issue and only when its author is not that issue's opener.
- **Units / default:** issue actions; zero when GitHub activity is not
  collected.
- **Note:** PR comments are review activity, not issue comments for this
  feature. Opening one's own issue is counted as an issue opened.

### 9. `github_data_available` — GitHub Data Availability

- **Variables:** whether the review signal and issue signal are each present.
- **Calculation:** 1.0 only when both `ActivitySignals.review` and
  `ActivitySignals.issues` are not `None`; otherwise 0.0.
- **Units / default:** binary numeric flag; 0.0 when GitHub collection is
  disabled, not configured, incomplete enough to drop either signal, or
  otherwise unavailable.
- **Note:** having some raw GitHub counts does not make this flag 1.0 unless
  both signals passed their availability checks.

### 10. `work_score` — Work Signal

- **Variables:** `adjusted_work`, maximum `adjusted_work` among authors, and
  configured scaling mode.
- **Calculation:** `100 * scale_value(adjusted_work, max_adjusted_work,
  scaling)`, rounded to two decimals. Work is always an available signal.
- **Units / default:** 0–100; zero if all work values are zero.
- **Note:** this is relative to the analyzed author set, so a repository's
  work scores can change when the comparison set changes.

### 11. `survival_score` — Code Longevity

- **Variables:** each author's `meaningful_added`, `surviving_lines`, raw
  survival rate, repository survival rate, and `SURVIVAL_SHRINK_K` (20).
- **Calculation:** when global survival is available, first shrink the
  author's capped survival fraction toward the repository prior:

  ```text
  smoothed = (min(surviving_lines, meaningful_added)
              + 20 * repository_survival_rate)
             / (meaningful_added + 20)
  ```

  This value is rounded to four decimals and passed as the survival signal.
  The feature is `100 * signal score`, rounded to two decimals. If an author
  has no meaningful additions, or global survival is unavailable, the model
  input is 0.
- **Units / default:** 0–100.
- **Note:** unlike `survival_rate`, this is smoothed and then transformed to
  a score scale. Survival is globally unavailable when blame coverage is
  partial or there is no usable repository prior.

### 12. `ownership_score` — Code Ownership

- **Variables:** author `surviving_lines`, maximum surviving lines among
  authors, and configured scaling mode.
- **Calculation:** `100 * scale_value(surviving_lines, max_surviving_lines,
  scaling)`, rounded to two decimals.
- **Units / default:** 0–100; zero if survival is unavailable or no surviving
  lines exist.
- **Note:** despite the label, the model feature is a normalized count of
  surviving lines, not `ownership_share` as a fraction of all human-surviving
  lines.

### 13. `review_score` — Review Activity

- **Variables:** per-author review points; maximum review points in the team;
  configured scaling mode.
- **Review points:** for each distinct PR with qualifying contribution, add
  3 if the author submitted any formal review, plus up to 5 inline comments,
  plus up to 2 PR conversation comments. Sum across PRs.
- **Calculation:** `100 * scale_value(author_review_points,
  max_review_points, scaling)`, rounded to two decimals.
- **Units / default:** 0–100; zero when review signal is unavailable or no
  points exist. The signal is dropped if fewer than three PRs were collected
  or no review points were found.
- **Note:** `prs_reviewed` is a distinct-PR count, whereas this score counts
  capped activity points.

### 14. `issues_score` — Issue Activity

- **Variables:** per-author issue points; maximum issue points in the team;
  configured scaling mode.
- **Issue points:** `2 * issues_opened + sum(min(comments_on_each_issue, 3))`.
- **Calculation:** `100 * scale_value(author_issue_points, max_issue_points,
  scaling)`, rounded to two decimals.
- **Units / default:** 0–100; zero when issue signal is unavailable or no
  points exist. The signal is dropped if fewer than three issues were
  collected or no issue points were found.
- **Note:** this feature's issue points are not the same as `issues_handled`:
  comments are capped per issue and opening an issue is worth two points.

### 15. `consistency_score` — Consistency

- **Variables:** selected non-merge, non-bot, non-trivial human commits;
  active ISO calendar weeks; repository-wide span in ISO weeks; each author's
  weekly commit counts; meaningful lines.
- **Calculation:** for author `a`:

  ```text
  max_week_share = max(number of qualifying commits in any one week)
                   / total meaningful_added across qualifying commits
  consistency = clamp(
      0.6 * active_weeks / repository_span_weeks
      + 0.4 * (1 - max_week_share),
      0, 1
  )
  consistency_score = round(100 * consistency, 2)
  ```

  The result is rounded to four decimals before conversion to the 0–100
  feature. The consistency signal is unavailable when there are no qualifying
  commits or the repository span is less than three weeks; in that case the
  model receives 0.
- **Units / default:** 0–100.
- **Important implementation detail:** `max_week_share` divides a weekly
  **commit count** by total **meaningful lines**, as implemented in
  [`consistency.py`](../app/core/consistency.py). This exact formula is
  documented here rather than assuming it is a line-share or commit-share
  ratio.

### 16. `base_score` — Rules-Based Base Score

- **Variables:** six configured signal scores, signal availability, and
  configured weights.
- **Calculation:** unavailable signals are removed; the configured weights
  of the available signals are renormalized to sum to 1. Then:

  ```text
  base_score = round(sum(effective_weight[name]
                         * signal_score[name] * 100
                         for each available signal), 2)
  ```

  `work` is always included. `survival` and `ownership` are included when
  survival is available. `review`, `issues`, and `consistency` are included
  only when their data is available. Default configured weights before
  renormalization are work 0.45, survival 0.25, ownership 0.05, review 0.12,
  issues 0.06, and consistency 0.07.
- **Units / default:** 0–100; this base score is itself a model input.
- **Note:** the model's final prediction is not calculated by multiplying
  `base_score` by `penalty_multiplier`.

### 17. `anomaly_flag` — Anomaly Detected

- **Variables:** whether the author's key appears in the set of authors with
  any detected anomaly, or has a penalty reason.
- **Calculation:** 1.0 if either condition is true, otherwise 0.0.
- **Units / default:** binary numeric flag; 0.0 if no anomaly was detected.
- **Note:** the pipeline supplies authors from the complete anomaly list, so
  informational anomalies as well as warnings set this flag. The flag can
  therefore be 1 even when no penalty applies or penalties are disabled.

### 18. `penalty_multiplier` — Anomaly Penalty

- **Variables:** warning anomalies for the author, each anomaly's
  `penalty_multiplier`, configured minimum of 0.5.
- **Calculation:** warning multipliers are multiplied together, bounded to
  [0.5, 1.0]; if no warning penalty applies, the value is 1.0. Current warning
  multipliers include 0.95 for commit-flood warnings and 0.90 for last-minute
  burst and trivial-inflation warnings.
- **Units / default:** multiplier from 0.5 to 1.0; default 1.0. Informational
  anomalies do not contribute a penalty. Disabling penalties leaves it at
  1.0.
- **Note:** this value is passed to the model as a feature. CodeCourt does not
  directly multiply the predicted score by this value.

## From features to the displayed score

The model receives the feature row in the exact order declared by
`MODEL_FEATURES`. Its Random Forest predicts a normalized value from 0 to 1;
CodeCourt multiplies that prediction by 100 and rounds to two decimals for
the final score. This is a learned prediction, not a closed-form weighted sum
of these 18 values. If model inference fails, scoring logs the error and uses
`base_score` as the fallback. Feature impacts are explanations of the model
prediction (SHAP when available, otherwise tree-path attribution), not the
formulas used to calculate the input features.
