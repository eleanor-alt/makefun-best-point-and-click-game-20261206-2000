// All sound is synthesised with the Web Audio API: short oscillator blips, no audio
// files. The context is created on the first user gesture, so loading the page stays
// silent, and M toggles everything off.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Audio is decoration; a blocked context never stops the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    click() {
      tone(620, 0.07, 'triangle', 0.08);
    },
    pickup() {
      tone(520, 0.09, 'sine', 0.12);
      tone(780, 0.12, 'sine', 0.12, 0.08);
    },
    locked() {
      tone(180, 0.12, 'square', 0.06);
      tone(140, 0.14, 'square', 0.06, 0.1);
    },
    unlockChest() {
      tone(300, 0.1, 'triangle', 0.1);
      tone(440, 0.1, 'triangle', 0.1, 0.09);
      tone(660, 0.16, 'triangle', 0.1, 0.18);
    },
    pour() {
      tone(240, 0.3, 'sine', 0.05);
      tone(200, 0.3, 'sine', 0.05, 0.15);
    },
    strike() {
      tone(900, 0.05, 'sawtooth', 0.05);
      tone(1200, 0.2, 'sine', 0.08, 0.06);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, i * 0.13));
    },
    talk() {
      tone(440 + Math.random() * 80, 0.06, 'sine', 0.04);
    },
  };
}
