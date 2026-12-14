// Playing a friend by link (see docs/online/play-a-friend.md in 5visible). Pure functions and plain
// data: no DOM.
//
// A link carries a whole game: #friend/1.<game>.<moves>. The game is 8 characters from 0-9a-z; it
// names the game on both devices and seeds the chips' turns, so both draw the same table. Each move is
// two characters, the stack the chip came from and the stack it went to: 0 to 9, and a for 10.
// A link is never trusted: every one is replayed with the rules before it is taken.

import { newGame, play } from './rules.js';

export const FORMAT = '1';
const STACKS = '0123456789a';
const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyz';
const GAME = /^[0-9a-z]{8}$/;

export function isId(id) {
  return typeof id === 'string' && GAME.test(id);
}

export function newId(random = Math.random) {
  let id = '';
  for (let k = 0; k < 8; k++) id += LETTERS[Math.floor(random() * LETTERS.length)];
  return id;
}

// the same numbers, in the same order, on every device that has the game's id (FNV-1a, then mulberry32)
export function seeded(id) {
  let h = 2166136261;
  for (let k = 0; k < id.length; k++) h = Math.imul(h ^ id.charCodeAt(k), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), a | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function encodeMoves(moves) {
  return moves.map(([from, to]) => STACKS[from] + STACKS[to]).join('');
}

// [[from, to], ...], or null if the text is not a list of moves
export function decodeMoves(text) {
  if (typeof text !== 'string' || text.length % 2) return null;
  const out = [];
  for (let k = 0; k < text.length; k += 2) {
    const from = STACKS.indexOf(text[k]);
    const to = STACKS.indexOf(text[k + 1]);
    if (from < 0 || to < 0) return null;
    out.push([from, to]);
  }
  return out;
}

// plays a game from its first move: { game, movers }, where movers[k] is the player who made move k,
// or null if any move is illegal
export function replay(id, moves) {
  let game = newGame(seeded(id));
  const movers = [];
  for (const [from, to] of moves) {
    movers.push(game.turn);
    try { game = play(game, from, to); } catch (e) { return null; }
  }
  return { game, movers };
}

// the part of the address after '#'
export function linkHash(id, moves) {
  return 'friend/' + FORMAT + '.' + id + '.' + encodeMoves(moves);
}

// reads what follows '#friend/' in a link: { id, moves }, or null if it is not a link we can read
export function parseLink(text) {
  const parts = String(text).split('.');
  if (parts.length !== 3 || parts[0] !== FORMAT || !isId(parts[1])) return null;
  const moves = decodeMoves(parts[2]);
  return moves && moves.length ? { id: parts[1], moves } : null;
}

// the seat a device takes when a link brings it a game it has never seen: whoever's turn it is, or,
// once the game is over, the player who did not make the last move
export function seatOf({ game, movers }) {
  return game.winner === null ? game.turn : 1 - movers[movers.length - 1];
}

const startsWith = (list, head) => head.length <= list.length && head.every(([f, t], k) => list[k][0] === f && list[k][1] === t);

// What a link means for this device. `mine` is the game this device has ({ moves, me }) or null.
// status: 'new' (a game never seen here), 'theirs' (your game plus their move), 'same', 'older'
// (an earlier point in your game), 'mismatch' (anything else) or 'broken' (an illegal move).
// For 'new' and 'theirs' the replayed game comes along: { status, game, movers }.
export function check(id, mine, moves) {
  const played = replay(id, moves);
  if (!played) return { status: 'broken' };
  if (!mine) return { status: 'new', ...played };
  const had = mine.moves;
  if (had.length === moves.length && startsWith(moves, had)) return { status: 'same' };
  if (startsWith(had, moves)) return { status: 'older' };
  if (startsWith(moves, had) && played.movers.slice(had.length).every((p) => p !== mine.me)) return { status: 'theirs', ...played };
  return { status: 'mismatch' };
}
