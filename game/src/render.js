// Every pixel of Gull Rock is painted here on one canvas: the cottage at night, the
// storm outside the round window, Bram by the fire, Wren in her red scarf, the
// hotspots' glow, the inventory strip and the dialogue box. Nothing is loaded from a
// file; the art is shapes, gradients and a little seeded flicker.
import { FLOOR_Y, HOTSPOTS, PALETTE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { ITEM_DEFS } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';

const DIALOGUE_W = 900;
const DIALOGUE_H = 108;
const DIALOGUE_X = (VIEW_WIDTH - DIALOGUE_W) / 2;
const DIALOGUE_Y = 508;
const INVENTORY_Y = 636;
const SLOT_W = 96;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  // Typing state for the dialogue box: which line is showing and how much of it.
  let typing = { text: '', shown: 0, at: 0 };

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align = 'left', bold = false, font = 'Georgia, "Times New Roman", serif') {
    ctx.fillStyle = color;
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function wrapText(str, maxWidth, size) {
    ctx.font = `${size}px Georgia, "Times New Roman", serif`;
    const words = str.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  // ---- the room ----

  function drawWall(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    g.addColorStop(0, PALETTE.wallTop);
    g.addColorStop(1, PALETTE.wallBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_WIDTH, FLOOR_Y);
    // Stone courses, faint.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let y = 70; y < FLOOR_Y; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW_WIDTH, y);
      ctx.stroke();
    }
    for (let x = 40; x < VIEW_WIDTH; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, 70);
      ctx.lineTo(x, FLOOR_Y);
      ctx.stroke();
    }
    // Floor boards.
    const fg = ctx.createLinearGradient(0, FLOOR_Y, 0, INVENTORY_Y);
    fg.addColorStop(0, PALETTE.floor);
    fg.addColorStop(1, PALETTE.floorDark);
    ctx.fillStyle = fg;
    ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, INVENTORY_Y - FLOOR_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    for (let x = 0; x < VIEW_WIDTH; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y);
      ctx.lineTo(x - 24, INVENTORY_Y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 3);
  }

  function drawWindow(state) {
    const cx = 470;
    const cy = 170;
    const r = 92;
    const dawn = state.flags.lampLit ? 1 : 0;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    if (dawn) {
      sky.addColorStop(0, '#f7c873');
      sky.addColorStop(0.55, '#e8a34c');
      sky.addColorStop(1, '#7d5a78');
    } else {
      sky.addColorStop(0, '#0d1a2c');
      sky.addColorStop(0.6, PALETTE.seaNight);
      sky.addColorStop(1, '#0a1520');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // Moon, or the rising sun after the lamp is lit.
    ctx.fillStyle = dawn ? '#fff3c4' : '#e8e4c8';
    ctx.beginPath();
    ctx.arc(dawn ? cx + 44 : cx - 42, dawn ? cy - 40 : cy - 44, dawn ? 22 : 18, 0, Math.PI * 2);
    ctx.fill();
    // Sea, with waves that roll on the clock.
    const seaY = cy + 18;
    ctx.fillStyle = dawn ? '#c97e4a' : '#0e2233';
    ctx.fillRect(cx - r, seaY, r * 2, r);
    ctx.strokeStyle = dawn ? 'rgba(255,235,190,0.7)' : 'rgba(140,190,230,0.5)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      const y = seaY + 14 + row * 18;
      ctx.beginPath();
      for (let x = cx - r; x <= cx + r; x += 8) {
        const wave = Math.sin((x + state.time * (30 + row * 12)) * 0.05) * 4;
        if (x === cx - r) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    // Rain, only while the night lasts.
    if (!dawn) {
      ctx.strokeStyle = 'rgba(180,210,240,0.45)';
      ctx.lineWidth = 1;
      for (const drop of state.rain) {
        const rx = ((drop.x + state.time * 60) % 1280);
        const ry = ((drop.y + state.time * drop.speed) % 720);
        if (Math.abs(rx - cx) > r + 10 || Math.abs(ry - cy) > r + 10) continue;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + drop.len);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Brass ring and crossbars.
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();
  }

  function drawFireplace(state) {
    const x = 596;
    const y = 236;
    const w = 168;
    const h = 324;
    ctx.fillStyle = '#5a5148';
    rr(x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#2a211c';
    rr(x + 18, y + 90, w - 36, h - 108, 6);
    ctx.fill();
    // Fire glow on the wall.
    const flick = 0.75 + Math.sin(state.time * 7) * 0.08 + Math.sin(state.time * 13.7) * 0.06;
    const glow = ctx.createRadialGradient(x + w / 2, y + 210, 10, x + w / 2, y + 210, 190);
    glow.addColorStop(0, `rgba(255,140,46,${0.28 * flick})`);
    glow.addColorStop(1, 'rgba(255,140,46,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 160, y - 40, w + 320, h + 120);
    // Flames.
    const fy = y + h - 40;
    for (let i = 0; i < 3; i += 1) {
      const sway = Math.sin(state.time * 6 + i * 2.1) * 6;
      const fh = (44 - i * 9) * flick;
      ctx.fillStyle = i === 0 ? PALETTE.fireOrange : i === 1 ? '#ffae3d' : PALETTE.fireYellow;
      ctx.beginPath();
      ctx.moveTo(x + 44 + i * 20 + sway, fy);
      ctx.quadraticCurveTo(x + 34 + i * 20 + sway, fy - fh * 0.7, x + 54 + i * 20 + sway, fy - fh);
      ctx.quadraticCurveTo(x + 66 + i * 20 + sway, fy - fh * 0.6, x + 64 + i * 20 + sway, fy);
      ctx.closePath();
      ctx.fill();
    }
    // Mantel with a candle and a framed chart.
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x - 12, y - 14, w + 24, 16);
    ctx.fillStyle = '#e8ddc0';
    ctx.fillRect(x + 30, y - 52, 5, 26);
    ctx.fillStyle = PALETTE.fireYellow;
    ctx.beginPath();
    ctx.arc(x + 32, y - 56, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + w - 58, y - 78, 40, 52);
    ctx.fillStyle = '#274b5e';
    ctx.fillRect(x + w - 55, y - 75, 34, 46);
    ctx.strokeStyle = 'rgba(240,230,200,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w - 50, y - 40);
    ctx.lineTo(x + w - 26, y - 66);
    ctx.stroke();
  }

  function drawRug(state) {
    const x = 400;
    const y = 578;
    const w = 260;
    const h = 58;
    ctx.fillStyle = '#7a2e2e';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 12, h / 2 - 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217,164,65,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 40 + i * 40, y + 12);
      ctx.lineTo(x + 60 + i * 40, y + h - 12);
      ctx.stroke();
    }
    if (state.flags.rugLifted) {
      ctx.fillStyle = '#241a12';
      ctx.beginPath();
      ctx.ellipse(x + 60, y + h / 2, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawShelf(state) {
    const x = 1050;
    const y = 250;
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x, y, 130, 300);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x + 8, y + 8, 114, 284);
    const colors = ['#7a3b2e', '#2e5d4b', '#3d4a7a', '#8a6b3f', '#5e2e5e', '#4a6b2e'];
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const sy = y + 22 + shelf * 92;
      for (let i = 0; i < 7; i += 1) {
        ctx.fillStyle = colors[(shelf * 7 + i) % colors.length];
        const bh = 62 - ((shelf * 3 + i * 5) % 14);
        ctx.fillRect(x + 16 + i * 15, sy + 74 - bh, 12, bh);
      }
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(x + 8, sy + 76, 114, 8);
    }
    // The logbook, glowing faintly when unread.
    ctx.fillStyle = '#8a2f27';
    ctx.fillRect(x + 34, y + 240, 56, 40);
    ctx.fillStyle = '#e8ddc0';
    ctx.fillRect(x + 38, y + 244, 48, 32);
    ctx.strokeStyle = '#8a2f27';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 42, y + 252 + i * 8);
      ctx.lineTo(x + 82, y + 252 + i * 8);
      ctx.stroke();
    }
    if (!state.flags.logbookRead) {
      const pulse = 0.4 + Math.sin(state.time * 3) * 0.2;
      ctx.strokeStyle = `rgba(255,207,110,${pulse})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 30, y + 236, 64, 48);
    }
  }

  function drawTable(state) {
    const x = 830;
    const y = 440;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x + 14, y + 34, 14, 120);
    ctx.fillRect(x + 150, y + 34, 14, 120);
    ctx.fillStyle = PALETTE.wood;
    rr(x, y, 180, 36, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 6, y + 4, 168, 6);
    // The brass lamp.
    const lx = x + 90;
    const ly = y - 6;
    if (state.flags.lampLit) {
      const flick = 0.8 + Math.sin(state.time * 9) * 0.1;
      const glow = ctx.createRadialGradient(lx, ly - 30, 6, lx, ly - 30, 170);
      glow.addColorStop(0, `rgba(255,207,110,${0.55 * flick})`);
      glow.addColorStop(1, 'rgba(255,207,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 170, ly - 200, 340, 340);
    }
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.ellipse(lx, ly + 4, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.ellipse(lx, ly - 6, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220,240,255,0.35)';
    ctx.fillRect(lx - 12, ly - 46, 24, 38);
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(lx - 12, ly - 46, 24, 38);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(lx - 4, ly - 56, 8, 12);
    if (state.flags.lampLit) {
      ctx.fillStyle = PALETTE.fireYellow;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 62);
      ctx.quadraticCurveTo(lx - 7, ly - 48, lx, ly - 42);
      ctx.quadraticCurveTo(lx + 7, ly - 48, lx, ly - 62);
      ctx.fill();
    } else if (state.flags.lampOiled) {
      ctx.fillStyle = '#3a2c14';
      ctx.fillRect(lx - 3, ly - 50, 6, 8);
    }
    // A small chart and a mug, for the table's sake.
    ctx.fillStyle = '#d9cba6';
    ctx.save();
    ctx.translate(x + 34, ly - 2);
    ctx.rotate(-0.12);
    ctx.fillRect(-16, -12, 32, 24);
    ctx.restore();
    ctx.fillStyle = '#5e2e2e';
    ctx.fillRect(x + 138, ly - 16, 18, 18);
  }

  function drawChest(state) {
    const x = 196;
    const y = 470;
    const w = 170;
    const h = 100;
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(x + 22, y + 4, 10, h - 8);
    ctx.fillRect(x + w - 32, y + 4, 10, h - 8);
    ctx.fillRect(x + 4, y + 44, w - 8, 8);
    if (state.flags.chestOpen) {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.save();
      ctx.translate(x + 4, y + 4);
      ctx.rotate(-0.5);
      ctx.fillRect(0, -46, w - 8, 46);
      ctx.restore();
      const glow = ctx.createRadialGradient(x + w / 2, y + 20, 4, x + w / 2, y + 20, 90);
      glow.addColorStop(0, 'rgba(255,207,110,0.5)');
      glow.addColorStop(1, 'rgba(255,207,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 40, y - 60, w + 80, 120);
      ctx.fillStyle = '#1c1410';
      ctx.fillRect(x + 10, y + 6, w - 20, 26);
    } else {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 4, w / 2 - 4, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 46, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241a12';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 46, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStairs(state) {
    const x = 52;
    const y = 250;
    const w = 110;
    const h = 310;
    ctx.fillStyle = '#2a1d16';
    rr(x, y, w, h, 40);
    ctx.fill();
    ctx.fillStyle = PALETTE.woodDark;
    rr(x + 8, y + 8, w - 16, h - 16, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 60 + i * 48);
      ctx.lineTo(x + w - 14, y + 60 + i * 48);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(x + w - 26, y + h / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    if (state.flags.lampLit) {
      const pulse = 0.5 + Math.sin(state.time * 4) * 0.25;
      ctx.strokeStyle = `rgba(255,207,110,${pulse})`;
      ctx.lineWidth = 3;
      rr(x + 4, y + 4, w - 8, h - 8, 36);
      ctx.stroke();
    }
    text('LANTERN', x + w / 2, y - 16, 13, PALETTE.inkDim, 'center', true);
    text('ROOM', x + w / 2, y - 2, 13, PALETTE.inkDim, 'center', true);
  }

  // ---- the people ----

  function drawBram(state) {
    const x = 695;
    const feet = FLOOR_Y;
    const sway = Math.sin(state.time * 1.4) * 1.5;
    ctx.save();
    ctx.translate(x + sway, 0);
    // Cane.
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(34, feet - 96);
    ctx.lineTo(44, feet);
    ctx.stroke();
    // Coat, hunched.
    ctx.fillStyle = '#2e4a3a';
    ctx.beginPath();
    ctx.moveTo(-26, feet);
    ctx.lineTo(-20, feet - 118);
    ctx.quadraticCurveTo(0, feet - 132, 22, feet - 116);
    ctx.lineTo(28, feet);
    ctx.closePath();
    ctx.fill();
    // Beard.
    ctx.fillStyle = '#cfc8bd';
    ctx.beginPath();
    ctx.moveTo(-12, feet - 128);
    ctx.lineTo(12, feet - 128);
    ctx.lineTo(4, feet - 96);
    ctx.closePath();
    ctx.fill();
    // Head and flat cap.
    ctx.fillStyle = '#d9b48f';
    ctx.beginPath();
    ctx.arc(0, feet - 138, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e4a3a';
    ctx.beginPath();
    ctx.ellipse(0, feet - 150, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-18, feet - 154, 36, 5);
    // Eyes.
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(-5, feet - 140, 1.8, 0, Math.PI * 2);
    ctx.arc(6, feet - 140, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWren(state) {
    const w = state.wren;
    const feet = FLOOR_Y;
    const bob = w.walking ? Math.abs(Math.sin(w.bob)) * 4 : Math.sin(state.time * 2) * 1;
    const legSwing = w.walking ? Math.sin(w.bob) * 10 : 0;
    ctx.save();
    ctx.translate(w.x, feet - bob);
    ctx.scale(w.facing, 1);
    // Boots and legs.
    ctx.strokeStyle = '#2a1d16';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-4, -52);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(5, -52);
    ctx.lineTo(9 - legSwing, 0);
    ctx.stroke();
    // Teal coat.
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-13, -96);
    ctx.quadraticCurveTo(0, -106, 14, -96);
    ctx.lineTo(19, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#256664';
    ctx.fillRect(-13, -96, 26, 8);
    // Arm, swinging as she walks.
    ctx.strokeStyle = PALETTE.teal;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(18 - legSwing * 0.6, -58);
    ctx.stroke();
    // Red scarf, tail fluttering.
    ctx.fillStyle = PALETTE.scarf;
    ctx.fillRect(-12, -104, 26, 9);
    ctx.beginPath();
    ctx.moveTo(-10, -96);
    ctx.quadraticCurveTo(-26 - Math.sin(state.time * 3) * 3, -84, -20, -70);
    ctx.lineTo(-12, -72);
    ctx.quadraticCurveTo(-16, -86, -10, -96);
    ctx.fill();
    // Head, hair bun.
    ctx.fillStyle = '#e8b48f';
    ctx.beginPath();
    ctx.arc(2, -118, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a2c17';
    ctx.beginPath();
    ctx.arc(0, -122, 14, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-8, -134, 6, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(8, -119, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDust(state) {
    ctx.fillStyle = 'rgba(240,225,190,0.35)';
    for (const mote of state.dust) {
      const x = mote.x + Math.sin(state.time * 0.3 + mote.phase) * mote.drift;
      const y = mote.y + Math.cos(state.time * 0.22 + mote.phase) * 6;
      ctx.beginPath();
      ctx.arc(x, y, mote.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- hotspots, HUD, inventory, dialogue ----

  function drawHotspotGlows(state, hovered) {
    for (const id of Object.keys(HOTSPOTS)) {
      const h = HOTSPOTS[id];
      const isHover = id === hovered;
      const pulse = 0.25 + Math.sin(state.time * 2.4) * 0.12;
      ctx.strokeStyle = isHover ? 'rgba(255,207,110,0.95)' : `rgba(255,207,110,${pulse})`;
      ctx.lineWidth = isHover ? 3 : 2;
      ctx.setLineDash([8, 6]);
      rr(h.x, h.y, h.w, h.h, 12);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isHover) {
        ctx.fillStyle = 'rgba(255,207,110,0.9)';
        ctx.beginPath();
        ctx.arc(h.x + h.w / 2, h.y - 8, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawHoverLabel(state, hovered, mouse, world) {
    if (!hovered || !mouse.inside) return;
    const verb = world.verbFor(hovered);
    ctx.font = 'bold 15px Georgia, "Times New Roman", serif';
    const w = ctx.measureText(verb).width + 22;
    const x = Math.max(8, Math.min(VIEW_WIDTH - w - 8, mouse.x + 14));
    const y = Math.max(8, mouse.y - 34);
    ctx.fillStyle = 'rgba(20,14,10,0.92)';
    rr(x, y, w, 26, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 1;
    rr(x, y, w, 26, 6);
    ctx.stroke();
    text(verb, x + 11, y + 18, 15, PALETTE.ink, 'left', true);
  }

  function drawObjective(state, world) {
    ctx.fillStyle = 'rgba(20,14,10,0.72)';
    rr(16, 12, VIEW_WIDTH - 32, 34, 8);
    ctx.fill();
    text('GULL ROCK — 11:47 PM', 30, 34, 14, PALETTE.inkDim, 'left', true);
    text(world.objective(), 640, 34, 15, PALETTE.ink, 'center');
    text('M mute · Esc pause', 1252, 34, 13, PALETTE.inkDim, 'right');
  }

  function drawItemIcon(item, x, y, size) {
    const s = size / 40;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (item === 'watch') {
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f3e9d2';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1410';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -7);
      ctx.moveTo(0, 0);
      ctx.lineTo(6, 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -15, 3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item === 'note') {
      ctx.fillStyle = '#e8ddc0';
      ctx.save();
      ctx.rotate(-0.15);
      ctx.fillRect(-11, -14, 22, 28);
      ctx.restore();
      ctx.strokeStyle = '#7a6a4a';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-7, -7 + i * 6);
        ctx.lineTo(7, -7 + i * 6);
        ctx.stroke();
      }
    } else if (item === 'key') {
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-8, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.lineTo(14, 0);
      ctx.moveTo(9, 0);
      ctx.lineTo(9, 7);
      ctx.moveTo(14, 0);
      ctx.lineTo(14, 7);
      ctx.stroke();
    } else if (item === 'oil') {
      ctx.fillStyle = '#5e6b7a';
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.lineTo(6, -10);
      ctx.lineTo(10, 12);
      ctx.lineTo(-12, 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3a4550';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, -8);
      ctx.lineTo(16, -16);
      ctx.stroke();
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(-4, -14, 8, 4);
    } else if (item === 'matches') {
      ctx.fillStyle = '#8a2f27';
      ctx.fillRect(-13, -9, 26, 18);
      ctx.fillStyle = '#e8ddc0';
      ctx.fillRect(-13, -9, 26, 6);
      ctx.strokeStyle = '#e8ddc0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -9);
      ctx.lineTo(-2, -16);
      ctx.moveTo(2, -9);
      ctx.lineTo(6, -17);
      ctx.stroke();
      ctx.fillStyle = PALETTE.fireOrange;
      ctx.beginPath();
      ctx.arc(-2, -17, 2.4, 0, Math.PI * 2);
      ctx.arc(6, -18, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawInventory(state, mouse) {
    ctx.fillStyle = '#17100b';
    ctx.fillRect(0, INVENTORY_Y, VIEW_WIDTH, VIEW_HEIGHT - INVENTORY_Y);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, INVENTORY_Y, VIEW_WIDTH, 2);
    text('INVENTORY', 24, INVENTORY_Y + 42, 13, PALETTE.inkDim, 'left', true);
    const count = state.inventory.length;
    const startX = (VIEW_WIDTH - count * SLOT_W) / 2;
    state.inventory.forEach((item, i) => {
      const x = startX + i * SLOT_W;
      const y = INVENTORY_Y + 8;
      const hovered = mouse.inside && mouse.x >= x && mouse.x <= x + SLOT_W - 8 && mouse.y >= y && mouse.y <= y + 50;
      ctx.fillStyle = state.selected === item ? 'rgba(217,164,65,0.25)' : 'rgba(255,255,255,0.05)';
      rr(x, y, SLOT_W - 8, 50, 8);
      ctx.fill();
      ctx.strokeStyle = state.selected === item ? PALETTE.brass : hovered ? 'rgba(217,164,65,0.6)' : 'rgba(138,107,63,0.5)';
      ctx.lineWidth = state.selected === item ? 2.5 : 1.5;
      rr(x, y, SLOT_W - 8, 50, 8);
      ctx.stroke();
      drawItemIcon(item, x + (SLOT_W - 8) / 2, y + 25, 34);
      if (hovered || state.selected === item) {
        text(ITEM_DEFS[item].name, x + (SLOT_W - 8) / 2, INVENTORY_Y + 76, 12, PALETTE.ink, 'center');
      }
    });
    text('Click an item, then click where to use it.', 1252, INVENTORY_Y + 42, 12, PALETTE.inkDim, 'right');
  }

  function drawDialogue(state) {
    const line = state.dialogue[0];
    if (!line) return;
    if (typing.text !== line.text) {
      typing = { text: line.text, shown: 0, at: state.time };
    }
    const target = line.text.length;
    typing.shown = Math.min(target, Math.floor((state.time - typing.at) * 42));
    const shownText = line.text.slice(0, Math.max(1, typing.shown));
    ctx.fillStyle = 'rgba(24,17,12,0.94)';
    rr(DIALOGUE_X, DIALOGUE_Y, DIALOGUE_W, DIALOGUE_H, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(DIALOGUE_X, DIALOGUE_Y, DIALOGUE_W, DIALOGUE_H, 12);
    ctx.stroke();
    text(line.speaker.toUpperCase(), DIALOGUE_X + 24, DIALOGUE_Y + 28, 14, PALETTE.brass, 'left', true);
    const lines = wrapText(shownText, DIALOGUE_W - 48, 19);
    lines.forEach((l, i) => text(l, DIALOGUE_X + 24, DIALOGUE_Y + 58 + i * 24, 19, PALETTE.ink));
    if (typing.shown >= target) {
      const blink = Math.sin(state.time * 5) > 0 ? 1 : 0.25;
      ctx.fillStyle = `rgba(217,164,65,${blink})`;
      ctx.beginPath();
      ctx.moveTo(DIALOGUE_X + DIALOGUE_W - 30, DIALOGUE_Y + DIALOGUE_H - 18);
      ctx.lineTo(DIALOGUE_X + DIALOGUE_W - 18, DIALOGUE_Y + DIALOGUE_H - 18);
      ctx.lineTo(DIALOGUE_X + DIALOGUE_W - 24, DIALOGUE_Y + DIALOGUE_H - 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  function dialogueTyping() {
    return typing.shown < typing.text.length;
  }

  function advanceDialogue(state) {
    if (!state.dialogue[0]) return false;
    if (dialogueTyping()) {
      typing.shown = typing.text.length;
      return true;
    }
    state.dialogue.shift();
    typing = { text: '', shown: 0, at: state.time };
    return true;
  }

  // ---- overlays ----

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(12,9,8,0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text('THE LAST LIGHT', VIEW_WIDTH / 2, 250, 64, '#f3e9d2', 'center', true);
    text('OF GULL ROCK', VIEW_WIDTH / 2, 310, 64, PALETTE.brass, 'center', true);
    text('A point-and-click mystery in one stormy night', VIEW_WIDTH / 2, 356, 20, PALETTE.inkDim, 'center');
    text('The lamp is dark. Dawn is three hours away. Light it — or the ship turns back.', VIEW_WIDTH / 2, 392, 18, PALETTE.ink, 'center');
    const blink = Math.sin(state.time * 4) > -0.2;
    if (blink) text('Click or press Space to begin', VIEW_WIDTH / 2, 460, 22, '#ffd23e', 'center', true);
    text('Click to walk · click a glowing hotspot to use it · arrows/WASD walk · E uses · Tab cycles · M mutes', VIEW_WIDTH / 2, 520, 15, PALETTE.inkDim, 'center');
    if (best > 0) text(`Fastest lighting: ${formatTime(best)}`, VIEW_WIDTH / 2, 556, 15, PALETTE.inkDim, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(12,9,8,0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text('PAUSED', VIEW_WIDTH / 2, 340, 52, PALETTE.ink, 'center', true);
    text('Esc or click to carry on', VIEW_WIDTH / 2, 390, 18, PALETTE.inkDim, 'center');
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function drawWin(state, best) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    g.addColorStop(0, 'rgba(247,200,115,0.25)');
    g.addColorStop(0.6, 'rgba(232,163,76,0.12)');
    g.addColorStop(1, 'rgba(12,9,8,0.5)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text('THE LIGHT IS LIT', VIEW_WIDTH / 2, 250, 56, '#ffe9b0', 'center', true);
    text('Dawn breaks over Gull Rock, and far out on the grey water', VIEW_WIDTH / 2, 310, 20, PALETTE.ink, 'center');
    text('the supply ship turns toward the light.', VIEW_WIDTH / 2, 340, 20, PALETTE.ink, 'center');
    const seconds = Math.max(1, Math.round(state.wonAt - state.startedAt));
    text(`Lit in ${formatTime(seconds)} · ${state.clicks} clicks`, VIEW_WIDTH / 2, 400, 18, PALETTE.inkDim, 'center');
    if (best > 0 && seconds <= best) text('A new fastest lighting!', VIEW_WIDTH / 2, 436, 18, '#ffd23e', 'center', true);
    text('Click or press Space to play again', VIEW_WIDTH / 2, 500, 20, '#ffd23e', 'center', true);
  }

  function drawScene(state, world, mouse, hovered) {
    drawWall(state);
    drawWindow(state);
    drawFireplace(state);
    drawRug(state);
    drawShelf(state);
    drawStairs(state);
    drawChest(state);
    drawTable(state);
    drawBram(state);
    drawWren(state);
    drawDust(state);
    drawHotspotGlows(state, hovered);
    drawHoverLabel(state, hovered, mouse, world);
    drawObjective(state, world);
    drawInventory(state, mouse);
    drawDialogue(state);
  }

  function draw(state, world, screen, mouse, hovered, best) {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    if (screen === SCREEN_TITLE) {
      drawScene(state, world, mouse, null);
      drawTitle(state, best);
      return;
    }
    drawScene(state, world, mouse, hovered);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_WIN) drawWin(state, best);
  }

  return { draw, drawScene, advanceDialogue, dialogueTyping, formatTime };
}
