// Keyboard and mouse: aim with the pointer, hold to charge weight,
// release to deliver, scrub to sweep. Arrow keys trim the aim for
// keyboard-only play; every shortcut is listed in the help overlay.

import { VIEW } from './config.js';

export function bindInput(canvas, g, actions) {
  const toGame = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (VIEW.w / rect.width),
      y: (ev.clientY - rect.top) * (VIEW.h / rect.height),
    };
  };

  canvas.addEventListener('pointermove', (ev) => {
    const p = toGame(ev);
    const dx = p.x - g.mouse.x, dy = p.y - g.mouse.y;
    g.mouse.x = p.x; g.mouse.y = p.y;
    if (g.mouse.down) g.scrubEnergy = Math.min(1.4, g.scrubEnergy + Math.hypot(dx, dy) / 90);
    actions.onAim(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = toGame(ev);
    g.mouse.x = p.x; g.mouse.y = p.y; g.mouse.down = true;
    canvas.setPointerCapture(ev.pointerId);
    actions.onPress();
  });
  const release = () => {
    if (!g.mouse.down) return;
    g.mouse.down = false;
    actions.onRelease();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat && !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.code)) {
      if (ev.code === 'Space') ev.preventDefault();
      return;
    }
    switch (ev.code) {
      case 'Space': ev.preventDefault(); g.keys.space = true; actions.onPress(); break;
      case 'Enter': actions.onConfirm(); break;
      case 'KeyQ': actions.onHandle(-1); break;
      case 'KeyE': actions.onHandle(1); break;
      case 'KeyA': g.scrubEnergy = Math.min(1.4, g.scrubEnergy + 0.55); break;
      case 'KeyD': g.scrubEnergy = Math.min(1.4, g.scrubEnergy + 0.55); break;
      case 'ArrowLeft': ev.preventDefault(); actions.onTrim(-0.004); break;
      case 'ArrowRight': ev.preventDefault(); actions.onTrim(0.004); break;
      case 'ArrowUp': ev.preventDefault(); actions.onHandle(-1); break;
      case 'ArrowDown': ev.preventDefault(); actions.onHandle(1); break;
      case 'KeyP': actions.onPause(); break;
      case 'KeyH': actions.onHelp(); break;
      case 'KeyM': actions.onMute(); break;
      case 'KeyR': actions.onRestart(); break;
      case 'Digit1': actions.onDifficulty(0); break;
      case 'Digit2': actions.onDifficulty(1); break;
      case 'Digit3': actions.onDifficulty(2); break;
      default: break;
    }
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') {
      g.keys.space = false;
      actions.onRelease();
    }
  });
}
