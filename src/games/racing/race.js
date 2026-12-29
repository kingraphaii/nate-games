/** Distances in metres, time in seconds, lanes -1 (left), 0 and 1 (right). */
const SPACING = 26;
export const STAR_COUNT = 12;
export const FINISH = SPACING * (STAR_COUNT + 1);
export const BOOST = 1.3;
const AIR_TIME = 1.2;
export const UNLOCK_AT = [1, 3, 6, 8, 10, 12];

export function unlockedCount(finishes) {
  return 3 + UNLOCK_AT.filter(n => finishes >= n).length;
}

export function createRace(shuffle, features = []) {
  // Start straight ahead. Each group visits all lanes, so every lane gets a turn.
  const lanes = [0, ...shuffle([-1, 1])];
  while (lanes.length < STAR_COUNT) {
    const next = shuffle([-1, 0, 1]);
    if (lanes.at(-1) === next[0]) next.push(next.shift());
    lanes.push(...next);
  }
  return {
    distance: 0, lane: 0, target: 0, boost: 0, score: 0,
    features: [...features].sort((a, b) => a.distance - b.distance),
    event: null, reaction: null, jump: 0, airTime: 0, magnet: 0, turbo: 0,
    stars: lanes.map((lane, i) => ({ lane, distance: (i + 1) * SPACING })),
    rivals: [
      { lane: -1, distance: 7, speed: 11.55 },
      { lane: 1, distance: 13, speed: 12.25 },
    ],
  };
}

export function place(race) {
  return 1 + race.rivals.filter(car => car.distance > race.distance).length;
}

export function steer(race, lane) {
  race.target = Math.max(-1, Math.min(1, Math.round(lane)));
}

function updateFeatures(race, dt) {
  race.magnet = Math.max(0, race.magnet - dt);
  race.turbo = Math.max(0, race.turbo - dt);
  race.airTime = Math.max(0, race.airTime - dt);
  const t = race.airTime / AIR_TIME;
  race.jump = 4 * t * (1 - t);

  if (race.reaction) {
    race.reaction.age += dt;
    if (race.reaction.age >= .85) race.reaction = null;
  }
  const next = race.features[0];
  if (!next) return;
  const gap = next.distance - race.distance;
  if (next.type === 'jump') {
    if (gap > 3) return;
    race.airTime = AIR_TIME;
  } else {
    if (gap < -3) {
      race.features.shift();
      return;
    }
    if (gap > 4 || Math.abs(next.lane - race.lane) > .65) return;
    if (next.type === 'magnet') race.magnet = 3.5;
    else if (next.type === 'turbo') race.turbo = 2;
    else {
      if (gap > 2 || race.jump > .1) return;
      race.reaction = { type: next.type, lane: next.lane, age: 0 };
    }
  }
  race.event = next.type;
  race.features.shift();
}

/** Advance the simulation. Return true once for each star the child collects. */
export function advance(race, dt) {
  race.event = null;
  if (race.distance >= FINISH) return false;
  const travel = dt * 11 + Math.min(dt, race.boost) * 6 + Math.min(dt, race.turbo) * 4;
  race.distance = Math.min(FINISH, race.distance + travel);
  race.boost = Math.max(0, race.boost - dt);
  race.lane += (race.target - race.lane) * (1 - Math.exp(-10 * dt));
  updateFeatures(race, dt);

  // Leave space for the player to overtake. The rivals never block a lane.
  for (const car of race.rivals) {
    // The faster rival can catch up in the slipstream until the last three sections.
    const gap = race.distance - car.distance;
    const draft = car === race.rivals[1] && race.distance < FINISH - 3 * SPACING
      ? Math.min(5, Math.max(0, 2 * gap)) : 0;
    car.distance += (car.speed + draft) * dt;
    const side = car === race.rivals[0] ? -1 : 1;
    const moveOver = race.target === side && Math.abs(car.distance - race.distance) < 10;
    car.lane += ((moveOver ? 0 : side) - car.lane) * (1 - Math.exp(-6 * dt));
  }

  const star = race.stars[0];
  if (!star) return false;
  const gap = star.distance - race.distance;
  // The front of the car reaches a star before the rear bumper. Allow late taps.
  if (gap <= 4 && gap >= -2 && (race.magnet > 0 || Math.abs(star.lane - race.lane) < .55)) {
    race.stars.shift();
    race.score++;
    race.boost = BOOST;
    return true;
  }
  if (gap < -2) race.stars.shift();
  return false;
}
