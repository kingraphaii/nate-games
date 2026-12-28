# 🎮 Little Games

A whimsical, **mouse-friendly** collection of educational mini-games for little kids
(built for a 3-year-old). It runs as a plain static website — no build step, no
server — and is hosted free on **GitHub Pages**.

**▶ Play:** https://kingraphaii.github.io/nate-games/

---

## What it does

- **Big, forgiving click targets** with obvious hover/press feedback — perfect for a
  toddler learning to use an external mouse.
- **Themes** offers nine choices. Select **Random theme** for a surprise.
  Rainbow Fun shows a meadow. The other themes use animated backgrounds.
- The menu has **ten games** with illustrated buttons. Select **Surprise me!** for a random game. Open **Sticker Book** to see your collection.

  | Game | What it teaches |
  |------|-----------------|
  | 📖 **Sticker Book** | Every game awards stickers — collect them all, kept on this device |
  | 🐮 **Animal Friends** | Match one of 20 animal pictures or select Listen to practise animal names |
  | 🙈 **Peekaboo!** | Open the curtains to reveal a hidden friend — cause & effect, for the youngest |
  | 🫧 **Bubble Pop** | Pop bubbles and free the fish for bonus points |
  | 🎈 **Balloon Bash** | Burst balloons for points — aiming + the joy of a hot streak |
  | 🍉 **Fruit Slice** | Tap or swipe to slice fruit. Rainbow fruit gives extra points. |
  | ✏️ **Trace Trails** | Tap the numbered dots in order or follow the path with the pointer |
  | 🔶 **Match It** | Find the matching colour & shape — shapes, colours, aiming |
  | 🔢 **Count With Me** | Tap each object to count to 5 or 10 |
  | 🔤 **Letter Sounds** | Find a letter, learn its phonics sound — alphabet + reading |
  | 🎶 **Music Party** | Build a band, play a song, or throw a dance party — music + cause-and-effect |
- **Slow** halves the speed in Bubble Pop, Balloon Bash and Fruit Slice. Each game saves its own setting.
- **Stars** show progress toward the next sticker in the four learning games.
  Animal Friends, Letter Sounds and Match It give a hint after two misses or eight seconds.
- **Sound is synthesized** (Web Audio) or spoken (browser speech synthesis) — with
  **optional recorded clips** (real animal sounds, tuned phonics) that drop in locally and
  fall back to the synth when absent. See [`assets/sounds/README.md`](assets/sounds/README.md).
- Open **Settings** to adjust the volume, speech voice and automatic mouse scroll.
  Several games have big **difficulty / mode chips** (count to 5 or 10, letter subsets,
  shape-only vs colour-only matching), each remembered on this device.
- **Installs as an app (PWA)** and works fully offline — great for the car or a plane.
- Respects `prefers-reduced-motion` (calmer confetti, no shake) and has a global **mute** button.

## How to run it locally

Because it uses ES modules, open it through a tiny local web server (not `file://`):

```bash
# any one of these, from the project folder:
python3 -m http.server 8000      # then visit http://localhost:8000
npx serve .                      # or any static server you like
```

Then open **http://localhost:8000** in a browser.

> Tip for the grown-up: full-screen the browser (F11) so a little one can't wander off into tabs,
> and use the on-screen **🔊/🔇** button to mute when needed.

## Project layout

```
nate-games/
├── index.html              # single entry point
├── manifest.webmanifest    # PWA manifest (install to home screen)
├── sw.js                   # service worker: offline precache (bump CACHE to ship)
├── css/style.css           # global styles + theme variables + big-target UI
├── assets/                 # app icons (private/ is gitignored personal art)
│   ├── games/              # WebP illustrations for the home screen
│   ├── fonts/              # Local fonts and licences
│   └── sounds/             # optional recorded clips + CREDITS/manifest (see its README)
├── src/
│   ├── core/               # the reusable engine
│   │   ├── app.js          # app shell: home grid, navigation, theme switching
│   │   ├── game-api.js     # the contract every game implements (+ helpers)
│   │   ├── audio.js        # synth tones + speech + optional recorded clips
│   │   ├── background.js   # animated themed home background (canvas)
│   │   ├── confetti.js     # celebratory particle bursts
│   │   ├── juice.js        # shared "game feel": combos, multipliers, floating score
│   │   ├── round.js        # shared quiz-round scaffold (prompt, replay, next)
│   │   ├── stickers.js     # sticker catalog, milestones & unlock celebration
│   │   ├── store.js        # safe localStorage wrapper (per-game settings)
│   │   ├── activatable.js  # hover-dwell "rest to activate" helper
│   │   └── edge-scroll.js  # mouse-position auto-scroll for the home grid
│   ├── themes/             # one file per theme + index.js registry
│   │   ├── index.js
│   │   ├── rainbow.js  bat-racers.js  blue-pup.js  web-hero.js  night-heroes.js
│   │   ├── ocean.js  space.js  dino.js  farm.js
│   └── games/              # one folder per game + index.js registry
│       ├── index.js
│       ├── stickers/  animals/  peekaboo/  bubbles/  balloons/
│       ├── fruit/  trace/  match/  numbers/  letters/  music/
├── tools/                  # dev-only CI checks (registry smoke test, sw precache)
├── .github/workflows/      # GitHub Pages deploy + CI checks
├── CONTRIBUTING.md         # how to add new games and themes
└── ROADMAP.md              # backlog of next-step ideas & improvements
```

## Adding more games or themes

It's designed to grow. See **[CONTRIBUTING.md](CONTRIBUTING.md)** — adding a game is
"make a folder, write one file, add one import line." Adding a theme is even smaller.

For a running list of **next-step ideas and improvements** (new games, difficulty
tweaks, themes, offline/PWA, a parent settings panel, and more), see
**[ROADMAP.md](ROADMAP.md)** — there's always something to reach for.

## Deployment

Every push to `main` is deployed automatically by the GitHub Actions workflow in
`.github/workflows/deploy.yml`. The live site updates a minute or two after pushing.

## License

The code uses the [MIT licence](LICENSE).
[Lilita One](assets/fonts/lilita-one-LICENSE.txt) and [Fredoka](assets/fonts/fredoka-LICENSE.txt) use the SIL Open Font License 1.1.
