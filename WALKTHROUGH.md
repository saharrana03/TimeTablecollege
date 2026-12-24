# How to explain TimeTablecollege

## Start with the original project

The university team built a React client and an Express API backed by MongoDB. A department creates teacher records and subjects, associates them and reviews teaching loads. Chart data also comes from uploaded spreadsheets. Your reported contribution covers forms and workload visualisations. Verify each personal claim before an interview. The later portfolio changes were implemented with AI assistance.

The public repository contained a snapshot, not the complete history of the separate team checkout. The latter had duplicated route declarations, an unmatched fragment and a disabled timetable endpoint. The public checkout had a different App.jsx and an enabled endpoint. Do not copy one tree over the other.

## Trace a user action

1. Read frontend/src/App.jsx. React Router selects the screen. The planner route uses lazy loading so a visitor can open it without signing in. The campus dashboard redirects visitors without tokens. The API still checks authorisation because client navigation cannot enforce security.
2. In planner/Planner.jsx, add() reads named inputs with FormData and passes a candidate to problem(). Invalid submissions retain values and display an alert. Valid submissions create a new array, save it locally and return focus to the first field.
3. In planner/schedule.js, the following condition skips non-overlapping classes.

```js
if (slot.day !== other.day || slot.start >= other.end || other.start >= slot.end) continue
```

Times use fixed-width 24-hour HH:mm, so string order equals chronological order. Each period includes its start and excludes its end. A 09:00–10:30 lecture and a 10:30–11:00 lab can share B12. Starting at 10:29 conflicts. Same times are allowed if both room and teacher differ. A single insert scans at most 200 classes. Restore validates every pair, which is quadratic but bounded.

4. workload() converts 10:30 to 630 minutes. Subtracting 540 for 09:00 gives 90 minutes. A Map groups normalised teacher names. Using the full week prevents a day filter from changing totals. Sorting teachers costs O(k log k) for k teachers.
5. The component uses labelled controls, visible keyboard focus, a status region, text totals alongside meters and a responsive grid. Storage errors show a warning. A shared computer can expose saved data, so use made-up examples.

## Why the campus preview changed

The earlier controller looked for a teacher ID on a subject and availability on a login account. The model stores Theory and practical assignments on Teacher. Read server/controller/timetable.controller.js. Three independent database queries run together. The teacher query requests only fields used for scheduling.

In server/utils/preview.js, the preview gives labs two consecutive periods and theory three individual periods per week. Labs are tried first because consecutive openings are harder to find. The algorithm checks availability and the break before allocating. It never uses the same period twice within this cohort. A remaining count is shown in the UI when placement fails. The old form ignored the response and kept showing static examples. The new form maps six periods onto the display around the short break.

This is a greedy heuristic. A locally valid first assignment may prevent a later placement. For a campus-wide system use stable teacher and room IDs, explicit constraints and cross-cohort availability. Keep previews separate from saved schedules until the persisted schema and conflict policy are aligned.

## Reliability and access changes

- The upload UI previously interpreted non-200 responses as success. The service now passes the actual HTTP status. New uploads clear old charts. Only XLSX is offered because the reader expects that format.
- Chart routes require a verified session before writing a file. The upload directory uses the verified account ID and filenames use random identifiers. The server caps file size. Old shared spreadsheets are not migrated. File type checks alone cannot validate a workbook.
- Tokens expire after eight hours. An expired session redirects the campus client to login. Registration does not accept a client-selected admin role. The old admin check was commented out. Saved timetable changes require an admin. The teacher lookup route now precedes the generic two-segment route.
- Removed raw account and form logging, replaced sample contact data and excluded private uploads from Git. Old Git history is unchanged.
- The previous dashboard imported chart code eagerly. Removing dead dashboard code and splitting routes moves chart code out of the initial bundle. Compare the main asset and separately loaded assets in Vite output. This is a bundle measurement, not a measured improvement in user response time.

## Interview practice

**Why React state instead of writing to the DOM?** One rows array drives the class list and workload display. A successful add changes that array once. Keeping totals derived avoids stale copies.

**Why keep two schedules?** The public planner lets a recruiter experiment privately without credentials. Campus mode uses teacher records and availability. The demo does not update institutional data.

**What does a passing test prove?** The boundary cases in the test fixtures behave as expected. Tests do not establish browser accessibility, optimal scheduling or successful database integration.

**What did you personally do?** Explain the university form and chart work you actually contributed. Identify the portfolio revision as AI-assisted. Demonstrate a rule, change it and run its tests. Avoid claiming sole authorship.

## Exercises in order

1. Predict what happens at 10:29 and 10:30. Run the planner tests, then write the 10:29 test yourself. It should report a room collision.
2. Add a teacher filter without changing weekly totals. Explain the difference between rows and visible.
3. Write a test where a lab has only the last period available. Expect two unmet periods. Then add an eligible adjacent pair and verify the lab fits.
4. Sketch a database design that prevents simultaneous bookings by two departments. Explain why checking only in the browser is insufficient.
5. Rehearse a three-minute demo using only the keyboard. Check the planner at 375 px width, the conflict message, focus after submission and refresh behaviour.

## Remaining work before real deployment

No live MongoDB or real spreadsheet acceptance test was performed. Test register/login, teacher assignments, chart parsing, preview generation and admin editing against isolated synthetic data. Review ownership of shared teacher and subject records, workbook retention and malformed workbook handling. Existing synchronous directory scans, legacy chart assumptions, token storage, dependency versions and remaining campus layouts need further review. No new packages were installed. A browser usability and accessibility audit remains outstanding.
