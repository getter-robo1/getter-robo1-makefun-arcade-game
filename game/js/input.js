// Ember Watch — keyboard + mouse input. Tracks the pointer in canvas
// coordinates, held keys, and edge-triggered presses (burst, restart,
// pause, mute) so the game loop reads a clean snapshot each frame.

export function createInput(canvas) {
  const input = {
    pointerX: 480,
    pointerY: 320,
    pointerDown: false,
    pointerInside: false,
    keys: new Set(),
    pressed: new Set(), // codes pressed since the last consumePress()
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    input.pointerX = p.x;
    input.pointerY = p.y;
    input.pointerInside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    input.pointerX = p.x;
    input.pointerY = p.y;
    input.pointerDown = true;
    input.pressed.add('Pointer');
  });
  window.addEventListener('pointerup', () => {
    input.pointerDown = false;
  });
  canvas.addEventListener('pointerleave', () => {
    input.pointerInside = false;
  });

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.pointerDown = false;
  });

  /** True once per physical press; call once per frame per code. */
  input.consumePress = function consumePress(code) {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
    return false;
  };
  /** Clear edge presses at the end of a frame so none leak into the next. */
  input.endFrame = function endFrame() {
    input.pressed.clear();
  };

  return input;
}
