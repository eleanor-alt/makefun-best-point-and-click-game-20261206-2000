// Boot and the one loop for The Last Light of Gull Rock: input is read every frame,
// the world advances in fixed 1/60 s steps, and the renderer paints what is there.
// The game moves between four screens: title, play, paused and win.
//
// ?seed=N fixes the dust, the rain and the fire's flicker. ?shot=start|play|end
// (with &seed=N) stages that scene instead of running the loop, paints it, lets the
// dialogue type itself out, paints again and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_DENIED, EVENT_PICKUP, EVENT_WON } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_MUTE,
  ACTION_NEXT_HOTSPOT,
  ACTION_PAUSE,
  ACTION_USE_NEAREST,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { HOTSPOT_ORDER, STAND_X } from './config.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Paint once so the dialogue box starts typing, let five seconds of world time
  // pass so the line is fully typed, then paint the frame the screenshot takes.
  renderer.draw(world.state, world, scene.screen, { x: 0, y: 0, inside: false }, null, scene.best);
  for (let i = 0; i < 300; i += 1) world.step(STEP);
  renderer.draw(world.state, world, scene.screen, { x: 0, y: 0, inside: false }, null, scene.best);
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let focusedHotspot = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.state.startedAt = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Talk to old Bram — the lamp is dark and dawn is coming.');
  }

  function endGame() {
    screen = SCREEN_WIN;
    const seconds = Math.max(1, Math.round(world.state.wonAt - world.state.startedAt));
    if (best === 0 || seconds < best) {
      best = seconds;
      saveBest(best);
    }
    audio.win();
    announce(`The light is lit. Dawn breaks over Gull Rock. Lit in ${renderer.formatTime(seconds)}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_WON) endGame();
    else if (events & EVENT_PICKUP) audio.pickup();
    else if (events & EVENT_DENIED) audio.locked();
  }

  function useHotspotNow(id) {
    world.walkTo(STAND_X[id]);
    world.state.pendingHotspot = id;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_NEXT_HOTSPOT && screen === SCREEN_PLAY) {
      focusedHotspot = (focusedHotspot + 1) % HOTSPOT_ORDER.length;
      const id = HOTSPOT_ORDER[focusedHotspot];
      announce(`${world.verbFor(id)}.`);
    }
    if (actions & ACTION_USE_NEAREST && screen === SCREEN_PLAY && world.state.dialogue.length === 0) {
      const id = HOTSPOT_ORDER[focusedHotspot] ?? null;
      if (id) useHotspotNow(id);
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_WIN) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else if (world.state.dialogue.length > 0) {
        renderer.advanceDialogue(world.state);
        audio.talk();
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        if (world.state.selected) world.state.selected = null;
        else {
          screen = SCREEN_PAUSED;
          announce('Paused.');
        }
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function handlePointer() {
    const slot = input.takeInventoryClick();
    if (slot >= 0) {
      audio.unlock();
      const item = world.state.inventory[slot];
      world.state.selected = world.state.selected === item ? null : item;
      audio.click();
      return;
    }
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_WIN) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (world.state.dialogue.length > 0) {
      renderer.advanceDialogue(world.state);
      audio.talk();
      return;
    }
    audio.click();
    world.clickAt(click.x, click.y);
  }

  function step() {
    const dir = input.direction();
    if (dir !== 0 && screen === SCREEN_PLAY) {
      const w = world.state.wren;
      w.targetX = Math.max(90, Math.min(1200, w.x + dir * 60));
      world.state.pendingHotspot = null;
    }
    handleEvents(world.step(STEP));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handlePointer();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const hovered = screen === SCREEN_PLAY ? input.hoveredHotspot() : null;
    canvas.style.cursor = hovered ? 'pointer' : 'default';
    renderer.draw(world.state, world, screen, input.mouse(), hovered, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('The Last Light of Gull Rock. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
