// Tests for playing a friend by link (js/link.js in the gh-pages "online" folder): the link format,
// the replay, and what a link means for the game a device already has
// (docs/online/play-a-friend.md#checking-a-link).
//
// Run with Node 18 or later, from the 5visible folder:
//   node --test tests/online/link.test.mjs
// Set TIKITALA_ONLINE to the online folder if the two checkouts are not side by side.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const folder = [
  process.env.TIKITALA_ONLINE,
  resolve(here, '../../../tikitala.com/online'),
  resolve(here, '../../../online'),
].filter(Boolean).find((p) => existsSync(join(p, 'js', 'link.js')));
if (!folder) throw new Error('Cannot find the online folder. Set TIKITALA_ONLINE.');
const R = await import(pathToFileURL(join(folder, 'js', 'rules.js')).href);
const L = await import(pathToFileURL(join(folder, 'js', 'link.js')).href);

function seeded(seed) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
}

// a game played with random legal moves: { id, moves, game }
function played(seed, count) {
  const rnd = seeded(seed);
  const id = L.newId(rnd);
  let game = L.replay(id, []).game;
  const moves = [];
  while (moves.length < count && game.winner === null) {
    const legal = R.legalMoves(game);
    const m = legal[Math.floor(rnd() * legal.length)];
    moves.push(m);
    game = R.play(game, m[0], m[1]);
  }
  return { id, moves, game };
}

function finished(seed) {
  for (let s = seed; ; s++) {
    const g = played(s, 400);
    if (g.game.winner !== null) return g;
  }
}

test('a game is 8 characters from 0-9a-z', () => {
  const rnd = seeded(1);
  for (let k = 0; k < 200; k++) assert.match(L.newId(rnd), /^[0-9a-z]{8}$/);
  assert.ok(L.isId('k3x9q2mf'));
  for (const bad of ['k3x9q2m', 'k3x9q2mf0', 'K3X9Q2MF', 'k3x9q2m.', '', null, 12345678]) assert.ok(!L.isId(bad), String(bad));
});

test('both devices draw the same table from the same game', () => {
  const a = L.replay('k3x9q2mf', []).game;
  const b = L.replay('k3x9q2mf', []).game;
  assert.deepEqual(a, b);
  const c = L.replay('zzzzzzzz', []).game;
  assert.notDeepEqual(a.stacks.flat().map((x) => x.r), c.stacks.flat().map((x) => x.r), 'another game turns its chips differently');
  for (const s of a.stacks) for (const x of s) assert.ok(x.r >= -30 && x.r <= 30);
  const r = L.seeded('k3x9q2mf');
  for (let k = 0; k < 1000; k++) { const v = r(); assert.ok(v >= 0 && v < 1); }
});

test('two characters a move, with a for stack 10', () => {
  assert.equal(L.encodeMoves([[0, 2], [1, 10], [10, 4]]), '021aa4');
  assert.deepEqual(L.decodeMoves('021aa4'), [[0, 2], [1, 10], [10, 4]]);
  assert.deepEqual(L.decodeMoves(''), []);
  for (const bad of ['0', '02b', '0x', '02 ', null]) assert.equal(L.decodeMoves(bad), null, String(bad));
});

test('a link is read back as it was written', () => {
  const g = played(3, 12);
  const hash = L.linkHash(g.id, g.moves);
  assert.ok(hash.startsWith('friend/1.' + g.id + '.'));
  assert.equal(hash.length, 'friend/1.'.length + 8 + 1 + 2 * g.moves.length);
  assert.deepEqual(L.parseLink(hash.slice('friend/'.length)), { id: g.id, moves: g.moves });
});

test('links that cannot be read', () => {
  for (const bad of ['2.k3x9q2mf.02', '1.k3x9q2m.02', '1.k3x9q2mf.', '1.k3x9q2mf.0', '1.k3x9q2mf.02.46', 'k3x9q2mf', '']) {
    assert.equal(L.parseLink(bad), null, bad);
  }
});

test('a replay is the game the rules play', () => {
  const g = played(5, 30);
  const again = L.replay(g.id, g.moves);
  assert.deepEqual(again.game, g.game);
  assert.equal(again.movers.length, g.moves.length);
  assert.deepEqual(again.movers.slice(0, 4), [0, 1, 0, 1], 'players take turns');
});

test('a replay with an illegal move is no game', () => {
  const g = played(7, 10);
  assert.equal(L.replay(g.id, [...g.moves, [1 - g.game.turn, 2]]), null, 'a chip from the other stash');
  assert.equal(L.replay(g.id, [[0, 0]]), null, 'onto a stash');
  const done = finished(11);
  assert.equal(L.replay(done.id, [...done.moves, R.legalMoves({ ...done.game, winner: null })[0]]), null, 'a move after the game is won');
});

test('the seat a new device takes', () => {
  const g = played(13, 7);
  assert.equal(L.seatOf(L.replay(g.id, g.moves)), g.game.turn, 'whoever moves next');
  const done = finished(17);
  const r = L.replay(done.id, done.moves);
  assert.equal(L.seatOf(r), 1 - r.movers[r.movers.length - 1], 'once it is over: the player who did not move last');
});

test('what a link means for the game on this device', () => {
  const g = played(19, 9);          // nine moves: 0 made the last one, so this device, waiting for it, is 1
  const { id, moves } = g;
  assert.equal(moves.length, 9);
  const mine = { moves: moves.slice(0, 8), me: 1 };

  const fresh = L.check(id, null, moves);
  assert.equal(fresh.status, 'new');
  assert.deepEqual(fresh.game, g.game);

  assert.equal(L.check(id, mine, moves).status, 'theirs', 'your game plus their move');
  assert.equal(L.check(id, { moves, me: 1 }, moves).status, 'same');
  assert.equal(L.check(id, { moves, me: 1 }, moves.slice(0, 6)).status, 'older');
  assert.equal(L.check(id, { moves: moves.slice(0, 8), me: 0 }, moves).status, 'mismatch', 'a move made in your seat');

  const other = R.legalMoves(L.replay(id, moves.slice(0, 8)).game).find(([f, t]) => f !== moves[8][0] || t !== moves[8][1]);
  const fork = [...moves.slice(0, 8), other];
  assert.equal(L.check(id, { moves: fork, me: 1 }, moves).status, 'mismatch', 'a different history');
  assert.equal(L.check(id, mine, [...moves.slice(0, 8), [0, 0]]).status, 'broken');
});
