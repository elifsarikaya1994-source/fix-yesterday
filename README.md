# Fix yesterday

A prototype for one morning: a freelancer opens the web app on day two and finds yesterday wrong. Two logs overlap, two planned hours have nothing logged, and a timer started on the phone has run all night. The prototype lets them fix it on the web, see what changed, undo anything, and watch the phone catch up.

- Built with React, Vite and [Radix Themes](https://www.radix-ui.com/themes) (pink accent, mauve grays). No custom components outside Radix.
- Frontend only, fake data. "Now" is fixed at Friday 09:12; the running timer keeps ticking.
- The phone is a phone-sized screen in the same page. It receives changes after a short sync delay, so you can see it update.

```bash
npm install
npm run dev
```
