# Task Board

A lightweight Kanban-style board, version-controlled alongside the code.

This board covers the **website and the online game** (the `gh-pages` line): `index.html`, `privacy.html`,
`terms.html` and everything under `online/` (`index.html`, `css/`, and the ES modules in `js/`: `app.js`,
`rules.js`, `computer.js`, `board.js`, `chip.js`, `lessons.js`, `i18n.js` and `strings/`). Engine work and
the online game's design guide (`docs/online/`) live on `main`, with its own `TASK-BOARD.md`. The two boards
are independent and are not synced.

## Stages

| Stage | Meaning |
| --- | --- |
| **Wish List** | Ideas worth keeping, not yet committed to |
| **To Do** | Agreed upon, ready to be picked up |
| **In Progress** | Actively being worked on |
| **Won't Do** | Considered and consciously declined |

---

## Wish List

### Installable / PWA

- Custom install prompt (`beforeinstallprompt`) shown on the game-over screen, not on load. The manifest
  and icons it needs are already in place

### Computer opponent follow-ups

- Let the player choose to go second (play as 1). Today you always play 0 and move first

### Online 2-player (sketch, design before building)

- Decide the hosting question first, explicitly: GitHub Pages is static, so there is no server on the current host. Any real-time option means a new dependency and a new deploy target
- Phase 1 (no backend): async "play by link". `rules.js` already keeps the whole game as plain JSON (it is what gets saved to `localStorage`), so serialization is mostly solved; `main`'s `docs/hashcodes.md` packs it smaller. The open problem is hidden information: a link carrying the full state carries every buried chip, so anyone who decodes it can peek. Decide whether that is acceptable for a friendly game or needs a mitigation
- Phase 2 (no backend): WebRTC peer-to-peer with a manual offer/answer code exchange, for two people already in contact
- Phase 3 (backend): implement `api-doc/5visible-api.yml`. The spec already defines `GET /games` and `PATCH /games` over a `board-view` that hides what a player shouldn't see, and `main`'s `golang/board.go` is a working engine. Needs a host, matchmaking/lobby and reconnect handling
- Cross-cutting: nickname entry, share/invite flow, spectator-proof state (never send buried chips to the client), rematch

### Polish

- Sound effects with a mute toggle (pick, place, win), off by default
- Move history / replay. The game-over reveal already flips every stack open; a replay would step through how they got that way
- Dark variant of the lime screens (home, levels, game over) via `prefers-color-scheme`. The game table itself is already dark
- More languages. The string tables and `main`'s `docs/online/translation.md` make this a translation job, not a code change
- Localize `privacy.html` and `terms.html`. The game links to them from both languages, but they are English only

---

## To Do

### Housekeeping

- Delete the files the old canvas game left behind in `online/`. Nothing references them since the new
  layout: `js/tikitala-stage.js`, `js/stage.web.min.js`, `tikitala-sprites.png`,
  `tikitala-turn-step-sprites.png`, `board-start-mini.png`, `board-turn-step-icon.png`,
  `board-disabled-drop.png` and `board-winner-1.png` (about 940 KB)

### Offline

- Add a service worker that caches the game's files (`online/index.html`, `css/`, `js/` and `js/strings/`,
  `tikitala-dot-com.svg`, `icons/`, `images/`) so the installed app opens with no connection. The home screen
  already promises "Offline. No connection needed." under *Play the computer*, which today only holds once
  the page is open. Decide what to do with the Google Fonts request (cache it, or self-host the three fonts),
  and keep `gtag` from blocking. If the service worker is not wanted, reword that promise instead

### Page fundamentals

- Fix heading hierarchy on `index.html`. It still uses `<h1>` five times as a style, not as structure (the tagline, "JOIN THE FUN TODAY!", "Overall Rules", "Movement Rules", "Thank you very much!")

### SEO

- Write real indexable rules text. The rules on `index.html` are still image cards: six of the ten alt texts are the placeholder `"initial setup"`, and there is no crawlable prose version of the rules. The "Try Online" card's image is still alt-texted `"Online Beta"`
- Give `online/index.html` some text in the HTML itself. It now has a real `<h1>` and an intro line, but every word is filled in by JavaScript from the string tables, so the static page offers a crawler only the `<noscript>` note. Shipping the English text in the markup (and letting `translatePage()` overwrite it) would fix that

### AdSense readiness

All of these gate approval.

- Add an About/contact page or section to `index.html`. AdSense reviews reject thin, contactless sites. `privacy.html` and `terms.html` already point to GitHub issues for contact; the home page has no such link
- Add a consent solution for EEA/UK traffic (Google's CMP requirement) before any ad code goes live. `privacy.html` already commits to showing that choice first
- Add `/ads.txt` once the publisher ID exists
- Decide and document ad slot placement: banner zones on `index.html`, and *outside* the board on `online/index.html`. No interstitials over an in-progress game, nothing that reflows the board. `main`'s design guide puts links to the table and Ko-fi only where the player is at rest (home, game over); ads should follow the same rule
- Add the AdSense verification snippet and submit the site

### Player experience

- Explain the one remaining silent restriction: when you lift a lone chip off the table, empty spots dim with no tag or instruction saying why (a lone chip can't move to an empty spot). Full stacks show FULL, the locked stack is labelled, and lifted chips explain why they can't go back

---

## In Progress

(empty)

---

## Won't Do

- Adding a build step, bundler or framework to the online game; conflicts with principle 5 of the design guide (`docs/online/README.md` on `main`): plain HTML, CSS and JavaScript, as few dependencies as possible
- Accounts, logins or player profiles; out of proportion for a free browser game
- Moving website work onto `main`; the README is explicit that website changes branch off `gh-pages`
- Undo after a move. Once a chip has been lifted off a stack the player has seen what was under it, so an undo would let anyone peek and take it back. The game already allows putting a chip back when it revealed nothing, and says "no takebacks" otherwise

---

## Usage Notes

- Move items between sections as work progresses. Completed work lives in `git log`, not here.
- Keep **In Progress** short (ideally 1–2 items at a time).
- Add a brief note or issue reference next to items when helpful, e.g. `- Fix tile color bug (#12)`.
- Commit this file with the same PR/commit as the work it describes.
