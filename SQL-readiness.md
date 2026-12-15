# SQL readiness pass

Baseline: 171 active SQLite exercises (including two 15-item assessments),
12 active PostgreSQL exercises, and 30 archived assessment entries inspected
separately. All old prompt, reference, and grading files stay unchanged.
Exercise completion is still scoped to the trainer, not the mini labs.

## What is now practised before it is assumed

- 0–1: logical order, count of rows vs count of distinct values, and predictable LIMIT with a tie breaker.
- 2–3: self-join, filtering in ON vs WHERE, GROUP BY/HAVING used early in JOIN work, AVG and rounding.
- 4: IN with a subquery and absence via NOT EXISTS, including a NULL counterexample.
- 5: CROSS JOIN for all pairs and attaching one shared total, real arithmetic before division, CASE in SUM, and COALESCE for absent groups.
- 6: LAG/LEAD, differences of dates, ROWS frame, ties with RANK and DENSE_RANK.
- 7: NULLIF, zero denominator vs zero numerator.
- 8: table constraints, INSERT OR IGNORE, viewing a schema, and a VIEW.
- 9: recursive state and stop condition, together with prior CROSS JOIN/aggregation/window practice for calendar variants.
- 10: index metadata, column ordering, COLLATE, removal, and STRFTIME vs a date range.
- 11: TRIM/REPLACE before CAST; missing values; contrasting date formats and SUBSTR.
- 12: foreign key metadata and splitting a source into a lookup and references.
- 13: ON CONFLICT/RETURNING, JSON fields/arrays, timezone boundary, DATE_TRUNC, FILTER, DISTINCT ON, generate_series, exact 23502 error.
- 14–15: a general review link, never per-question hints during a blind assessment.

The daily planner uses part of its existing practice time for prerequisite
practice, not a new competing route. Existing sessions and saved drafts are
not migrated. A published reference is an acceptable implementation, not
a demand to match its syntax: old grading remains unchanged. Mini exercises
name their intended technique and compare actual results on independent data.

When introducing a reference that uses a new construct, first check that a
preceding lesson explains it and gives a practice attempt on different data.
Link it to the affected main exercise before release.
