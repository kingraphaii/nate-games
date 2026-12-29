import test from 'node:test';
import assert from 'node:assert/strict';
import { CUPS, readCup, finishLeg } from '../src/games/racing/cups.js';
import { TRACKS } from '../src/games/racing/track.js';

test('each championship uses three tracks and the two championships cover every track', () => {
  assert.equal(CUPS.length, 2);
  for (const cup of CUPS) assert.equal(cup.tracks.length, 3);
  assert.deepEqual(CUPS.flatMap(c => c.tracks).sort(), TRACKS.map(t => t.id).sort());
});

test('a saved cup can resume at the next race and always gives points', () => {
  const first = finishLeg(readCup(), 3, [30, 40]);
  assert.deepEqual(first.save, { scores: [1, 2, 3], best: 0 });
  const second = finishLeg(readCup(JSON.parse(JSON.stringify(first.save))), 2, [40, 30]);
  assert.equal(second.rank, 3);
  assert.equal(second.points, 3);
  assert.equal(second.leg, 2);
  const result = finishLeg(second.save, 1, [30, 40]);
  assert.equal(result.rank, 1);
  assert.equal(result.points, 6);
  assert.equal(result.leg, 3);
  assert.deepEqual(result.save, { scores: [0, 0, 0], best: 6 });
});

test('the best total survives a new championship and a damaged save', () => {
  let current = readCup();
  for (let i = 0; i < 3; i++) current = finishLeg(current, 1, [100, 200]).save;
  assert.equal(current.best, 9);
  for (let i = 0; i < 3; i++) current = finishLeg(current, 3, [100, 200]).save;
  assert.equal(current.best, 9);
  for (const scores of [[-1, 2, 5], [2, 1, 1], [5, 3, 4, 0], null, 'bad']) {
    assert.deepEqual(readCup({ scores, best: 9 }), current);
  }
  assert.deepEqual(readCup(null), readCup());
});
