# T094 calendar cancellation display and T090 recording

## Calendar behavior

The Calendar screen has a **Show cancelled events** checkbox, off by default.
When enabled, upcoming cancelled events appear alongside scheduled events in
date order. Each cancelled card shows **Cancelled** and its cancellation reason,
or **No cancellation reason provided.** when no reason was supplied.
Date-range and followed-club filters apply to both statuses.

The calendar API accepts `includeCancelled=true` and returns `status` and
`cancellationReason` on each event. Completed and past events remain excluded.

## Verification on November 30, 2026

- All 79 acceptance cases and 505 steps passed.
- Project typechecking passed after Prisma client regeneration.
- All 308 tests in the 17 non-HTTP suites passed.
- Real SQLite checks passed for default exclusion, optional inclusion,
  supplied and absent reasons, date ordering, date-range filtering, and
  exclusion of completed and past events. Temporary records were rolled back.
- HTTP tests encountered localhost connection permission errors in the execution
  environment. Run `npm test` locally to verify those suites.
- The visual app check and T090 screen recording still require a local run.

## Check T094 in the app

1. Start the API with `npm run api` and the app with `npm run app`.
2. Log in and open Calendar. Confirm cancelled events are hidden initially.
3. Enable **Show cancelled events**. Use an upcoming cancelled event with a
   reason and one without a reason to check both card messages.
4. Apply a date range and enable **Followed clubs only**. Confirm the cancelled
   cards obey those filters.
5. Turn **Show cancelled events** off and confirm the cancelled cards disappear.

## Record T090

The attempted terminal capture from the execution environment did not produce
a video. Record the terminal locally using your screen recorder.

1. Open PowerShell in the ClubHouse repository and enlarge the text enough to read.
2. Start recording the terminal window.
3. Run the commands below and let the entire acceptance run finish.

```powershell
git log -1 --oneline
npm run test:acceptance
$LASTEXITCODE
```

4. Keep the final summary visible for several seconds. The verified result is
   `79 scenarios (79 passed)`, `505 steps (505 passed)`, and exit code `0`.
5. Stop recording and replay the video to check that the command, test output,
   and final summary are legible.

Scenario Outline example rows execute separately, so the runner's case count can
exceed the task list's count. Record the complete current suite.
The HTML report is available at `reports/cucumber.html`.
