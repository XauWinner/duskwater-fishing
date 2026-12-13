// Keyboard and mouse, mapped to game verbs. The main loop owns what the verbs
// mean in each mode; this module only translates events and tracks what is
// held (holding is the reel, and the charge, so held-state matters).

export function makeInput(canvas, handlers) {
  const input = { held: false, mouseX: 0, mouseY: 0 };

  const toStage = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * 1280,
      y: (event.clientY - rect.top) / rect.height * 720,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toStage(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toStage(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (handlers.onPointerDown(p.x, p.y)) return; // a button ate the click
    input.held = true;
    handlers.onPress();
  });

  const release = () => {
    if (!input.held) return;
    input.held = false;
    handlers.onRelease();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      if (!input.held) {
        input.held = true;
        handlers.onPress();
      }
      return;
    }
    handlers.onKey(key);
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') release();
  });

  return input;
}
