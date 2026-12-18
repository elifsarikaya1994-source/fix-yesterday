# Assumptions

The brief answers no questions, so I made these assumptions. None of them is research. The ones worth testing are in [hypotheses and test methods](hypotheses.md). See also: [persona](personas.md) · [out of scope](out-of-scope.md)

## The assumption the design rests on

The freelancer doesn't remember yesterday exactly, and their plan is the best hint they have. So the plan suggests, it never decides: every suggestion is labelled "From plan", and nothing changes without the person choosing it.

## About the scenario

- Both overlapping logs are for the same client's project, and billable. So the choice is merge or trim; keeping both would bill 20 minutes twice.
- The phone timer has **no project**. When I started a timer in Toggl's phone app, it started without asking for one. This makes the plan the only hint for which client the time belongs to.
- The 13:00 log was started on the web, and the 13:50 log on the phone.
- "This morning" is Friday 09:12, so the timer has run all night.
- The freelancer signed up yesterday, so this month's hours for the client are just yesterday.
- One person, one workspace, one client for these plans.

## About the person

- Day two is when they decide whether the app is worth keeping, so the fix has to be fast and end somewhere useful: billable hours and today's plan.
- They may have something urgent this morning, so the review is a reminder, not a gate. Goals and tasks stay below it, and the flags stay on the calendar.
- They use the web and the phone on the same account, so a fix on one has to show on the other.

## About the prototype

- Fake data, no server. The web and the phone share state in the page, with a short delay to show syncing.
- "Ask AI" on a plan is a concept: its answers are written in advance.
