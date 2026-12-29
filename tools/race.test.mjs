import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, BOOST, createRace, FINISH, place, STAR_COUNT, steer } from '../src/games/racing/race.js';
import { shuffle } from '../src/core/game-api.js';

test('every lane gets stars and adjacent stars require a direction change', () => {
  const race = createRace(shuffle);
  assert.equal(race.stars[0].lane, 0);
  for (const lane of [-1, 0, 1]) {
    assert.equal(race.stars.filter(s => s.lane === lane).length, STAR_COUNT / 3);
  }
  for (let i = 1; i < STAR_COUNT; i++) assert.notEqual(race.stars[i - 1].lane, race.stars[i].lane);
});

test('a driver can finish without steering and cannot drive off the track', () => {
  const race = createRace(shuffle);
  for (let i = 0; i < 40 * 60; i++) advance(race, 1 / 60);
  assert.equal(race.distance, FINISH);
  assert.equal(race.score, STAR_COUNT / 3);
  assert.equal(advance(race, 1 / 60), false);
  steer(race, -2);
  assert.equal(race.target, -1);
  steer(race, 2);
  assert.equal(race.target, 1);
});

test('steering towards every star gives one boost per star and wins at different frame rates', () => {
  for (const fps of [20, 60, 120]) {
    const race = createRace(shuffle);
    let boosts = 0;
    for (let i = 0; i < 30 * fps; i++) {
      if (race.stars.length) steer(race, race.stars[0].lane);
      if (advance(race, 1 / fps)) {
        assert.equal(race.boost, BOOST);
        boosts++;
      }
    }
    assert.equal(boosts, STAR_COUNT);
    assert.equal(race.distance, FINISH);
    assert.equal(place(race), 1);
  }
});

test('a rival stays in view until the final stretch on a perfect drive', () => {
  const race = createRace(lanes => lanes);
  for (let i = 0; i < 20 * 60 && race.distance < FINISH - 78; i++) {
    steer(race, race.stars[0].lane);
    advance(race, 1 / 60);
    assert.ok(race.rivals.some(car => car.distance > race.distance - 4));
  }
});
