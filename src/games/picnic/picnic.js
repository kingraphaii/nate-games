// Friend indices also identify the model, the picture and the saved selection.
export const FRIENDS = [
  'Longneck', 'Triceratops', 'T. rex', 'Stegosaurus', 'Ankylosaurus',
  'Parasaurolophus', 'Spinosaurus', 'Velociraptor', 'Styracosaurus',
];
export const GOAL = 5;
export const WORLDS = [
  { id: 'valley', name: 'Dino Valley', snack: 'apple' },
  { id: 'beach', name: 'Splash Bay', snack: 'pineapple' },
  { id: 'snow', name: 'Snow Peaks', snack: 'blueberries' },
  { id: 'candy', name: 'Candy Land', snack: 'watermelon' },
  { id: 'stars', name: 'Star Garden', snack: 'starfruit' },
];
const common = ['grapes', 'orange', 'strawberry', 'plum'];
export const menu = id => [WORLDS.find(w => w.id === id).snack, ...common];
export const nextWorld = id => WORLDS[(WORLDS.findIndex(w => w.id === id) + 1) % WORLDS.length].id;

export function loadPicnic(saved, awards = 0) {
  // The original three friends rotated with each sticker milestone. Preserve
  // their unlocks, including a full cycle that returned to Longneck.
  const legacy = Number.isInteger(awards) ? Math.min(3, awards + 1) : 1;
  const known = Number.isInteger(saved?.unlocked) && saved.unlocked <= FRIENDS.length ? saved.unlocked : legacy;
  const friend = Number.isInteger(saved?.friend) && FRIENDS[saved.friend] ? saved.friend : 0;
  const unlocked = Math.max(1, known, friend + 1);
  const count = Number.isInteger(saved?.count) && saved.count >= 0 && saved.count < GOAL ? saved.count : 0;
  const world = WORLDS.find(w => w.id === saved?.world)?.id ?? WORLDS[0].id;
  const stamps = WORLDS.filter(w => Array.isArray(saved?.stamps) && saved.stamps.includes(w.id)).map(w => w.id);
  const fruit = menu(world).slice(0, count).map((fallback, i) => {
    const name = saved.fruit?.[i];
    return common.includes(name) || WORLDS.some(w => w.snack === name) ? name : fallback;
  });
  return { friend, unlocked, count, fruit, world, stamps };
}

export function chooseFriend(game, index) {
  if (!Number.isInteger(index) || index < 0 || index >= game.unlocked) return false;
  game.friend = index;
  return true;
}

// A hatch always discovers the next unowned dinosaur. After the collection
// fills up, every picnic still hatches a friend and earns a milestone.
export function catchFruit(game, name) {
  game.fruit.push(name);
  if (++game.count < GOAL) return false;
  game.count = 0;
  game.fruit.length = 0;
  if (!game.stamps.includes(game.world)) game.stamps.push(game.world);
  if (game.unlocked < FRIENDS.length) game.friend = game.unlocked++;
  else game.friend = (game.friend + 1) % FRIENDS.length;
  return true;
}
