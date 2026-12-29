// Row order in the 5 × 4 portrait sheet.
export const ANIMALS = [
  { name: 'Cow', sound: 'Moo' },
  { name: 'Dog', sound: 'Woof woof' },
  { name: 'Cat', sound: 'Meow' },
  { name: 'Duck', sound: 'Quack quack' },
  { name: 'Sheep', sound: 'Baa' },
  { name: 'Pig', sound: 'Oink' },
  { name: 'Frog', sound: 'Ribbit' },
  { name: 'Lion', sound: 'Roar' },
  { name: 'Horse', sound: 'Neigh' },
  { name: 'Bee', sound: 'Bzzzz' },
  { name: 'Owl', sound: 'Hoo hoo' },
  { name: 'Elephant', sound: 'Trumpet' },
  { name: 'Monkey', sound: 'Ooh ooh ah ah' },
  { name: 'Penguin', sound: 'Waddle waddle' },
  { name: 'Chicken', sound: 'Cluck cluck' },
  { name: 'Goat', sound: 'Maa maa' },
  { name: 'Mouse', sound: 'Squeak squeak' },
  { name: 'Tiger', sound: 'Grrr' },
  { name: 'Snake', sound: 'Ssss' },
  { name: 'Bear', sound: 'Growl' },
];

export function portrait(animal) {
  const i = ANIMALS.indexOf(animal);
  const x = (i % 5) * 25;
  const y = Math.floor(i / 5) * 100 / 3;
  return `<span class="animal-portrait" aria-hidden="true"
    style="background:url('assets/portraits.webp') ${x}% ${y}% / 500% 400%"></span>`;
}
