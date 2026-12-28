import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeActivatable } from '../src/core/activatable.js';
import { EdgeScroller } from '../src/core/edge-scroll.js';

test('only a new mouse movement can resume automatic scroll after touch or play', () => {
  globalThis.window = new EventTarget();
  let frame;
  globalThis.requestAnimationFrame = callback => { frame = callback; return 1; };
  globalThis.cancelAnimationFrame = () => { frame = null; };
  const grid = {
    scrollHeight: 1200, clientHeight: 600, scrollTop: 0,
    getBoundingClientRect: () => ({ left: 0, right: 375, top: 60, bottom: 660, height: 600 }),
  };
  const scroller = new EdgeScroller(grid);
  function pointer(pointerType, type = 'pointermove') {
    window.dispatchEvent(Object.assign(new Event(type), { pointerType, clientX: 160, clientY: 655 }));
  }

  scroller.start();
  pointer('mouse');
  frame();
  const position = grid.scrollTop;
  assert.ok(position > 0);
  pointer('touch', 'pointerdown');
  frame();
  pointer('touch');
  frame();
  assert.equal(grid.scrollTop, position);
  pointer('mouse');
  scroller.stop();
  pointer('mouse');
  scroller.start();
  frame();
  assert.equal(grid.scrollTop, position);
  pointer('mouse');
  frame();
  assert.ok(grid.scrollTop > position);
  scroller.destroy();
  assert.equal(frame, null);
});

test('a new target under a stationary pointer waits for movement or a click', () => {
  const target = new EventTarget();
  target.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
  target.appendChild = () => {};
  let timers = 0;
  let active;
  globalThis.getComputedStyle = () => ({ position: 'relative' });
  globalThis.document = {
    createElementNS: () => ({
      style: {}, setAttribute() {}, appendChild() {}, remove() {},
      animate() {
        timers++;
        active = { cancel() { active = null; } };
        return active;
      },
    }),
  };
  const hits = [];
  const dispose = makeActivatable(target, hit => hits.push(hit.via));
  const send = (type, pointerType = 'mouse') =>
    target.dispatchEvent(Object.assign(new Event(type), { pointerType }));

  send('pointerenter');
  send('pointermove', 'touch');
  assert.equal(timers, 0);
  send('pointermove');
  send('pointermove');
  assert.equal(timers, 1);
  send('pointerleave');
  assert.equal(active, null);
  send('pointermove');
  active.onfinish();
  send('click');
  assert.deepEqual(hits, ['dwell']);
  dispose();

  const stop = makeActivatable(target, hit => hits.push(hit.via));
  send('click');
  assert.deepEqual(hits, ['dwell', 'click']);
  stop();
});
