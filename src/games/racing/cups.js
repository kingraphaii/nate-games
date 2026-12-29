export const CUPS = [
  { id: 'sunny', title: 'Sunny Cup', tracks: ['hills', 'bay', 'snow'] },
  { id: 'moon', title: 'Moon Cup', tracks: ['jungle', 'candy', 'space'] },
];

// Each race awards six points in total. A completed cup starts fresh.
export const nextLeg = scores => 1 + (scores[0] + scores[1] + scores[2]) / 6;

export function readCup(value) {
  const { scores, best } = value || {};
  const round = Array.isArray(scores) && scores.length === 3 ? nextLeg(scores) - 1 : -1;
  const valid = [0, 1, 2].includes(round) &&
    scores.every(n => Number.isInteger(n) && n >= round && n <= round * 3);
  return {
    scores: valid ? scores : [0, 0, 0],
    best: Number.isInteger(best) && best >= 3 && best <= 9 ? best : 0,
  };
}

/** Keep the two rival scores in starting order, even if the player changes car. */
export function finishLeg(current, place, [left, right]) {
  const leg = nextLeg(current.scores);
  const awards = [3, 2, 1];
  const [mine] = awards.splice(place - 1, 1);
  if (right > left) awards.reverse();
  const scores = [mine, ...awards].map((points, i) => current.scores[i] + points);
  const points = scores[0];
  const rank = 1 + scores.filter(n => n > points).length;
  const save = leg === 3
    ? { scores: [0, 0, 0], best: Math.max(current.best, points) }
    : { scores, best: current.best };
  return { leg, points, rank, save };
}
