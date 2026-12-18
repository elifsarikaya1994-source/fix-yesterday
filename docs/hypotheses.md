# Hypotheses and test methods

**Assumptions to test, not findings.** Each hypothesis says how I'd test it and what answer would prove it wrong. They rest on the [persona](personas.md) and the [assumptions](assumptions.md). What I left out is in [out of scope](out-of-scope.md).

| # | Hypothesis | How I'd test it | It's wrong if… |
|---|---|---|---|
| H1 | **The plan is a good hint.** People accept a fix suggested from their plan more often than they type their own times. | Log each suggestion: applied as is, changed first, or rejected. | Most people change the suggested times. |
| H2 | **Trust comes from seeing the change.** Saying what will change first, and Undo, make a fix trusted. | Check whether fixed logs get edited again by hand. | People still re-edit them, or double-check in reports. |
| H3 | **The phone has to show the change.** If the other device doesn't visibly agree, the record isn't believed. | Check whether the phone timer gets edited or restarted after a web fix, and the other way round. | People still change it on the other device. |
| H4 | **Two ways to fix are worth it.** The panel is faster, but some people fix things where they see them on the calendar. | Log where each fix is made: panel or calendar. | One of the two is almost never used, so it can go. |
| H5 | **A clean, billable day is a reason to come back.** | Show the review to half of new sign-ups. Compare how many come back after 3 and 7 days. | Both groups come back the same. |
| H6 | **Forgotten timers come from switching devices:** started on the phone, then work moved to the laptop. | In existing data, find overnight timers. Did the person switch device after starting it? | It happens just as often on one device, so the fix is a general reminder. |
| H7 | **Nothing to learn.** A first-time user fixes the day without help. | Give 5 people who have never used Toggl the prototype and one task: "fix yesterday". No hints. Count the times they stop to ask. | They stop in the same place, so that wording or design needs work. |
| H8 | **A review that doesn't block still gets done.** People who skip it to do urgent work come back to it before they bill. | Log reviews that are skipped, and whether they're finished before the hours are exported. | Skipped reviews stay open at export, so the reminder needs a stronger moment. |

## What I'd test first

**H1 and H7 together**, with five hourly freelancers who are new to time tracking and use a laptop and a phone. One task, no hints: "Yesterday looks wrong. Make it right so you can bill it."

I'd watch whether they accept "From plan" suggestions, where they stop, and whether they check the phone.

- If most change the suggested times, the plan is a weak hint: lead with "What were you doing?" and offer the plan second.
- If they stop in the same place, that step's wording or design changes first.
- If they don't believe the result until they check the phone, the sync notice needs to be louder.
