import { test } from 'node:test';
import assert from 'node:assert/strict';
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
