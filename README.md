# TimeTablecollege

Plan a teaching week, check room and instructor conflicts, and compare teaching loads. The local planner works without a login. Campus mode uses stored subject assignments, instructor availability and spreadsheet reports.

**Maintainer** · Sahar Rana
**Background** · Collaborative university project, February–June 2025. The December 2026 update introduced conflict detection, workload summaries and automated tests with AI assistance.

## Try the planner

With the existing frontend dependencies available, run these commands from the repository root in separate terminals as needed.

```sh
cd frontend
npm run dev
```

Open the local address printed by Vite and follow **Try the weekly planner** on the login screen, or open **/planner** directly. No account or MongoDB needed for this route.

1. Edit Databases and change Tuesday to Monday. Try saving. Algorithms already uses Faculty A and B12 until 10:30.
2. Select the suggested 10:30–12:00 interval. The Tuesday class stays in place until you save. Cancel to discard the draft, or save to move it.
3. Filter to Tuesday. The list changes but the weekly totals still cover the whole week.
4. Reload to check browser persistence. Restore the sample week when done.

This is a local sandbox. Use fictional records only. Plans are stored under `timetable.demo.v1` on this browser origin. Clearing site data removes them. There is no cloud sync.

## Explore the week

- Search by teacher, course or room and combine the query with a day filter. The calendar and print view reflect that selection. The summary and workload bars always cover the full week.
- Teaching time adds up class durations, including simultaneous classes taught by different teachers. Bars are relative to the busiest teacher, not a contractual limit.
- Undo reverses the most recent add, edit, removal or sample reset. Only one previous plan is kept in memory, and reloading clears it.
- Print the current schedule using the browser print dialog. Filters, editing controls and draft classes are excluded.

## How rescheduling works

The planner treats each class as a half-open interval: its start is occupied and its end is free. Editing excludes only the original row by object identity, so sorting or filtering cannot redirect the edit. The form holds the draft. A failed validation leaves both the stored plan and the draft intact.

When a teacher or room is busy, the planner sorts that day’s relevant bookings by start time. It keeps the requested duration, skips past blockers and stops at the first gap that fits. This takes O(n log n) time and O(n) extra space. The suggestion is optional and is validated again on save. There is no suggestion if the class cannot finish by 23:59. This is a same-day search, not a check of campus availability.

## Architecture

| Layer | Responsibility |
| --- | --- |
| React 19, React Router and Tailwind CSS | Forms, navigation, schedule preview and reporting. Separate lazy-loaded planner and chart routes. |
| frontend/src/planner/schedule.js | Pure conflict checks, saved data validation and weekly minute totals. |
| Express and Mongoose | Campus data, teacher assignments, subject records and account access. Vite forwards /api to localhost:3000. |
| server/utils/preview.js | Greedy scheduling using assigned teachers and their available periods. Returns unmet demand explicitly. |
| ExcelJS and Chart.js | Authenticated XLSX upload and workload visualisations. Workbooks are stored by account. |

## Campus mode

Requires existing dependencies for both packages, Node 22 and a development MongoDB instance. From server, create an untracked .env from .env.sample. Set PORT to 3000, DB_URL to a disposable development database and JWT_SECRET_KEY to a strong private random value. Run `npm start` there and start Vite as above. Keep this prototype local. Use synthetic data.

Registration creates a teacher account. An administrator must be provisioned separately in the development database for saved timetable edits and deletions. Sign in again after the update because sessions now require expiry. Previous shared workbooks are excluded. Re-upload an authorised XLSX file (5 MiB maximum) for your account. Sheet names include “Faculty Workload” and “Course Stream Report”.

## Verification

From the repository root, with the corresponding dependencies available:

```sh
node --test frontend/src/planner/*.test.js server/*.test.js
cd frontend
npm run build
```

The planner unit tests use only Node. The API tests use temporary loopback servers with an in-memory planner store by default. CI_PLANNER_MONGO=1 selects a disposable MongoDB on localhost:27017/planner_ci for the planner integration test. The read-only GitHub Actions workflow prepares dependencies on the hosted runner, runs the database tests, lints the planner, builds campus mode and runs browser tests. In frontend, node browser.test.mjs runs the browser tests when playwright-core is already resolvable and CHROME_BIN points to Chrome.

## Planner features

- Timeline shows parallel sessions in separate lanes. Drag to a new day and start time (15-minute increments), review the draft, then save. For keyboard or touch, select an entry and edit its day and time. Use Week for the full details of very short entries.
- Choose Teacher unavailable to reserve a period without adding teaching minutes or occupying a room. Blocks constrain this planner only. Campus preview uses teacher records and period numbers separately.
- Export week downloads all entries. Import CSV replaces the plan only after validation and confirmation. UTF-8 header: course,teacher,room,day,start,end,type. Use Mon through Sat, 24-hour HH:MM and type class or block. Blocks use course Unavailable and an empty room. The type column can be omitted for classes only. No multiline fields. Limit: 200 entries and 256,000 bytes. Spreadsheet formula prefixes are escaped on export.
- Signed-in users can save one week per account through /api/planner. Load before editing an existing server plan. The client sends its last known revision. HTTP 409 means another version exists. Export your local work before reloading. The browser cache remains device-local and shared within that browser origin. Use fictional data only.
- Build the separate browser-only demo with npm run build -- --mode demo from frontend. Serve dist over HTTP. It has no login or sync controls. Do not deploy campus mode as a public demo.

## Scope

The planner checks typed room and teacher labels within a sample week. The campus preview handles a single cohort with six teaching periods per day and a Friday break. It does not persist previews, allocate rooms or optimise across cohorts. A generated schedule can be incomplete. This project has no institutional deployment claim.
