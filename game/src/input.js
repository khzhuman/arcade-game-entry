// NOVA LOOP — input.js
// Keyboard + mouse. Arrow keys / WASD steer, Space or click dives,
// Enter starts, P pauses, R restarts instantly, M mutes.
// Edge-triggered keys are consumed once by the main loop via consume().
window.NL = window.NL || {};

NL.createInput = function (canvas) {
  const input = {
    keys: {},          // currently held, by e.code
    pressed: {},       // edge-triggered, cleared by consume()
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    mouseActive: false,   // true once the pointer has moved over the game
    mouseMovedAt: -10,    // seconds (game clock) of the last mouse move
    diveQueued: false
  };

  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
    if (!e.repeat) {
      input.pressed[e.code] = true;
      if (e.code === 'Space') input.diveQueued = true;
    }
    input.keys[e.code] = true;
  });
  window.addEventListener('keyup', function (e) {
    input.keys[e.code] = false;
  });
  window.addEventListener('blur', function () {
    input.keys = {};
  });

  function trackMouse(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * NL.CONFIG.W;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * NL.CONFIG.H;
    input.mouseActive = true;
    input.mouseMovedAt = performance.now() / 1000;
  }
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', function (e) {
    trackMouse(e);
    input.mouseDown = true;
    input.diveQueued = true;   // click = dive
  });
  window.addEventListener('mouseup', function () { input.mouseDown = false; });

  // True once if the key went down since the last consume() call.
  input.consume = function (code) {
    const hit = !!input.pressed[code];
    input.pressed[code] = false;
    return hit;
  };

  // Steering vector from the held keys, or null when no key is held.
  input.keySteer = function () {
    let x = 0, y = 0;
    if (input.keys.ArrowLeft || input.keys.KeyA) x -= 1;
    if (input.keys.ArrowRight || input.keys.KeyD) x += 1;
    if (input.keys.ArrowUp || input.keys.KeyW) y -= 1;
    if (input.keys.ArrowDown || input.keys.KeyS) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  };

  return input;
};
