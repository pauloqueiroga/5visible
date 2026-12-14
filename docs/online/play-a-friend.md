# Play a friend

[Back to the design guide](README.md)

Two people, two devices. This page settles the hosting question, weighs the three phases on the
website's task board, and specifies the first one, **play by link**, in enough detail to build it.
[Screen 7](screens.md#7-invite-a-friend) (a game code, a waiting friend) is the live version it leads to.

## The hosting question

The website is GitHub Pages: static files, and no code of ours running on a server. That splits the
phases cleanly.

| Phase | Server | Live | What it costs |
| --- | --- | --- | --- |
| 1. Play by link | None | No: one link per move | Nothing. Runs on GitHub Pages today |
| 2. Peer to peer (WebRTC) | Someone else's, to find each other; a relay when that fails | Yes | Little to host, a lot in reliability (below) |
| 3. Game server | Ours | Yes | A new host, a deploy, and an API to design |

**Proposed decision:** build phase 1 now, on the current host. Drop phase 2. Treat phase 3 as its own
project, on a small serverless runtime that can run `rules.js` as it is (see
[Hosting a game server](#hosting-a-game-server)). Phase 1 does not depend on that choice, so nothing
waits for it.

## No secrets, only memory

Nothing on a TIKITALA table is secret. Every chip got there in plain sight: the opening four are set
out face up, a chip from a stash is its player's own, and a moved chip was a top chip. What is under a
stack is hidden only by memory. The computer opponent is built on the same idea
([interaction.md](interaction.md#the-computer-opponent)): it starts out remembering every chip, then
forgets.

So no design can stop a player from knowing a buried chip: they can write the moves down, as they
could at a real table. What the design can do is play fair by default:

- **The honest screen.** The game never shows a buried chip until the big reveal, in any mode. This
  holds already.
- **Nothing extra on the wire.** A device is only sent what its player saw happen. In phase 1 that is
  the list of moves; in phase 3, the table as it looks now.
- **Spectators and reconnects** are where hiding really matters: someone who did not watch the game
  must not be handed what is buried. Only a server can promise that (phase 3).

## Phase 1: play by link

### How a game goes

1. **Start.** *Play a friend online* on the home screen opens **Play a friend**. *Start a game*: you
   play 0 and go first, as in every mode.
2. **Your move.** The usual turn: pick up, place.
3. **Send it.** Your panel shows *Send your move*, with **Send link** (the phone's share sheet) and
   **Copy link**. The link carries the game.
4. **Their move.** Your friend taps the link and lands in the game as 1, with the trail of your move
   and the lock where you dropped. They move and send a link back.
5. **And so on**, one link per move, until someone has five on top. The winner sends one last link,
   so the other player sees the end too, and both get the big reveal.

A game can take ten minutes or a week. Nobody has to be online at the same time, and the app the link
travels in does the notifying.

### The link

```
https://www.tikitala.com/online/#friend/1.k3x9q2mf.0246a3
                                        | |        |
                                        | |        the moves, two characters each
                                        | the game, 8 characters
                                        the format
```

- **The game** is 8 random characters from `0-9a-z`. It names the game on both devices and seeds the
  chips' random turns, so both devices draw the same table.
- **The moves** are the whole game so far, two characters per move: the stack the chip came from and
  the stack it went to, numbered as in `rules.js`, `0` to `9` and `a` for 10. `02` is a chip from 0's
  stash to the top-left spot.
- **The format**, `1`, lets a later version read old links or turn them away politely.
- **It is a fragment.** Everything after `#` stays in the browser: GitHub Pages never receives it, and
  Google Analytics leaves the fragment out of the page address it records. The game also swaps the
  address for the short `#friend/k3x9q2mf` as soon as it has read the link.
- **Size.** Two characters a move. In 1,200 simulated games between the computer levels, the median
  game ran 15 to 47 moves, a link of about 80 to 145 characters, and the longest ran 359, about 770.
  Chat apps carry links far longer.
- **Why moves, and not the table.** A list of moves can be checked (below); a table cannot. Moves also
  give the trail of the last move and the move count, and one day a replay, for free.
- **Why not [hashcodes](../hashcodes.md).** A board hashcode is made to compare tables, not to rebuild
  one: it sorts the stacks, so which spot each was on is lost, and it leaves out the stashes, whose
  turn it is and the last move. The task board suggested it for this; it does not fit.

### Checking a link

Each device keeps its own copy of the game and replays every link it opens with `rules.js`. A link is
never trusted, only checked:

| The link, against the game on this device | What happens |
| --- | --- |
| A game this device has never seen | Replayed from the first move. If every move is legal, this device takes the seat whose turn it is |
| Your game plus their move | Their move is played: trail, lock, *Your move* |
| The same as your game | Nothing changes. You opened your own link again |
| An earlier point in your game | Your game stays as it is. *That link is from earlier in this game.* |
| Anything else: an illegal move, a different history, a move made in your seat | Your game stays as it is. *This link doesn't match your game.* |

"Their move" could be more than one move only if you had no legal move and the turn came back to
them; every move after yours must still be theirs. Under the current rules that never happens (a
player with chips in their stash can always drop one, and one without has eight chips on the table,
which always leaves a move), but the check allows for it.

There is no server to keep anyone honest, and play by link does not pretend otherwise. A link is a
seat for whoever's turn it is: forward it, and someone else plays your move. Between friends that is
fine. Anything more is what phase 3 is for.

### On this device

- Games with friends are saved in `localStorage` under `tikitala.online.friend.v1`. For each game: the
  game's 8 characters, its moves, which player you are, whether you have sent your last move, and when
  it last changed. The table itself is rebuilt from the moves every time.
- Finished games stay, so you can see the reveal again. The 20 most recently changed games are kept.

### Screens

**Home.** A third choice, between *Play the computer* and *Pass & play*: **Play a friend online**
(secondary, the friends icon), *Send a link. No sign-up.* With games waiting on you: *Your move in 2
games*. With games only waiting on them: *Waiting for their move*. It always opens **Play a friend**.

**Play a friend.** Chalk ground, as screen 7 ([foundations.md](foundations.md#surfaces)). Back, the
title, and one line: *You play 0 and go first. Make your move, then send the link. Their move comes
back the same way.* Then:

- **Start a game** (primary), *You go first*.
- **Your games**, most recently changed first. Each row says *Your move*, *Their move*, *You win* or
  *They win*, then the score (yours first), the number of moves and the day. Rows waiting on you are
  lime, the color of *your move*. Tapping a row opens the game.
- Footer: *No accounts, no downloads. The link opens the game in any browser.*

**The game.** The same screen as every mode, header *vs Friend*, panels *You · 0* and *Friend · 1*
(or the other way round, for the friend). Once your move is made, your panel shows:

| State | Headline | Instruction | Buttons |
| --- | --- | --- | --- |
| Not sent yet | *Send your move* (lime) | *Your friend plays next: send them the link. Their move comes back the same way.* | **Send link**, **Copy link** |
| Sent | *Their move* (muted, like the computer's move) | *Their move comes back as a link. Lost yours? Send it again.* | The same |

"Sent" means the share sheet finished or the link was copied; nothing can tell whether it arrived. The
table is not interactive while you wait.

**A friend who has never played** lands straight in the game, on *Your move*, where every turn says
what to do. Help (?) opens the lessons; with a friend's game waiting, the last lesson's button is
**Back to your game** instead of *Play the computer*.

**The end.** When their winning move arrives, the winning table shows first (*They have five*), then
the reveal, as when the computer wins. The game-over screen reads *You win* or *They win*. If you made
the winning move and have not sent it, **Send link** comes first, since your friend has not seen the
end; otherwise **Rematch** does. **Rematch** starts a new game in which you play 0 and go first.

### Copy

| Where | English | Português (Brasil) |
| --- | --- | --- |
| Home choice | Play a friend online · Send a link. No sign-up. | Jogar com alguém · Mande um link. Sem cadastro. |
| Home, games in progress | Your move in 2 games · Waiting for their move | Sua vez em 2 partidas · Esperando resposta |
| Play a friend | Play a friend · You play 0 and go first. Make your move, then send the link. Their move comes back the same way. | Jogar com alguém · Você fica com o 0 e começa. Faça sua jogada e mande o link. A resposta volta do mesmo jeito. |
| Start | Start a game · You go first | Começar uma partida · Você começa |
| Your games | Your games · 3–2 · 14 moves · Dec 14 | Suas partidas · 3–2 · 14 jogadas · 14 de dez. |
| Footer | No accounts, no downloads. The link opens the game in any browser. | Sem conta e sem download. O link abre o jogo em qualquer navegador. |
| Header, panels | vs Friend · You · 0 · Friend · 1 | Partida por link · Você · 0 · Oponente · 1 |
| Not sent | Send your move · Your friend plays next: send them the link. Their move comes back the same way. | Mande sua jogada · Mande o link. A resposta volta do mesmo jeito. |
| Sent | Their move · Their move comes back as a link. Lost yours? Send it again. | Esperando resposta · A resposta chega por link. O seu se perdeu? Mande de novo. |
| Buttons | Send link · Copy link | Mandar link · Copiar link |
| The message with the link | Let's play TIKITALA. I made the first move; now it's yours. / Your move in our TIKITALA game. / Five on top: I won our TIKITALA game. Come and see the big reveal. | Vamos jogar TIKITALA? Já fiz a primeira jogada, agora é sua vez. / Sua vez na nossa partida de TIKITALA. / Cinco no topo: ganhei a nossa partida de TIKITALA. Venha ver a grande revelação. |
| Links that don't fit | That link is from earlier in this game. / This link doesn't match your game. / This link is broken. Ask for it again. | Esse link é de uma jogada anterior. / Esse link não bate com a sua partida. / Esse link está quebrado. Peça de novo. |
| Their win | They have five · They win · They got 5 on top. You had 3. | Oponente fez cinco · Oponente venceu · 5 no topo. Você tinha 3. |
| Your win | You win · 5 on top. Your friend had 3. | Você venceu · 5 no topo. Oponente tinha 3. |
| Last lesson | Back to your game | Voltar para a partida |

Portuguese has no gender-neutral word for "friend" (*amigo*, *amiga*), so it follows the
[translation guide](translation.md#voice): the other side is *Oponente*, with no article, or is left
out (*Esperando resposta*, "waiting for a reply"). *Jogar com alguém* ("play with someone") names the
mode. These are new strings, for review with the others.

### What phase 1 leaves out

- **Names.** The link arrives in a chat that already says who sent it, and a name in a link lives on
  in chat logs and browser histories.
- **Being told your friend has moved.** The app the link arrives in does that.
- **Playing someone new.** Matching strangers needs a server.
- **Proof against cheating.** See [Checking a link](#checking-a-link).

### Tests

On `main`, in `tests/online`:

- `link.test.mjs` (new) covers the link format, the replay and every row of the table under
  [Checking a link](#checking-a-link).
- `i18n.test.mjs` builds the who-did-what keys from a list of sides; `friend` joins `you`, `computer`
  and `player` in it.
- `layout.check.mjs` gains the new states: home with friend games, Play a friend with games in every
  state, *Send your move*, *Their move*, and both game-over screens.

## Phase 2: peer to peer, not recommended

WebRTC connects two browsers directly, but first they swap an offer and an answer. Without a server
of ours, people would swap them by hand. In practice:

- **The codes are long.** An offer is one to a few kilobytes of text, not something to read out or
  type, and two of them must cross before the first move.
- **Both people must be there at once**, on the page. Phones suspend pages in the background, and
  switching to a chat app to paste the answer can drop the connection being set up.
- **It fails on many mobile networks.** Phones behind carrier-grade NAT often cannot connect
  directly; the fix is a relay (TURN), which is a server.
- **It still needs someone else's server** (STUN) to find each other, which the privacy policy would
  have to name, and each player learns the other's IP address.

It buys live play with a harder start than phase 1, and it is least reliable on the phones the game is
designed for. When live play matters, phase 3 does it properly.

## Phase 3: a game server

### The API spec needs rework first

`api-doc/5visible-api.yml` describes a stateless engine: the client sends a board and a move, and gets
the next board back. It cannot host a game between two people:

- **There is no game.** No game id, no seats, and no way for one player to see the other's move.
- **The client holds the truth.** `PATCH /games` rebuilds the table from hashcodes the client sends,
  so a client can send any table it likes.
- **It sends buried chips.** Each stack's `hashcode` in `board-view` holds its second and third chips
  (bits 3 and 4, [hashcodes.md](../hashcodes.md)), so the visible board view is not.

`golang/board.go` is also behind the game online: it has no opening setup, no rule against moving a
lone chip to an empty spot, lets a chip be dropped back where it came from, has no pass when a player
has no legal move, and adds a rule `rules.js` does not have (nothing moves off the table while fewer
than three stacks are on it).

What phase 3 needs instead:

| Call | What it does |
| --- | --- |
| `POST /games` | Creates a game. Returns its id, a 4-character join code and a seat token for 0 |
| `POST /games/join` with `{ code }` | Takes seat 1. Returns its seat token |
| `GET /games/{id}` | The table as the caller's seat sees it: each stack's count and top chip, both stash counts, whose turn, the lock, the last move. The whole table only once the game is over |
| `POST /games/{id}/moves` with `{ from, to }` | Plays a move for the seat token's player, checked against the rules |
| `WebSocket /games/{id}/live` | Pushes every move to both seats, and whether the other player is there (screen 7's *Waiting*) |

Seat tokens are random, kept in `localStorage`, and are the only identity: no accounts. A player who
reconnects, or opens the game on a new device, gets the table, not the history: what they forgot stays
forgotten.

### Hosting a game server

| Option | Rules | Live updates | Cost and upkeep |
| --- | --- | --- | --- |
| **Cloudflare Workers and Durable Objects**, one object per game | Runs `rules.js` unchanged: one rule set, on both sides | WebSockets that sleep between moves, so a quiet game costs nothing | The free plan includes SQLite-backed Durable Objects. A new account and a deploy step |
| A container running the Go engine (Fly.io, Cloud Run, Render) | `board.go` must first catch up with `rules.js`, then be kept in step | WebSockets | Pays for idle time, or wakes slowly |
| Firebase or Supabase, with no server code | The database cannot check a TIKITALA move, so clients are trusted, or server code comes back | Built in | Free tiers, and a large SDK in a page that has no dependencies |

**Recommendation:** Cloudflare Workers and Durable Objects, on a subdomain such as
`play.tikitala.com`. The page stays plain HTML and JavaScript; the browser's own `WebSocket` is the only
client it needs. Check the free plan's current limits before committing.

## Across all phases

| | Phase 1 | Phase 3 |
| --- | --- | --- |
| Nicknames | None: the chat says who sent the link | Optional, per game, kept on the server. Never an account |
| Invite and share | Share sheet, or copy, one link per move | Link, code and QR code, as in [screen 7](screens.md#7-invite-a-friend) |
| Buried chips | The honest screen; the link holds only moves | Each seat gets its own view; spectators and reconnects get the table, not its history |
| Rematch | A new game; whoever taps Rematch plays 0 | Offered in the same game; the other player goes first |

## Open decisions

For the project owner:

- **Drop phase 2?** Recommended, for the reasons above.
- **Phase 3's host.** Cloudflare is recommended; it means a new account and a deploy outside GitHub
  Pages.
- **The Portuguese strings** in [Copy](#copy), above all *Jogar com alguém* for the mode.
