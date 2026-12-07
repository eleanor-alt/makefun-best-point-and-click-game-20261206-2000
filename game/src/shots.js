// The three scenes behind ?shot=start|play|end. Each one sets the world to a real
// moment of a real playthrough — the opening talk with Bram, the lamp oiled and a
// match in hand, the dawn after the light is lit — so the frame is what the game
// really looks like, and the same seed always gives the same frame.
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { ITEM_KEY, ITEM_MATCHES } from './world.js';

export function stageShot(name, world) {
  const s = world.state;
  world.reset();
  if (name === 'play') {
    s.flags.keyHint = true;
    s.flags.keyFound = true;
    s.flags.chestOpen = true;
    s.flags.lampOiled = true;
    s.flags.logbookRead = true;
    s.flags.rugLifted = true;
    s.inventory = ['watch', 'note', ITEM_KEY, ITEM_MATCHES];
    s.selected = ITEM_MATCHES;
    s.wren.x = 900;
    s.wren.targetX = 900;
    s.wren.facing = -1;
    s.time = 212;
    s.startedAt = 0;
    s.clicks = 23;
    world.say('Wren', 'The lamp is oiled and waiting. One struck match and the night is ours.');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    s.flags.keyHint = true;
    s.flags.keyFound = true;
    s.flags.chestOpen = true;
    s.flags.lampOiled = true;
    s.flags.lampLit = true;
    s.flags.logbookRead = true;
    s.flags.rugLifted = true;
    s.inventory = ['watch', 'note', ITEM_KEY];
    s.wren.x = 170;
    s.wren.targetX = 170;
    s.wren.facing = 1;
    s.time = 318;
    s.startedAt = 0;
    s.wonAt = 318;
    s.clicks = 41;
    return { screen: SCREEN_WIN, best: 212 };
  }
  // start: the first minute, Wren just back from the window, Bram mid-warning.
  s.time = 47;
  s.startedAt = 0;
  s.wren.x = 560;
  s.wren.targetX = 560;
  s.wren.facing = 1;
  world.talkToBram();
  return { screen: SCREEN_PLAY, best: 0 };
}

export { SCREEN_TITLE };
