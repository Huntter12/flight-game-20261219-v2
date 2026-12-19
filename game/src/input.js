// Input: keyboard (arrows/WASD + throttle), mouse steering & clicks, touch pads.
export function createInput(canvas, onKey) {
  const keys = new Set();
  const input = { pitch: 0, roll: 0, throttle: 0, action: false, mouseX: 0, mouseY: 0, mouseDown: false };
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) onKey(k, e);
    keys.add(k);
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  addEventListener('keydown', down); addEventListener('keyup', up);
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) / r.width * 1280;
    input.mouseY = (e.clientY - r.top) / r.height * 480;
  });
  canvas.addEventListener('pointerdown', (e) => { input.mouseDown = true; onKey('click', e); });
  addEventListener('pointerup', () => { input.mouseDown = false; });
  input.poll = (steerWithMouse) => {
    input.roll = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
    input.pitch = (keys.has('arrowup') || keys.has('w') ? 1 : 0) - (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
    input.throttle = (keys.has('e') || keys.has('shift') ? 1 : 0) - (keys.has('q') || keys.has('control') ? 1 : 0);
    input.action = keys.has(' ') || input.mouseDown && input.mouseY > 400;
    if (steerWithMouse && input.mouseDown && input.mouseY <= 400) {
      input.roll = Math.max(-1, Math.min(1, (input.mouseX - 640) / 300));
      input.pitch = Math.max(-1, Math.min(1, (240 - input.mouseY) / 190));
    }
    // Touch pads: left/right thirds bank, top/bottom climb, bottom-centre is SPACE.
    for (const t of input.touches || []) {
      if (t.y > 392 && t.x > 500 && t.x < 780) input.action = true;
      else if (t.x < 300) input.roll = -1; else if (t.x > 980) input.roll = 1;
      else input.pitch = t.y < 240 ? 1 : -1;
    }
    return input;
  };
  input.touches = [];
  canvas.addEventListener('touchstart', (e) => { input.touches = [...e.touches].map(touchPos); }, { passive: true });
  canvas.addEventListener('touchmove', (e) => { input.touches = [...e.touches].map(touchPos); }, { passive: true });
  canvas.addEventListener('touchend', () => { input.touches = []; });
  function touchPos(t) { const r = canvas.getBoundingClientRect();
    return { x: (t.clientX - r.left) / r.width * 1280, y: (t.clientY - r.top) / r.height * 480 }; }
  input.keys = keys;
  return input;
}
