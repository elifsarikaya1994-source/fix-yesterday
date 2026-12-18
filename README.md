# Fix yesterday

**Prototype:** https://elifsarikaya1994-source.github.io/fix-yesterday/

A prototype for the morning of day two. A freelancer who bills by the hour signed up yesterday and used both the web app and the phone app. Now yesterday is wrong:

- two logs overlap, so 20 minutes are counted twice
- two planned hours have nothing logged
- a timer started on the phone, with no project, has run all night

The prototype lets them fix yesterday on the web or on the phone, see what will change before it changes, undo anything, and end with hours they can bill.

## How to try it

1. Open the link and press **Start here**.
2. Look at Thursday on the calendar: plans on the left, what was logged on the right, problems in amber.
3. Fix the cards in the right panel one by one, or press **Apply all**. Apply all uses what each card shows and lists what it will do first.
4. At the end: **Yesterday is right · Ready to bill**, the hours as a table and as a CSV, and today's plan.
5. Press **Start over**, then **The phone**. Stop yesterday's timer there, then switch to **Web**: the change shows as made on the iPhone.

**Start over** at the top right resets everything.

## Principles

- The plan is a hint, never a silent guess. Anything taken from the plan is labelled "From plan".
- Nothing changes silently: not in bulk, and not between devices.
- Nothing to learn first. The review is a reminder, not a gate: goals and tasks stay below it.

## Assumptions

The persona, the scenario and the reasons a new user might leave on day two are assumptions, not research. More in four pages:

- [Persona](docs/personas.md)
- [Hypotheses and test methods](docs/hypotheses.md): eight hypotheses, how I'd test each one, and what I'd test first
- [Assumptions](docs/assumptions.md): the one the design rests on, and the ones about the scenario
- [Out of scope, on purpose](docs/out-of-scope.md): what I left out, and why

## Out of scope

The main ones are below; the full list, with a reason for each, is in [docs/out-of-scope.md](docs/out-of-scope.md).

- Two pieces of work at the same time (for example, two clients in parallel)
- Real AI. The "Ask AI" menu on a plan is marked **Concept**, and its answers are written in advance.
- Adding goals, tasks or plans, and a server: the phone and the web share state in the page, with a short delay to show syncing.

## Known limits

- "Now" is fixed at Friday 09:12; the running timer keeps ticking.
- Project changes made on two overlapping logs are not kept when the logs are merged.
- On a narrow window, some calendar labels are cut short.

## Built with

React, Vite and [Radix Themes](https://www.radix-ui.com/themes) with Radix Icons. The screens are composed from Radix components; the data is fake.

```bash
npm install
npm run dev
```
