# ID_017 Cancel Event verification (T073)

**November 30, 2026 · Sprint B, Week 3.** The five executable Cancel Event cases pass on main. The complete owner-to-student flow passed in a local integration of main and PR #56. Sprint-demo acceptance is pending.

## Versions and results

| Version | Build and types | Unit tests | Acceptance tests |
|---|---|---|---|
| [main at 48efdbb](https://github.com/YohanLM/ClubHouse/actions/runs/46536018971), including the Calendar change in #63 | Passed in GitHub Actions | 369/369 across 20 suites | 79/79 cases, 505/505 steps |
| [PR #56 at 76eaff5](https://github.com/YohanLM/ClubHouse/actions/runs/45918483043), on its earlier base | Passed in GitHub Actions | Passed | 67 passed, 12 undefined in ID_009 and ID_010 |
| Local test merge of 48efdbb and 76eaff5 | Compile and all workspace typechecks passed | 383/383 across 21 suites | 79/79 cases, 505/505 steps |

The local merge applied cleanly. Verification used Node 24.22.3, the locked dependencies, a generated Prisma client, and an isolated SQLite database. GitHub CI uses the project's Node 22 configuration. The local integration includes 14 HTTP tests contributed by #56. The ID_017 Cucumber steps call the service directly. They can pass on main before the owner-facing button and HTTP route are merged.

## Feature coverage

The backlog, feature name and file agree: Cancel Event, `features/ID_017_Cancel_Event.feature`. All four scenario definitions have the ID_017 prefix. The outline has two examples, giving five executable cases.

| Case | Verified outcome |
|---|---|
| Owner cancels a scheduled event without a reason | Status becomes Cancelled, stored reason is null, message is “Event cancelled” |
| Owner supplies “Room unavailable” | Status becomes Cancelled, the reason is stored, message is “Event cancelled” |
| Owner attempts a second cancellation | “Event is already cancelled”, stored event unchanged |
| Owner tries to cancel a completed event | “Event has already taken place”, stored event unchanged |
| Non-owner tries to cancel a scheduled event | “Unauthorized user”, stored event unchanged |

## Browser verification and demo procedure

The following checks passed in Chromium against the Expo web app and a real local API, on the combined version above. A separate freshly seeded SQLite database supplied the demo data.

1. Sign in as Alice Tremblay (student). Open **Events**. Robotics Workshop is visible. There is no **Cancel Event** button.
2. In a second browser session, sign in as Dana Lee (Robotics Club owner). Under **Events**, open **Cancel Event** on Robotics Workshop and select **Keep Event**. The event remains available to cancel.
3. Open the same form, enter **Room unavailable**, and select **Confirm Cancellation**. The Events screen shows **Event cancelled: Robotics Workshop** and removes the card. Repeat with Arduino Hack Night, leaving its reason blank.
4. As Alice, open **Calendar**. With **Show cancelled events** off, Robotics Workshop is absent. Turn it on. Both cards show **Cancelled**. Robotics Workshop shows **Room unavailable** and Arduino Hack Night shows **No cancellation reason provided.**
5. Enable **Followed clubs only**. Alice does not follow Robotics Club, so Robotics Workshop disappears. Disable that filter and the reason reappears. Disable **Show cancelled events** and the cancelled card disappears again.

For the sprint demo, use a fresh demo database because the successful cancellations change the seed events. Run the demo on the merged version and record the Proxy Product Owner's actual decision.

## Done checklist

| Item | Status on November 30 |
|---|---|
| Story tasks Done with actual effort | Open. In the Week 3 TaskList, T073 and T100 are in progress. T071 is marked Done, but its PR is open. The Week 3 plan also lists the earlier T072 service review as a dependency. Confirm its record before closing T073. |
| Story code merged through PRs | Partial. The service, steps and calendar display are on main. [#56](https://github.com/YohanLM/ClubHouse/pull/56) contains the outstanding HTTP route and Events button. |
| Independent review | Open for T100. Record the review on #56 and the retrospective review of [#63](https://github.com/YohanLM/ClubHouse/pull/63). Recheck diff and CI on the refreshed #56 head. |
| Main builds and new and prior unit tests pass | Passed on 48efdbb. After #56 merges, verify the new main run includes the cancellation HTTP tests. |
| Automated scenarios, naming and regressions | Passed, including all five ID_017 cases and the full acceptance suite. Feature name and filename match the backlog entry. |
| Screen connected to its service | Verified end to end on the local integration. Repeat on merged main before final acceptance. |
| Known bugs and non-functional criteria | No open GitHub issue appeared in the repository issue list at verification. No failure was observed in the tested ID_017 flows. The feature specifies no separate performance threshold. |
| Sprint demonstration and acceptance | Pending demonstration to Yohan Le Morhedec, Sprint B Proxy Product Owner. Record the date and his decision after the demo. |
