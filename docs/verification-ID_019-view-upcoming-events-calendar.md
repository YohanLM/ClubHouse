# Verification of ID_019 – View Upcoming Events Calendar (T079)

Verified on 2026-11-28, on `main` at `e95e6c2`, plus the two fixes of this task (section 5).

**Result: the code and the tests are verified. The story is not yet Done.**
- Every scenario of `features/ID_019_View_Upcoming_Events_Calendar.feature` passes, with every other test.
- The Calendar screen works with the real API.
- Two problems were found and fixed in this task (section 5).
- The open checklist items are tracking and process items (section 6): updating the task list, and the demo.

## 1. Acceptance tests (Cucumber)

```bash
npm run test:acceptance
```

**79 scenarios (79 passed), 505 steps (505 passed).** No story has an undefined or failing step. The ID_019 tests:

| Test | Result |
|---|---|
| ID_019_View the calendar of all upcoming events (Normal Flow) | Passed |
| ID_019_View the calendar for a date range (Alternate Flow) [example 1/2]: 2026-11-15 to 2026-11-30, 2 events, Debate Finals first | Passed |
| ID_019_View the calendar for a date range (Alternate Flow) [example 2/2]: 2026-12-01 to 2026-12-31, 1 event, Robotics Workshop first | Passed |
| ID_019_Attempt to view the calendar with an invalid date range (Error Flow) | Passed |
| ID_019_Attempt to view the calendar without being logged in (Error Flow) | Passed |

The steps call `getCalendar` with an injectable clock set to the scenario's current date (2026-11-15). The results therefore do not depend on the real date.

## 2. Unit tests (Jest)

```bash
npm test
```

**19 suites, 342 tests passed.** `npm run compile` and `npm run typecheck` report no errors. For ID_019:

`getCalendar.test.ts` (22 tests) covers:
- the chronological order: date, then start time, then title;
- the date range, and a range of a single day;
- that past events are never listed, even when the range starts before today;
- "today" is the Montreal date;
- invalid dates, an end before the start, no login, and an account that no longer exists;
- the attendee count.

`api.test.ts` (4 tests) covers `GET /events/calendar`:
- the `from` and `to` query parameters are passed to the service;
- the status of each error: `401` for no login, `400` for an invalid date or range.

## 3. The Calendar screen with the real API

The API was started on a fresh demo database (`db:setup`, seeded on 2026-11-28) with the web version of the app (`npx expo start --web`). The Calendar tab (`app/src/screens/CalendarScreen.tsx`, which calls `GET /events/calendar`) was then used in Chrome at phone width (412 px):

| Check | Shown on the screen | Result |
|---|---|---|
| Calendar tab, nobody logged in | `Login required`, no events | Passed |
| Logged in as Alice, no filter | Robotics Workshop, Debate Finals (17:00), Jazz Night (19:00, same day), Arduino Hack Night, Open Jam Session, Public Speaking Workshop. The cancelled Demo Night and the completed Robotics Kickoff are not listed. | Passed |
| Date range 2026-12-02 to 2026-12-09 | Debate Finals, Jazz Night, Arduino Hack Night | Passed |
| From 2026-12-18 to 2026-11-30 | `End date must be after start date`, no events | Passed |
| Jazz Society followed from the Clubs screen, then "Followed clubs only" ticked | Jazz Night, Open Jam Session | Passed |

## 4. Reviews

All three pull requests of the story were reviewed and **approved** by Rafael Laburthe-Tolra on 2026-11-28. None of them is his own.

| Task | Pull request | Author | Result |
|---|---|---|---|
| T078 | #39: getCalendar service, unit tests and step definitions | Simon Wang | Approved, with non-blocking remarks |
| T087 | #31: shared event step definitions (T054) | Yohan Le Morhedec | Approved, with non-blocking remarks |
| T098 | #53: Calendar screen (T077) | Alexandre Pitie | Approved. One point remains: the README lines for `GET /events/owned` and `PATCH /events/:eventId` (ID_016) were deleted by this PR and are still missing. |

## 5. Problems found and fixed

1. **The scenario names had no story ID.** The done checklist requires each test to be named `ID_xxx_<scenario name>`. The four ID_019 scenarios now start with `ID_019_`.
2. **`GET /events/calendar` was declared twice** in `backend/src/api/app.ts`. Express only ever used the first one, which handles the date range. The second one, added for the RSVP Events screen, could never run, and it would have hidden the date range if the order had changed. It is removed. The Events screen uses the remaining route, without a range.

## 6. Done checklist

| # | Item | Status |
|---|---|---|
| 1 | All ID_019 tasks Done in the task list, with actual effort | **Not yet in the sheet.** All 12 tasks are done. T074, T075 and T076 have no actual effort. T078, T079, T087, T093, T098 and T103 need to be marked Done. |
| 2 | All code merged into `main` through a pull request | Done: #39, #51, #53, #47, #48, #49, plus this PR |
| 3 | The story's pull request reviewed and approved by a member who is not its author | Done: #39 (T078), #31 (T087) and #53 (T098), see section 4 |
| 4 | Builds in CI on `main` | Done: the CI on `main` passes (since #57) |
| 5 | Unit tests for the new code, passing | Done: 22 service tests and 4 route tests |
| 6 | Unit tests of previous stories still pass | Done: 342 passed |
| 7 | Every scenario automated and passing | Done: 5 of 5 |
| 8 | Each test named `ID_019_<scenario name>`, matching one scenario | Done, after fix 1 |
| 9 | Acceptance tests of previous stories still pass | Done: 79 of 79 |
| 10 | Feature file name and feature name match the backlog item name | Done: `ID_019_View_Upcoming_Events_Calendar.feature`, `Feature: View Upcoming Events Calendar` |
| 11 | The story's screen is connected to its service | Done: section 3 |
| 12 | Known bugs logged as issues; none makes an acceptance test fail | Done: no open issue. The two problems above are fixed. |
| 13 | Non-functional criteria measured and met | **Not applicable.** The feature file of ID_019 has no non-functional criterion. Calendar Load Time is a separate backlog item (ID_033), "Not Groomed" and planned for a future sprint. T103 measured it ahead of time (`docs/nfr-ID_033-calendar-load-time.md`): at most 12 ms on the server, and at most 0.33 s in the app on an emulated phone, against a limit of 2 s. The stopwatch test on a real phone belongs to ID_033. |
| 14 | Demonstrated at the sprint demo and accepted by the Proxy Product Owner | At the sprint demo |

## 7. Remaining limitations (not required by the feature file)

- **"Followed clubs only" is filtered in the app.** The screen downloads all upcoming events, then hides the clubs the user does not follow. This is fine at our size, as T103 measured. If the list of followed clubs cannot be loaded, the screen shows the error and no events at all.
- **Two different "today"s.** The screen's default start date is the phone's local date, while the service uses the Montreal date. Away from Montreal, near midnight, they can differ by a day. The service never lists past events either way.
- **Hidden tab bar.** On a phone, the Calendar and Events tabs are past the right edge of the tab bar, so the user has to swipe it. Its scroll indicator is hidden, so this is easy to miss.
