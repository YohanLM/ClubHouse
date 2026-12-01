# Verification of ID_016 – Edit Event (T067)

Verified on 2026-11-30, on `main` at `ac3451e`, plus the README fix of this task (section 5).

**Result: the code and the tests are verified. The story is not yet Done.**
- Every scenario of `features/ID_016_Edit_Event.feature` passes, with every other test.
- The Edit Event screen works with the real API.
- One documentation problem was found and fixed in this task (section 5).
- The open checklist items are the pull request reviews, the task list and the demo (section 6).

The checks were run on Windows with Node 24.12.0, after `npm ci`. The project targets Node 22 (`.nvmrc`), which CI uses.

## 1. Acceptance tests (Cucumber)

```bash
npm run test:acceptance
```

**79 scenarios (79 passed), 505 steps (505 passed).** No story has an undefined or failing step. The ID_016 tests:

| Test | Expected message | Result |
|---|---|---|
| ID_016_Edit a scheduled event with valid details (Normal Flow) [example 1/2]: location, Trottier 0100 | Event updated | Passed |
| ID_016_Edit a scheduled event with valid details (Normal Flow) [example 2/2]: date, 2026-12-05 | Event updated | Passed |
| ID_016_Set a capacity limit on a scheduled event (Alternate Flow): 50 | Event updated | Passed |
| ID_016_Attempt to edit an event with invalid details (Error Flow) [example 1/3]: blank title | Title is required | Passed |
| ID_016_Attempt to edit an event with invalid details (Error Flow) [example 2/3]: date 2026-11-01 | Event date cannot be past | Passed |
| ID_016_Attempt to edit an event with invalid details (Error Flow) [example 3/3]: capacity 0 | Capacity must be a positive integer | Passed |
| ID_016_Attempt to edit a cancelled event (Error Flow) | Cancelled events cannot be edited | Passed |
| ID_016_Attempt to edit an event as a user who is not the club owner (Error Flow) | Unauthorized user | Passed |

The steps call `editEvent` with a clock set to the scenario's current date (2026-11-15), so the results do not depend on the real date. "Is unchanged" compares the whole stored event with a copy taken just before the When step.

## 2. Unit tests (Jest)

```bash
npm test
```

**19 suites, 342 tests passed.** `npm run compile` and `npm run typecheck` report no errors. For ID_016:

| File | Tests | Covers |
|---|---|---|
| `editEvent.test.ts` | 16 | One field edited and the others kept, capacity removed or kept, not logged in, not the owner, account missing, role revoked, event missing, cancelled, completed, invalid fields, an unchanged past date, a status change during the edit |
| `editEvent.api.test.ts` | 12 | `GET /events/owned` and `PATCH /events/:eventId`: the fields sent to the service, the status of the errors, a missing login, malformed ids, CORS |
| `listOwnedEvents.test.ts` | 4 | The events offered by the screen, not a Club Owner, not logged in, account missing |

The shared field rules are also tested in `eventValidation.test.ts` (40) and `eventValidationServices.test.ts` (8), which ID_015 uses too.

## 3. The API on the demo data

The API was started on a fresh demo database (`prisma migrate deploy` and the seed, 2026-11-30). For rejected requests, the stored event was compared before and after the request.

| Request (`PATCH /events/:eventId`) | Response |
|---|---|
| Dana (owner), Robotics Workshop: location, date, capacity 50, then capacity `null` | `200` Event updated, each time |
| Dana: blank title | `400` Title is required, unchanged |
| Dana: date 2026-11-01 | `400` Event date cannot be past, unchanged |
| Dana: date 2026-02-30 | `400` Invalid event date, unchanged |
| Dana: capacity 0 | `400` Capacity must be a positive integer, unchanged |
| Dana: end time before the start time | `400` End time must be after start, unchanged |
| Dana: blank location | `400` Location is required, unchanged |
| Dana: Demo Night (cancelled) | `400` Cancelled events cannot be edited, unchanged |
| Dana: Robotics Kickoff (completed) | `400` Completed events cannot be edited, unchanged |
| Dana: Jazz Night (a club of Evan) | `403` Unauthorized user, unchanged |
| Evan (owner of other clubs): Robotics Workshop | `403` Unauthorized user, unchanged |
| Alice (User): Robotics Workshop | `403` Unauthorized user, unchanged |
| No login | `401` Login required, unchanged |
| Event 999 | `404` Event not found |
| `status` or `clubId` in the body | Ignored, unchanged |

## 4. The Edit Event screen with the real API

The Edit Event tab (`app/src/screens/EditEventScreen.tsx`) was used in the web version of the app (`npx expo start --web`), in headless Chrome at phone width, driven by a script. The saved values were read from the database.

| Check | Result |
|---|---|
| Nobody logged in: `Please log in as a club owner to edit events.` | Passed |
| Alice (User): `You have no scheduled events to edit.`, no Save button | Passed |
| Evan: sees Jazz Night, not Robotics Workshop | Passed |
| Dana: Robotics Workshop, Debate Finals, Arduino Hack Night, Public Speaking Workshop. The cancelled and completed events are not offered. | Passed |
| Location Trottier 0100, date 2026-12-05, capacity 50: `Event updated` and saved | Passed |
| Saving again without a change: `No changes to save` | Passed |
| Blank title, past date, capacity `0` or `abc`, end before start: the message is shown, the input is kept, nothing is saved | Passed |
| Capacity emptied: `Event updated`, limit removed | Passed |
| The Calendar tab shows the new date and location | Passed |
| Event cancelled while the form is open: `Cancelled events cannot be edited`, nothing saved | Passed |

The screen was not tested on a real phone.

## 5. Problem found and fixed

**The README no longer documented the ID_016 routes.** The lines for `GET /events/owned` and `PATCH /events/:eventId`, added by T065, were deleted by #53. The T098 review and T079 reported it, and they were still missing. They are restored.

## 6. Done checklist


| # | Item | Status |
|---|---|---|
| 1 | All ID_016 tasks Done in the task list, with actual effort | **To check in the sheet** (not checked here) |
| 2 | All code merged into `main` through a pull request | Done for the code: #32, #44, #45, #50, #52, #54, #55. This task's README fix and document still need a PR. |
| 3 | The story's pull request reviewed and approved by a member who is not its author | **Not done on GitHub.** All of these pull requests are merged (none is open), and none has an approval: #32 (T062, T064), #44 (scenario names), #45 and #50 (changes to `editEvent`), #52 (T065), #54 (T063), #55 (Edit Event tab restored). #54 only has a comment from Copilot saying it could not review. |
| 4 | Builds in CI on `main` | Done: the CI passes on `ac3451e` |
| 5 | Unit tests for the new code, passing | Done: 32 tests, plus the shared validation tests |
| 6 | Unit tests of previous stories still pass | Done: 342 passed |
| 7 | Every scenario automated and passing | Done: 8 of 8 |
| 8 | Each test named `ID_016_<scenario name>`, matching one scenario | Done (#44) |
| 9 | Acceptance tests of previous stories still pass | Done: 79 of 79 |
| 10 | Feature file name and feature name match the backlog item name | Done: `ID_016_Edit_Event.feature`, `Feature: Edit Event` |
| 11 | The story's screen is connected to its service | Done: section 4 |
| 12 | Known bugs logged as issues; none makes an acceptance test fail | No open issue, and no failing test. The team has to decide whether any limitation of section 7 should be logged. |
| 13 | Non-functional criteria measured and met | Not applicable: the feature file has no non-functional criterion |
| 14 | Demonstrated at the sprint demo and accepted by the Proxy Product Owner | **At the sprint demo** |

### Demo script

Use a fresh database (delete `backend/prisma/dev.db`, then `npm run db:setup`), then `npm run api` and `npm run app`. All accounts use the demo password of the README.

1. Log in as Dana, open Edit Event, select Robotics Workshop.
2. Change the location to `Trottier 0100`, then the date to a later day: `Event updated`.
3. Set the capacity to `50`: `Event updated`.
4. Clear the title, enter a past date, enter capacity `0` (correct each one before the next): the three error messages.
5. Show the new details in the Calendar tab.
6. Log in as Alice: no event can be edited.
7. The screen does not offer cancelled events. Show that rule with the acceptance test or a `PATCH` request on Demo Night.

