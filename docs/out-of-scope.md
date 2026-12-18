# Out of scope, on purpose

Six hours don't cover everything, so I built the part that matters most (fixing yesterday and trusting the result on both devices) and named the rest here. Each item says why it was left out.

See also: [persona](personas.md) · [hypotheses and test methods](hypotheses.md) · [assumptions](assumptions.md)

## Preventing it next time

| Left out | Why |
|---|---|
| A phone notification when a timer runs past the plan | The prototype has only the switch ("Tell me on my phone…"). Sending it needs a real backend. |
| A prompt when a plan ends: "extend it as overtime, or stop the timer?" | A good next step, but it prevents tomorrow's problem, not today's. |
| Stopping a timer from other signals: a calendar call ends, or the app you worked in closes | One principle rather than one integration. It wouldn't have helped here (the timer started on the way to a call), it needs a check of what Toggl's extension and desktop app already do, and watching apps raises privacy questions. |
| Auto-stop rules | A rule that stops time silently breaks "nothing changes silently". |
| Stopping overlaps when a second log or timer is created | Prevention at creation; this design fixes what already happened. |
| Asking for a project before a timer can start | Rejected: it would block someone on the way to a call. The plan suggests the project afterwards instead. |

## Fixing

| Left out | Why |
|---|---|
| Guessing silently | Rejected: the plan suggests, it never decides. |
| "Keep both as they are" for the overlap | Rejected: both logs are for the same client, so it would bill 20 minutes twice. "Skip for now" keeps it flagged instead. |
| Filling the gap on the phone | The phone confirms the fix and handles the timer, the overlap and the project. The gap is fixed on the web. |
| Suggestions from calendar events or desktop activity | Needs integrations and permissions; the plan is enough for this scenario. |
| Two pieces of work at the same time (for example, two clients in parallel) | A different rule for overlaps; not this freelancer's case. |
| Other days and weeks, several clients on one day | The prototype handles one day for one client. |
| The day-boundary problem I saw in my own test (a log on one day counted in the previous day's total) | A real trust issue, but a separate fix. |
| A setting for how overlaps are counted | Settings are something to learn first; one clear rule is better on day two. |

## Trusting the result

| Left out | Why |
|---|---|
| A full edit history | Undo and the "Updated on…" notes cover day two. |
| Both devices editing at the same time, and offline | Needs a real sync design. |
| A real server | The web and the phone share state in the page, with a short delay to show syncing. |
| A full accessibility check | Radix Themes gives keyboard and screen-reader basics, but I didn't test with assistive tech. |

## After the fix

| Left out | Why |
|---|---|
| Creating an invoice, hourly rates and amounts | The fix ends at "Ready to bill", the hours table and a CSV. Invoicing is its own product. |
| A weekly schedule suggestion | With one day of data it would be a guess. |
| Creating goals, tasks or plans ("Add one" and the + buttons) | Shown so the workspace isn't lost, but not built. |
| Continuing yesterday's project in today's timer with one tap | A good bridge to day three; the prototype links today's timer to today's plan instead. |
| Real AI | "Ask AI" on a plan is marked **Concept**; its answers are written in advance. |

## Design directions I rejected

| Rejected | Why |
|---|---|
| Opening the fixes in a large drawer | It covers the calendar, which is the evidence. |
| Blocking the app until yesterday is reviewed | Someone may have something urgent. The review is a reminder, not a gate; the flags stay on the calendar. |
| Hiding fixed cards completely | They shrink to one line, so Undo stays in reach. |

## Not part of the scenario

- Onboarding, and the timer that started by itself when I first opened the app.
