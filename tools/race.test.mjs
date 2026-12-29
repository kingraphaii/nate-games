import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, BOOST, createRace, FINISH, performAction, place, STAR_COUNT, steer, unlockedCount } from '../src/games/racing/race.js';
import { coursePath } from '../src/games/racing/road.js';
import { TRACKS } from '../src/games/racing/track.js';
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

test('every finish counts towards a car, regardless of place', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 100].map(unlockedCount), [3, 4, 4, 5, 5, 5, 6, 6, 7, 8, 9, 9]);
});

test('a ramp launches each lane once and the car lands automatically', () => {
  const course = [{ type: 'jump', distance: 18 }];
  for (const lane of [-1, 0, 1]) {
    const race = createRace(shuffle, course);
    steer(race, lane);
    let launches = 0;
    let peak = 0;
    let airFrames = 0;
    for (let frame = 0; frame < 180; frame++) {
      advance(race, 1 / 60);
      if (race.event === 'jump') launches++;
      if (race.jump > 0) airFrames++;
      peak = Math.max(peak, race.jump);
    }
    assert.equal(launches, 1);
    assert.ok(peak > .99 && peak <= 1);
    assert.ok(airFrames >= 71 && airFrames <= 72);
    assert.equal(race.jump, 0);
    assert.equal(race.features.length, 0);
  }
  assert.equal(course.length, 1);
});

test('a late lane change can collect a turbo, which adds speed for two seconds', () => {
  const race = createRace(shuffle, [{ type: 'turbo', lane: 1, distance: 11 }]);
  for (let i = 0; i < 60; i++) advance(race, 1 / 60);
  assert.equal(race.turbo, 0);
  steer(race, 1);
  for (let i = 0; i < 10 && !race.turbo; i++) advance(race, 1 / 60);
  assert.equal(race.event, 'turbo');
  assert.equal(race.turbo, 2);
  const start = race.distance;
  for (let i = 0; i < 121; i++) advance(race, 1 / 60);
  assert.equal(race.event, null);
  assert.equal(race.turbo, 0);
  assert.ok(race.distance - start > 11 * 2.1);
});

test('a missed pickup clears the lane and a magnet collects distant stars until it expires', () => {
  for (const fps of [20, 60, 120]) {
    const race = createRace(lanes => lanes, [
      { type: 'turbo', lane: 1, distance: 11 },
      { type: 'magnet', lane: 0, distance: 39 },
      { type: 'jump', distance: 65 },
    ]);
    const events = [];
    for (let i = 0; i < 40 * fps; i++) {
      advance(race, 1 / fps);
      if (race.event) events.push(race.event);
    }
    assert.deepEqual(events, ['magnet', 'jump']);
    assert.equal(race.distance, FINISH);
    assert.equal(race.score, STAR_COUNT / 3 + 2);
    assert.equal(race.magnet, 0);
  }
});

test('all tracks give a hands-free jump, a power-up and a finish, and reward steering', () => {
  for (const course of TRACKS) {
    for (const follow of [false, true]) {
      const race = createRace(lanes => lanes, course.features);
      const events = new Set();
      for (let i = 0; i < 40 * 60 && race.distance < FINISH; i++) {
        if (follow && race.stars.length) steer(race, race.stars[0].lane);
        advance(race, 1 / 60);
        if (race.event) events.add(race.event);
      }
      assert.equal(race.distance, FINISH, course.id);
      assert.ok(events.has('jump'), course.id);
      if (follow) {
        assert.equal(race.score, STAR_COUNT, course.id);
        assert.equal(place(race), 1, course.id);
      } else {
        assert.ok(events.has('magnet') || events.has('turbo'), course.id);
      }
    }
  }
});

test('toy obstacles react once on contact, without a penalty or extra input', () => {
  for (const type of ['cone', 'splash', 'ball']) {
    const race = createRace(a => a, [{ type, lane: 0, distance: 14 }, { type, lane: 1, distance: 40 }]);
    const clear = createRace(a => a);
    const hits = [];
    for (let i = 0; i < 30 * 60; i++) {
      advance(race, 1 / 60);
      advance(clear, 1 / 60);
      if (race.event) hits.push(race.reaction.type);
      assert.equal(race.distance, clear.distance);
    }
    assert.deepEqual(hits, [type]);
    assert.equal(race.reaction, null);
    assert.equal(race.score, clear.score);
  }
});

test('guided races freeze at three actions and finish with three clicks on every track', () => {
  for (const course of TRACKS) {
    for (const fps of [15, 60, 120]) {
      for (const order of [a => a, a => a.reverse()]) {
        const race = createRace(order, course.features, { guided: true });
        const clicks = [];
        for (let i = 0; i < 40 * fps && race.distance < FINISH; i++) {
          advance(race, 1 / fps);
          if (!race.action) continue;
          const paused = structuredClone(race);
          for (let frame = 0; frame < fps * 3; frame++) advance(race, 1 / fps);
          assert.deepEqual(race, paused);
          const action = race.action;
          clicks.push(action);
          assert.ok(performAction(race));
          assert.equal(performAction(race), false);
          assert.equal(race.action, null);
          if (action === 'jump') {
            for (let f = 0; f < fps / 2; f++) advance(race, 1 / fps);
            assert.ok(race.jump > 0);
          } else if (action === 'turbo') {
            assert.ok(race.turbo >= 2);
          } else {
            assert.equal(race.target, race.stars[0].lane);
            assert.equal(action, race.target > paused.lane ? 'right' : 'left');
            const lane = race.target;
            advance(race, 1 / fps);
            assert.equal(race.target, lane, course.id + ' must keep the chosen direction');
          }
        }
        assert.match(clicks.join(' '), /^jump (left|right) turbo$/);
        assert.equal(race.distance, FINISH, course.id);
        assert.equal(race.score, STAR_COUNT, course.id);
        assert.equal(place(race), 1, course.id);
      }
    }
  }
});

test('one arrow press takes control, then automatic steering returns', () => {
  const race = createRace(a => a, TRACKS[0].features, { guided: true });
  steer(race, -1);
  for (let i = 0; i < 40; i++) advance(race, 1 / 60);
  assert.ok(race.lane < -.95);
  for (let i = 0; i < 90; i++) advance(race, 1 / 60);
  assert.equal(race.score, 1);
  assert.ok(Math.abs(race.lane) < .05);
});

test('the 3D car heading and pitch follow the road across all six courses', () => {
  for (const course of TRACKS) {
    const path = coursePath(course);
    for (let d = 0; d <= FINISH; d += 3) {
      const p = path(d);
      const a = path(d - .001);
      const b = path(d + .001);
      assert.equal(p.z, -d);
      assert.ok(Math.abs(p.yaw + Math.atan2(b.x - a.x, a.z - b.z)) < .00001);
      assert.ok(Math.abs(p.pitch - Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, a.z - b.z))) < .00001);
    }
  }
});

test('a driver already in the right lane can activate a magnet instead of a redundant turn', () => {
  const race = createRace(a => a, TRACKS[0].features, { guided: true });
  for (let i = 0; i < 1200; i++) {
    if (race.distance >= 125) steer(race, 1);
    advance(race, 1 / 60);
    if (race.action === 'jump') performAction(race);
    if (race.action) break;
  }
  assert.equal(race.action, 'magnet');
  assert.ok(performAction(race));
  assert.ok(race.magnet > 0);
});

test('invalid pointer coordinates cannot send a car off the track before the first frame', () => {
  const race = createRace(a => a);
  steer(race, NaN);
  advance(race, 1 / 60);
  assert.equal(race.lane, 0);
});
