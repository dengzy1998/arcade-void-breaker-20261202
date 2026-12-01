// VOID BREAKER — keyboard + mouse input, one job: turn raw DOM events into
// a clean per-frame input state the game loop can read.

export function createInput(canvas) {
  const input = {
    keys: new Set(), // currently held KeyboardEvent.code values
    pressed: new Set(), // codes pressed since the last frame was consumed
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mouseClicked: false, // set on mousedown, consumed by the loop
    usingMouse: false,
  };

  const rectOf = () => canvas.getBoundingClientRect();

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      input.keys.add(event.code);
      input.pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = rectOf();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
    input.usingMouse = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = rectOf();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
    input.mouseDown = true;
    input.mouseClicked = true;
    input.usingMouse = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}

// True while any of the given codes is held down.
export function keyHeld(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

// True only on the frame the key went down; consume after reading.
export function keyPressed(input, ...codes) {
  return codes.some((code) => input.pressed.has(code));
}

// Call once per frame, after the game has read `pressed` / `mouseClicked`.
export function endFrameInput(input) {
  input.pressed.clear();
  input.mouseClicked = false;
}
