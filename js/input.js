// Keyboard state for gameplay, plus the virtual stick and buttons fed by touch.js.
// Menus read keydown events directly in main.js.
const Input = (() => {
  const held = new Set();
  const pressed = new Set();
  const virtual = { x: 0, y: 0, attack: false };
  const BLOCK_DEFAULT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'];

  function isTyping(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
  }

  window.addEventListener('keydown', e => {
    if (isTyping(e)) return;
    // Stops the page from scrolling and stops focused buttons from clicking themselves.
    if (BLOCK_DEFAULT.includes(e.code)) e.preventDefault();
    if (!held.has(e.code)) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', e => {
    if (!isTyping(e) && BLOCK_DEFAULT.includes(e.code)) e.preventDefault();
    held.delete(e.code);
  });
  window.addEventListener('blur', () => held.clear());

  return {
    down: code => held.has(code),
    wasPressed: code => pressed.has(code),

    // Movement as a vector of length 0..1 from arrows or the touch stick.
    move() {
      let x = 0, y = 0;
      if (held.has('ArrowLeft')) x -= 1;
      if (held.has('ArrowRight')) x += 1;
      if (held.has('ArrowUp')) y -= 1;
      if (held.has('ArrowDown')) y += 1;
      x += virtual.x;
      y += virtual.y;
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      return { x, y };
    },

    attackHeld: () => held.has('Space') || virtual.attack,
    dashPressed: () => pressed.has('ShiftLeft') || pressed.has('ShiftRight'),

    // Called once after every fixed update step.
    endStep() { pressed.clear(); },

    setVirtualMove(x, y) { virtual.x = x; virtual.y = y; },
    setVirtualAttack(on) { virtual.attack = on; },
    virtualPress(code) { pressed.add(code); },
    clearVirtual() { virtual.x = 0; virtual.y = 0; virtual.attack = false; },
  };
})();
