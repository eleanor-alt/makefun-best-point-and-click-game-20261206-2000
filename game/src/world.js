// The world of Gull Rock: Wren's position, the flags the old keeper remembers, the
// inventory, and the dialogue the game speaks. One puzzle chain, solved from the story:
// Bram hides the chest key, the chest hides the oil and matches, the lamp needs oil
// before flame, and only a lit lamp opens the stair door to the lantern room.
//
// Dialogue is a queue of {speaker, text} lines; the renderer types them out one at a
// time and the player advances them with a click or Space.
import { FLOOR_Y, HOTSPOTS, STAND_X, WALK_SPEED } from './config.js';
import { createRandom } from './random.js';

export const ITEM_WATCH = 'watch';
export const ITEM_NOTE = 'note';
export const ITEM_KEY = 'key';
export const ITEM_OIL = 'oil';
export const ITEM_MATCHES = 'matches';

export const ITEM_DEFS = {
  [ITEM_WATCH]: { name: 'Pocket watch', hint: '11:47 pm. Dawn is three hours away.' },
  [ITEM_NOTE]: { name: 'Crumpled note', hint: '"Light the lamp before dawn, or the ship turns back." — Bram' },
  [ITEM_KEY]: { name: 'Brass key', hint: 'Small, warm from the floorboards. It fits the sea-chest.' },
  [ITEM_OIL]: { name: 'Oil can', hint: 'Lamp oil, half full. Enough for one long night.' },
  [ITEM_MATCHES]: { name: 'Box of matches', hint: 'Dry matches, struck a hundred times before.' },
};

export const EVENT_NONE = 0;
export const EVENT_WON = 1;
export const EVENT_PICKUP = 2;
export const EVENT_DENIED = 4;

const DUST_COUNT = 26;
const RAIN_COUNT = 40;

export function createWorld(random) {
  const rng = random ?? createRandom(1);
  const dust = [];
  for (let i = 0; i < DUST_COUNT; i += 1) {
    dust.push({ x: rng.range(60, 1220), y: rng.range(80, 540), r: rng.range(1, 2.6), drift: rng.range(4, 14), phase: rng.range(0, 6.28) });
  }
  const rain = [];
  for (let i = 0; i < RAIN_COUNT; i += 1) {
    rain.push({ x: rng.range(0, 1280), y: rng.range(0, 720), speed: rng.range(260, 420), len: rng.range(10, 22) });
  }

  const state = {
    time: 0,
    clicks: 0,
    startedAt: 0,
    wonAt: 0,
    wren: { x: 560, targetX: 560, facing: 1, walking: false, bob: 0 },
    // What Bram remembers: each flag changes what he says next time you talk.
    flags: {
      metBram: false,
      keyHint: false,
      keyFound: false,
      chestOpen: false,
      lampOiled: false,
      lampLit: false,
      logbookRead: false,
      rugLifted: false,
    },
    inventory: [ITEM_WATCH, ITEM_NOTE],
    selected: null,
    dialogue: [],
    pendingHotspot: null,
    dust,
    rain,
  };

  function say(speaker, text) {
    state.dialogue.push({ speaker, text });
  }

  function has(item) {
    return state.inventory.includes(item);
  }

  function give(item) {
    if (!has(item)) state.inventory.push(item);
  }

  function objective() {
    const f = state.flags;
    if (f.lampLit) return 'Carry the lamp up the stairs — the lantern room waits.';
    if (f.lampOiled) return 'The lamp is oiled. It needs a flame.';
    if (f.chestOpen) return 'Oil the brass lamp on the table.';
    if (f.keyFound) return 'The brass key should fit the sea-chest.';
    if (f.keyHint) return 'Bram hid the chest key under the rug.';
    return 'Talk to old Bram — the lamp is dark and dawn is coming.';
  }

  // Bram's lines depend on everything you have done so far; he never repeats himself.
  function talkToBram() {
    const f = state.flags;
    if (f.lampLit) {
      say('Bram', 'There she burns! Up the stairs, Wren — the ships are watching for us.');
    } else if (f.lampOiled) {
      say('Bram', 'Oiled and ready. A match now, girl — steady hands, the wind is up.');
    } else if (f.chestOpen) {
      say('Bram', 'The oil can is yours. Pour it slow into the lamp, then strike a match.');
    } else if (f.keyFound) {
      say('Bram', 'You found my key! The sea-chest, then — the oil and matches sleep in there.');
    } else if (f.keyHint) {
      say('Bram', 'Under the rug, I said. Lift the corner by the fireplace, mind the dust.');
    } else {
      say('Bram', 'Wren! The lamp died at eleven and the supply ship comes at dawn.');
      say('Bram', 'The oil and matches are locked in my sea-chest. The key? Under the rug, where I always hide it.');
      f.keyHint = true;
    }
    f.metBram = true;
    return EVENT_NONE;
  }

  function useRug() {
    const f = state.flags;
    if (f.keyFound) {
      say('Wren', 'Just floorboards now. The key is already in my pocket.');
      return EVENT_NONE;
    }
    if (!f.keyHint) {
      say('Wren', 'A worn rug, salt-stiff at the edges. Nothing under it — or so it seems.');
      return EVENT_NONE;
    }
    f.keyFound = true;
    f.rugLifted = true;
    give(ITEM_KEY);
    say('Wren', 'Under the rug — a brass key, warm from the floorboards!');
    say('Bram', 'Ha! Knew you had the eye for it. That key opens the sea-chest.');
    return EVENT_PICKUP;
  }

  function useChest() {
    const f = state.flags;
    if (f.chestOpen) {
      say('Wren', 'The chest stands open: rope, a spare wick, and the smell of lamp oil.');
      return EVENT_NONE;
    }
    if (state.selected === ITEM_KEY) {
      f.chestOpen = true;
      state.selected = null;
      give(ITEM_OIL);
      give(ITEM_MATCHES);
      say('Wren', 'The key turns! Inside: an oil can and a box of dry matches.');
      say('Bram', 'There they are. Oil first, then flame — never flame first, mind.');
      return EVENT_PICKUP;
    }
    say('Wren', 'Locked tight. The brass key must be somewhere in this room.');
    return EVENT_DENIED;
  }

  function useLamp() {
    const f = state.flags;
    if (f.lampLit) {
      say('Wren', 'The lamp burns bright and steady. Time to carry it upstairs.');
      return EVENT_NONE;
    }
    if (state.selected === ITEM_OIL) {
      f.lampOiled = true;
      state.inventory = state.inventory.filter((i) => i !== ITEM_OIL);
      state.selected = null;
      say('Wren', 'Oil glugs into the lamp, dark and slow. The wick drinks it up.');
      return EVENT_PICKUP;
    }
    if (state.selected === ITEM_MATCHES) {
      if (!f.lampOiled) {
        say('Wren', 'The wick is bone dry — a match would only scorch it. It needs oil first.');
        return EVENT_DENIED;
      }
      f.lampLit = true;
      state.inventory = state.inventory.filter((i) => i !== ITEM_MATCHES);
      state.selected = null;
      say('Bram', 'There she burns! Up the stairs, Wren — the ships are watching for us.');
      return EVENT_PICKUP;
    }
    if (!f.lampOiled) {
      say('Wren', 'The brass lamp, cold and dry. Its wick has not tasted oil in days.');
    } else {
      say('Wren', 'The lamp is oiled and waiting. One struck match and the night is ours.');
    }
    return EVENT_NONE;
  }

  function useLogbook() {
    const f = state.flags;
    if (!f.logbookRead) {
      f.logbookRead = true;
      say('Wren', 'The logbook’s last line, in Bram’s hand: "Oil first, then flame. Never flame first."');
    } else {
      say('Wren', '"Oil first, then flame." Bram wrote it twice, underlined.');
    }
    return EVENT_NONE;
  }

  function useStairs() {
    const f = state.flags;
    if (f.lampLit) {
      state.wonAt = state.time;
      return EVENT_WON;
    }
    say('Wren', 'The stairs wind up to the lantern room. No point climbing with a dark lamp.');
    return EVENT_NONE;
  }

  function useHotspot(id) {
    state.clicks += 1;
    switch (id) {
      case 'bram': return talkToBram();
      case 'rug': return useRug();
      case 'chest': return useChest();
      case 'lamp': return useLamp();
      case 'logbook': return useLogbook();
      case 'stairs': return useStairs();
      default: return EVENT_NONE;
    }
  }

  // The verb the cursor shows over a hotspot, so the player knows what answers back.
  function verbFor(id) {
    const f = state.flags;
    const sel = state.selected;
    switch (id) {
      case 'bram': return 'Talk to Bram';
      case 'rug': return f.keyFound ? 'Look at the rug' : 'Lift the rug';
      case 'chest':
        if (f.chestOpen) return 'Look in the chest';
        return sel === ITEM_KEY ? 'Unlock the chest' : 'Open the sea-chest';
      case 'lamp':
        if (f.lampLit) return 'Look at the lamp';
        if (sel === ITEM_OIL) return 'Pour oil into the lamp';
        if (sel === ITEM_MATCHES) return f.lampOiled ? 'Light the lamp' : 'Strike a match';
        return 'Look at the lamp';
      case 'logbook': return 'Read the logbook';
      case 'stairs': return f.lampLit ? 'Climb to the lantern room' : 'Look at the stairs';
      default: return 'Look';
    }
  }

  function hotspotAt(x, y) {
    for (const id of Object.keys(HOTSPOTS)) {
      const h = HOTSPOTS[id];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return id;
    }
    return null;
  }

  function walkTo(x) {
    const w = state.wren;
    w.targetX = Math.max(90, Math.min(1200, x));
    w.facing = w.targetX >= w.x ? 1 : -1;
  }

  function step(dt) {
    state.time += dt;
    const w = state.wren;
    const dx = w.targetX - w.x;
    if (Math.abs(dx) > 4) {
      const move = Math.sign(dx) * WALK_SPEED * dt;
      w.x += Math.abs(move) > Math.abs(dx) ? dx : move;
      w.walking = true;
      w.facing = Math.sign(dx);
      w.bob += dt * 11;
    } else {
      w.x = w.targetX;
      w.walking = false;
    }
    if (state.pendingHotspot && !w.walking) {
      const id = state.pendingHotspot;
      state.pendingHotspot = null;
      return useHotspot(id);
    }
    return EVENT_NONE;
  }

  function clickAt(x, y) {
    const id = hotspotAt(x, y);
    if (id) {
      walkTo(STAND_X[id]);
      state.pendingHotspot = id;
      return EVENT_NONE;
    }
    walkTo(x);
    return EVENT_NONE;
  }

  function reset() {
    state.time = 0;
    state.clicks = 0;
    state.startedAt = 0;
    state.wonAt = 0;
    state.wren.x = 560;
    state.wren.targetX = 560;
    state.wren.facing = 1;
    state.wren.walking = false;
    state.flags = {
      metBram: false, keyHint: false, keyFound: false, chestOpen: false,
      lampOiled: false, lampLit: false, logbookRead: false, rugLifted: false,
    };
    state.inventory = [ITEM_WATCH, ITEM_NOTE];
    state.selected = null;
    state.dialogue = [];
    state.pendingHotspot = null;
  }

  return {
    state,
    say,
    has,
    give,
    objective,
    talkToBram,
    verbFor,
    hotspotAt,
    clickAt,
    walkTo,
    step,
    useHotspot,
    reset,
  };
}
