import { icon } from './art.js';
import { toyIcon } from './toys.js';
import { FRIENDS, WORLDS, chooseFriend, GOAL } from './picnic.js';

export const imagePath = id => `assets/picnic/${id}.webp`;
const paints = ['#82d62e', '#37b3ff', '#ff6481', '#ff862c', '#b385ff', '#18cebf', '#ff6752', '#5482fe', '#ffc229'];
const check = `<svg class="picnic-check" viewBox="0 0 40 40" aria-hidden="true">
  <circle fill="#0bb978" stroke="#fff" stroke-width="3" cx="20" cy="20" r="18"/>
  <path d="m11 20 6 6 12-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const controls = `
  <button class="picnic-open picnic-friends" aria-label="Dinos" aria-haspopup="dialog">
    <img alt=""><span>Dinos<small></small></span>
  </button>
  <button class="picnic-open picnic-worlds" aria-label="Worlds" aria-haspopup="dialog">
    <svg class="picnic-globe" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="50" fill="url(#toy-blue)"/>
      <path d="M4 31Q16 4 47 1L57 12 39 26 39 34 25 37 28 46 53 49 59 61 43 75 39 92 29 81 30 67 18 55 20 45Z
        M87 17Q104 40 96 65L86 66 80 82 73 72 73 59 60 57 57 40 70 30 78 34 74 26Z" fill="url(#toy-mint)"/>
      <ellipse cx="30" cy="20" rx="16" ry="7" transform="rotate(-31 30 20)" fill="white" opacity=".6"/>
    </svg><span>Worlds<small></small></span>
  </button>
  <section class="picnic-book" role="dialog" aria-labelledby="picnic-heading" hidden>
    <h3 id="picnic-heading"></h3>
    <button class="picnic-close" aria-label="Back to the picnic">
      <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 10l20 20m0-20L10 30" stroke="white" stroke-width="7" stroke-linecap="round"/></svg>
    </button>
    <div class="picnic-list"></div>
  </section>`;

function friendCard(name, i, game) {
  const locked = i >= game.unlocked;
  const active = i === game.friend;
  const label = locked ? 'Dinosaur egg' : name;
  return `<button data-dino="${i}" aria-pressed="${active}" aria-label="${label}"
      aria-disabled="${locked}" style="--spots:${paints[i]}">
    ${locked ? icon('egg') : `<img src="${imagePath(i)}" alt="">`}
    <span>${locked ? i === game.unlocked ? 'Next!' : '?' : name}</span>
    ${active ? check : ''}
  </button>`;
}

function worldCard(world, game) {
  const visited = game.stamps.includes(world.id);
  const active = game.world === world.id;
  return `<button data-place="${world.id}" aria-pressed="${active}"
    aria-label="${world.name}${visited ? ', star collected' : ''}">
    <div class="picnic-land">
      <img src="${imagePath(world.id)}" alt="">${toyIcon(world.id)}
    </div>
    <span>${world.name}</span>
    ${visited ? icon('starfruit') : ''}
    ${active ? check : ''}
  </button>`;
}

// The game pauses while the child looks through a picture book. Nothing needs
// a precise click. Each page and picture also opens after a short rest.
export function makeBook(field, game, ctx, onChoice) {
  const book = field.querySelector('.picnic-book');
  const list = book.querySelector('.picnic-list');
  const close = book.querySelector('.picnic-close');
  const friends = field.querySelector('.picnic-friends');
  const worlds = field.querySelector('.picnic-worlds');
  let opener;
  let cards = [];

  function update() {
    friends.querySelector('img').src = imagePath(game.friend);
    friends.querySelector('small').textContent = `${game.unlocked} / ${FRIENDS.length}`;
    worlds.querySelector('small').textContent = `${game.stamps.length} / ${WORLDS.length}`;
  }
  function clearCards() {
    for (const dispose of cards) dispose();
    cards = [];
    list.replaceChildren();
  }
  function hide() {
    if (book.hidden) return;
    clearCards();
    book.hidden = true;
    field.dataset.phase = 'play';
    opener.focus({ preventScroll: true });
  }
  function choose(card) {
    const world = card.dataset.place;
    if (world) {
      game.world = world;
      ctx.speak(WORLDS.find(w => w.id === world).name + '!');
    } else if (chooseFriend(game, Number(card.dataset.dino))) {
      ctx.speak(FRIENDS[game.friend] + '!');
    } else {
      const left = GOAL - game.count;
      ctx.speak(`Catch ${left} more to hatch a friend!`);
      return;
    }
    ctx.audio.pop();
    hide();
    update();
    onChoice(!!world);
  }
  function open(button) {
    if (field.dataset.phase !== 'play') return;
    opener = button;
    const dinos = button === friends;
    const title = dinos ? 'My dinosaurs' : 'Pick a world';
    book.dataset.page = dinos ? 'friends' : 'worlds';
    book.querySelector('h3').textContent = title;
    list.innerHTML = dinos ? FRIENDS.map((name, i) => friendCard(name, i, game)).join('') :
      WORLDS.map(world => worldCard(world, game)).join('');
    cards = Array.from(list.children, card => ctx.activatable(card, () => choose(card)));
    field.dataset.phase = 'choose';
    book.hidden = false;
    list.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    ctx.speak(title + '!');
  }
  const actions = [
    ctx.activatable(friends, () => open(friends)),
    ctx.activatable(worlds, () => open(worlds)),
    ctx.activatable(close, hide),
  ];
  update();
  return {
    update, hide,
    dispose() {
      clearCards();
      for (const dispose of actions) dispose();
    },
  };
}
