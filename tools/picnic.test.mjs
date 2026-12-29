import test from 'node:test';
import assert from 'node:assert/strict';
import { FRIENDS, WORLDS, GOAL, loadPicnic, catchFruit, nextWorld, chooseFriend } from '../src/games/picnic/picnic.js';

test('a first picnic starts immediately in the valley with Longneck', () => {
  const game = loadPicnic();
  assert.equal(game.world, 'valley');
  assert.equal(game.unlocked, 1);
  assert.equal(FRIENDS[game.friend], 'Longneck');
  assert.equal(game.count, 0);
  assert.deepEqual(game.stamps, []);
});

test('old saves retain the fruit and all previously hatched species', () => {
  const old = { friend: 0, count: 2, fruit: ['orange', 'plum'] };
  const game = loadPicnic(old, 12);
  assert.equal(game.unlocked, 3);
  assert.equal(game.friend, 0);
  assert.equal(game.count, 2);
  assert.deepEqual(game.fruit, old.fruit);
  assert.equal(loadPicnic({ friend: 2 }).unlocked, 3);
  assert.equal(loadPicnic({ friend: 1 }, 1).unlocked, 2);
});

test('five catches unlock the next friend even when the player changes dinosaur or world', () => {
  let game = loadPicnic();
  const tour = new Set();
  for (let friend = 1; friend < FRIENDS.length; friend++) {
    tour.add(game.world);
    assert.equal(chooseFriend(game, friend), false);
    for (let i = 1; i < GOAL; i++) {
      assert.equal(catchFruit(game, 'apple'), false);
      assert.equal(game.count, i);
    }
    assert.equal(chooseFriend(game, 0), true);
    game.world = nextWorld(game.world);
    game = loadPicnic(JSON.parse(JSON.stringify(game)));
    assert.equal(game.count, GOAL - 1);
    assert.equal(catchFruit(game, 'orange'), true);
    assert.equal(game.friend, friend);
    assert.equal(game.unlocked, friend + 1);
    assert.ok(game.stamps.includes(game.world));
    assert.equal(game.count, 0);
    assert.deepEqual(game.fruit, []);
  }
  assert.equal(tour.size, 5);
  assert.equal(game.stamps.length, WORLDS.length);
  assert.equal(game.unlocked, 9);
  for (let i = 0; i < GOAL; i++) catchFruit(game, 'apple');
  assert.equal(game.unlocked, 9);
  assert.equal(game.friend, 0);
  assert.equal(game.stamps.length, 5);
  assert.equal(chooseFriend(game, 8), true);
  assert.equal(loadPicnic(game).friend, 8);
});

test('damaged progress cannot select missing art or fill a basket with unknown fruit', () => {
  const game = loadPicnic({ friend: 100, unlocked: -1, count: 2, fruit: ['???', 'apple'],
    stamps: ['snow', 'snow', 'missing'], world: 'missing' });
  assert.deepEqual(game.stamps, ['snow']);
  assert.equal(game.world, 'valley');
  assert.equal(game.friend, 0);
  assert.equal(game.unlocked, 1);
  assert.deepEqual(game.fruit, ['apple', 'apple']);
  assert.equal(loadPicnic({ count: GOAL }).count, 0);
  assert.equal(chooseFriend(game, -1), false);
  assert.equal(chooseFriend(game, .5), false);
});
