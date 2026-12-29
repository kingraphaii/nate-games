/**
 * Animal Friends — listen-and-find game.
 *
 * The narrator asks "Where is the cow?" and the child picks the matching animal.
 * Correct → the animal says its name + sound, confetti, next round.
 * Wrong → a gentle wiggle and "try again" (never punishing).
 *
 * Teaches: animal vocabulary, listening, and careful mouse aiming.
 * This file is the REFERENCE game — it shows the core/round.js quiz scaffold
 * (shell + pick-one loop); copy its shape to make new quiz games.
 */
import { quizShell, pickOneRound, modeChips } from '../../core/round.js';
import { ANIMALS, portrait } from './portraits.js';

export default {
  id: 'animals',
  title: 'Animal Friends',
  emoji: '🐮',
  blurb: 'Listen, then find the animal!',
  tags: ['sounds', 'words', 'listening'],

  mount(root, ctx) {
    injectStyles();
    const shell = quizShell(root, { className: 'animals' });

    // Optional recorded clips: assets/sounds/animals/<name>.mp3. Only clips in
    // the manifest are fetched; any that are absent fall back to the spoken
    // sound, so the game needs no files.
    const soundUrl = (animal) =>
      new URL(`assets/sounds/animals/${animal.name.toLowerCase()}.mp3`, document.baseURI).href;
    ctx.audio.preloadSet?.('animals', ANIMALS.map((a) => a.name.toLowerCase()));

    const getMode = modeChips(shell, ctx, {
      key: 'mode',
      options: [{ id: 'picture', label: 'Pictures' }, { id: 'listen', label: 'Listen' }],
      fallback: 'picture',
      onChange: () => loop.round(),
    });

    const loop = pickOneRound(shell, ctx, {
      choices: () => ctx.shuffle(ANIMALS).slice(0, 3),
      cardClass: 'animal-card',
      render: (animal, btn) => {
        btn.innerHTML = `${portrait(animal)}<span>${animal.name}</span>`;
        btn.setAttribute('aria-label', animal.name);
      },
      ask: (target) => {
        shell.ask(ctx, `Find the ${target.name.toLowerCase()}!`, `Where is the ${target.name}?`);
        shell.revealEl.innerHTML = getMode() === 'listen' ? '👂' : portrait(target);
      },
      onWin: (animal, btn, hit) => {
        shell.revealEl.innerHTML = portrait(animal);
        ctx.audio.cheer();
        ctx.confetti(hit.x, hit.y);
        btn.classList.add('wiggle');
        shell.setPrompt(`${animal.name}! ${animal.sound}!`);
        // Play the real recorded sound if we have it; otherwise speak the whole
        // teaching sentence (the original behavior — unchanged with no files).
        const played = ctx.audio.playSample?.(soundUrl(animal), {
          fallback: () => ctx.speak(`${animal.name}! The ${animal.name} says ${animal.sound}!`),
        });
        // With a real clip, name the animal once it has played (managed timer).
        if (played) shell.after(1100, () => ctx.speak(`${animal.name}!`));
        return { delayMs: played ? 2400 : 1900 };
      },
    });

    return shell.dispose;
  },
};

function injectStyles() {
  if (document.getElementById('animals-styles')) return;
  const css = document.createElement('style');
  css.id = 'animals-styles';
  css.textContent = `
    .round-grid .animal-card {
      justify-content:space-between; padding-bottom:.25em; overflow:hidden;
      font-size:calc(var(--size) * .132); line-height:1; background:white;
    }
    .animal-portrait {
      display:block; width:100%; aspect-ratio:1; flex-shrink:0;
      clip-path:inset(1% round 12%);
    }
    .animal-card .animal-portrait { margin-top:-7%; margin-bottom:-10%; clip-path:inset(7% 1% 13% round 12%); }
    .round-reveal .animal-portrait { clip-path:circle(48%); }
  `;
  document.head.appendChild(css);
}
