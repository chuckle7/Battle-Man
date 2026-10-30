// On-screen stick and buttons for tablets and phones. They feed the same Input object as the keyboard.
const Touch = (() => {
  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  const attack = document.getElementById('btnAttack');
  const RADIUS = 55; // stick travel in stage pixels
  let stickId = null;

  function enable() {
    document.body.classList.add('touch');
    document.getElementById('pressStart').textContent = 'TAP START';
  }
  if (window.matchMedia('(pointer: coarse)').matches) enable();
  window.addEventListener('touchstart', enable, { once: true, passive: true });

  function moveStick(e) {
    const rect = stick.getBoundingClientRect();
    const scale = rect.width / stick.offsetWidth || 1;
    let x = (e.clientX - (rect.left + rect.width / 2)) / scale;
    let y = (e.clientY - (rect.top + rect.height / 2)) / scale;
    const len = Math.hypot(x, y);
    if (len > RADIUS) { x = (x / len) * RADIUS; y = (y / len) * RADIUS; }
    knob.style.transform = `translate(${x}px, ${y}px)`;
    Input.setVirtualMove(x / RADIUS, y / RADIUS);
  }

  function releaseStick() {
    stickId = null;
    knob.style.transform = '';
    Input.setVirtualMove(0, 0);
  }

  stick.addEventListener('pointerdown', e => {
    e.preventDefault();
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  });
  stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) moveStick(e); });
  stick.addEventListener('pointerup', releaseStick);
  stick.addEventListener('pointercancel', releaseStick);

  attack.addEventListener('pointerdown', e => {
    e.preventDefault();
    attack.setPointerCapture(e.pointerId);
    Input.setVirtualAttack(true);
  });
  for (const ev of ['pointerup', 'pointercancel']) attack.addEventListener(ev, () => Input.setVirtualAttack(false));

  for (const b of document.querySelectorAll('#wbtns button')) {
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      Input.virtualPress('Digit' + b.dataset.w);
    });
  }

  // Shop, potion, dash and rune buttons press the same keys as the keyboard.
  for (const b of document.querySelectorAll('#abtns button, #rbtns button')) {
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      Input.virtualPress(b.dataset.key);
    });
  }

  document.getElementById('btnPause').addEventListener('pointerdown', e => {
    e.preventDefault();
    Game.pause();
  });

  return {
    reset() {
      releaseStick();
      Input.clearVirtual();
    },
  };
})();
