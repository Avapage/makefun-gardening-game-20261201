// Sprout Rush — keyboard and mouse. One job: turn raw browser events
// into a small state the game loop reads: held keys, pressed edges and
// mouse clicks with canvas coordinates.
export function createInput(canvas) {
  const input = {
    held: new Set(),
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: null,
    anyKey: false,
  };

  const keyName = (event) => {
    if (event.code === 'Space') return 'space';
    if (event.code === 'ArrowUp') return 'up';
    if (event.code === 'ArrowDown') return 'down';
    if (event.code === 'ArrowLeft') return 'left';
    if (event.code === 'ArrowRight') return 'right';
    return event.code;
  };

  const onKeyDown = (event) => {
    const key = keyName(event);
    if (['space', 'up', 'down', 'left', 'right'].includes(key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(key);
    input.held.add(key);
    input.anyKey = true;
  };
  const onKeyUp = (event) => {
    input.held.delete(keyName(event));
  };
  const onMouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.mouseX = (event.clientX - rect.left) * scaleX;
    input.mouseY = (event.clientY - rect.top) * scaleY;
  };
  const onMouseDown = (event) => {
    onMouseMove(event);
    input.mouseDown = true;
    input.clicked = { x: input.mouseX, y: input.mouseY, button: event.button };
  };
  const onMouseUp = () => {
    input.mouseDown = false;
  };
  const onBlur = () => {
    input.held.clear();
    input.mouseDown = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // Movement vector from WASD or arrows, normalised.
  input.moveVector = () => {
    let x = 0;
    let y = 0;
    if (input.held.has('KeyA') || input.held.has('left')) x -= 1;
    if (input.held.has('KeyD') || input.held.has('right')) x += 1;
    if (input.held.has('KeyW') || input.held.has('up')) y -= 1;
    if (input.held.has('KeyS') || input.held.has('down')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  };

  input.wasPressed = (key) => input.pressed.has(key);

  // Call at the end of each frame: edges live for one frame only.
  input.endFrame = () => {
    input.pressed.clear();
    input.clicked = null;
    input.anyKey = false;
  };

  return input;
}
