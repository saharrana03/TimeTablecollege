# TimeTablecollege

A university timetable and workload project with a browser-only weekly planner and a separate campus API. Portfolio maintenance by **Sahar Rana**. The original academic work was collaborative (February–June 2025). The December 2026 revision was AI-assisted. Git history records the dates of the repository changes.

## Try the planner

With the existing frontend dependencies available, run these commands from the repository root in separate terminals as needed.

```sh
cd TimeTablecollege/frontend
npm run dev
```

Open the local address printed by Vite and follow **Try the weekly planner** on the login screen, or open **/planner** directly. No account or MongoDB needed for this route.

1. Try booking B12 on Monday from 10:00 to 11:00. Algorithms already uses the room until 10:30.
2. Keep the form entries and change the start to 10:30. Choose Faculty A and add the class.
3. Filter to Tuesday. The list changes but the weekly totals still cover the whole week.
4. Reload to check browser persistence. Restore the sample week when done.

This is a local sandbox. Use fictional records only. Plans are stored under `timetable.demo.v1` on this browser origin. Clearing site data removes them. There is no cloud sync.

## Architecture

| Layer | Responsibility |
| --- | --- |
| React 19, React Router and Tailwind CSS | Forms, navigation, schedule preview and reporting. Separate lazy-loaded planner and chart routes. |
| frontend/src/planner/schedule.js | Pure conflict checks, saved data validation and weekly minute totals. |
| Express and Mongoose | Campus data, teacher assignments, subject records and account access. Vite forwards /api to localhost:3000. |
| server/utils/preview.js | Greedy scheduling using assigned teachers and their available periods. Returns unmet demand explicitly. |
| ExcelJS and Chart.js | Authenticated XLSX upload and workload visualisations. Workbooks are stored by account. |

## Campus mode

Requires existing dependencies for both packages, Node 22 and a development MongoDB instance. From TimeTablecollege/server, create an untracked .env from .env.sample. Set PORT to 3000, DB_URL to a disposable development database and JWT_SECRET_KEY to a strong private random value. Run `npm start` there and start Vite as above. Keep this prototype local. Use synthetic data.

Registration creates a teacher account. An administrator must be provisioned separately in the development database for saved timetable edits and deletions. Sign in again after the update because sessions now require expiry. Previous shared workbooks are excluded. Re-upload an authorised XLSX file (5 MiB maximum) for your account. Sheet names include “Faculty Workload” and “Course Stream Report”.

## Verification

From the repository root, with the corresponding dependencies available:

```sh
node --test TimeTablecollege/frontend/src/planner/schedule.test.js
node --test TimeTablecollege/server/routes.test.js
cd TimeTablecollege/frontend
npm run build
```

The first suite uses only Node. The second runs a temporary loopback Express server without a database. See [the engineering walkthrough](WALKTHROUGH.md) for limitations, exercises and interview questions.

## Scope

The planner checks typed room and teacher labels within a sample week. The campus preview handles a single cohort with six teaching periods per day and a Friday break. It does not persist previews, allocate rooms or optimise across cohorts. A generated schedule can be incomplete. This project has no institutional deployment claim.
