// The painter: everything on screen is drawn here, in code, from the dusk palette
// — no image files, no network. Sky, sea, cliff, lighthouse, cottage, jetty, the
// two keepers and the gull, then the dialogue box, the inventory strip and the
// title and ending overlays. The scene lives above the dialogue and inventory
// strips, so the character and the hotspots are never hidden behind them.
// Hotspots shimmer faintly; the hovered one glows and names itself, so the cursor
// always says what answers back.
import { PALETTE, PATH, VIEW, BEAM, WALK } from './config.js';
import { HOTSPOTS } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const DIALOGUE = { x: 90, y: 520, w: 1100, h: 96 };
const INVENTORY = { x: 90, y: 628, w: 1100, h: 76, slot: 64, gap: 12 };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const grain = document.createElement('canvas');
  grain.width = VIEW.width;
  grain.height = VIEW.height;
  const grainCtx = grain.getContext('2d');
  // Fixed film grain, painted once so it never flickers.
  let grainSeed = 1234567;
  const grainRandom = () => {
    grainSeed = (grainSeed * 1103515245 + 12345) % 2147483648;
    return grainSeed / 2147483648;
  };
  for (let i = 0; i < 5200; i += 1) {
    const alpha = grainRandom() * 0.05;
    grainCtx.fillStyle = grainRandom() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    grainCtx.fillRect(grainRandom() * VIEW.width, grainRandom() * VIEW.height, 1.4, 1.4);
  }

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(stars, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(0.85, PALETTE.skyLow);
    sky.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, 340);
    // Stars, fading in overhead.
    for (const star of stars) {
      const twinkle = 0.35 + 0.3 * Math.sin(time * 1.3 + star.twinkle);
      ctx.fillStyle = `rgba(255, 244, 214, ${twinkle * (1 - star.y / 260)})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    // Low sun, half sunk behind the sea.
    const sun = ctx.createRadialGradient(300, 328, 4, 300, 328, 130);
    sun.addColorStop(0, 'rgba(255, 196, 110, 0.95)');
    sun.addColorStop(0.4, 'rgba(255, 150, 80, 0.45)');
    sun.addColorStop(1, 'rgba(255, 150, 80, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(140, 190, 320, 160);
    ctx.fillStyle = '#ffd98f';
    ctx.beginPath();
    ctx.arc(300, 330, 34, Math.PI, 0);
    ctx.fill();
    // Slow clouds.
    ctx.fillStyle = 'rgba(28, 32, 64, 0.55)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 290 + time * 6) % 1500) - 110;
      const cy = 50 + i * 28;
      ellipse(cx, cy, 120, 16);
      ellipse(cx + 60, cy + 8, 90, 13);
    }
  }

  function drawSea(state, time) {
    const sea = ctx.createLinearGradient(0, 330, 0, 440);
    sea.addColorStop(0, PALETTE.seaLight);
    sea.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = sea;
    ctx.fillRect(0, 330, VIEW.width, 110);
    // Sun road on the water.
    ctx.fillStyle = 'rgba(255, 178, 102, 0.16)';
    ctx.beginPath();
    ctx.moveTo(230, 340);
    ctx.lineTo(370, 340);
    ctx.lineTo(430, 440);
    ctx.lineTo(170, 440);
    ctx.closePath();
    ctx.fill();
    // Wave glints, drifting with the seeded phases.
    for (const wave of state.seedWaves) {
      const shimmer = 0.10 + 0.10 * Math.sin(time * wave.speed + wave.phase);
      ctx.strokeStyle = `rgba(214, 236, 240, ${shimmer})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const offset = Math.sin(time * 0.7 + wave.phase) * 8;
      ctx.moveTo(wave.x + offset, wave.y);
      ctx.lineTo(wave.x + offset + wave.length, wave.y);
      ctx.stroke();
    }
    // The Merryweather, sailing in once the lamp burns.
    if (state.shipX > -170) {
      const sx = state.shipX;
      const sy = 352;
      ctx.fillStyle = '#101623';
      ctx.beginPath();
      ctx.moveTo(sx - 52, sy);
      ctx.lineTo(sx + 58, sy);
      ctx.lineTo(sx + 42, sy + 16);
      ctx.lineTo(sx - 38, sy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(sx - 8, sy - 42, 4, 42);
      ctx.fillRect(sx + 18, sy - 32, 4, 32);
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy - 42);
      ctx.lineTo(sx + 26, sy - 26);
      ctx.lineTo(sx - 4, sy - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 210, 122, 0.9)';
      ctx.fillRect(sx - 30, sy + 2, 8, 6);
      ctx.fillRect(sx - 12, sy + 2, 8, 6);
    }
  }

  function drawCliffAndGround() {
    // The headland the lighthouse stands on.
    ctx.fillStyle = PALETTE.cliff;
    ctx.beginPath();
    ctx.moveTo(880, 446);
    ctx.lineTo(920, 398);
    ctx.lineTo(1140, 398);
    ctx.lineTo(1280, 420);
    ctx.lineTo(1280, 446);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.cliffLight;
    ctx.beginPath();
    ctx.moveTo(920, 398);
    ctx.lineTo(1000, 398);
    ctx.lineTo(960, 446);
    ctx.lineTo(900, 446);
    ctx.closePath();
    ctx.fill();
    // Foreground dune.
    const ground = ctx.createLinearGradient(0, 430, 0, 720);
    ground.addColorStop(0, PALETTE.grassLight);
    ground.addColorStop(0.25, PALETTE.grass);
    ground.addColorStop(1, '#232b1c');
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.moveTo(0, 446);
    ctx.quadraticCurveTo(420, 428, 760, 446);
    ctx.lineTo(1280, 436);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    // The worn path Wren walks, just above the dialogue box.
    ctx.strokeStyle = 'rgba(216, 190, 150, 0.5)';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(60, 512);
    ctx.quadraticCurveTo(500, 498, 800, 510);
    ctx.quadraticCurveTo(1000, 518, 1180, 502);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 96, 66, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8;
      const x = 60 + t * 1120;
      const y = 512 - 8 * Math.sin(t * Math.PI);
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 4);
      ctx.lineTo(x + 8, y + 4);
      ctx.stroke();
    }
    // Grass tufts along the top of the ground.
    ctx.strokeStyle = 'rgba(140, 160, 100, 0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 60; i += 1) {
      const gx = (i * 97) % 1280;
      const gy = 452 + ((i * 53) % 62);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 9);
      ctx.moveTo(gx + 3, gy);
      ctx.lineTo(gx + 5, gy - 8);
      ctx.stroke();
    }
  }

  function drawLighthouse(state, time) {
    const x = 1020;
    const baseY = 440;
    const topY = 96;
    // Tower: cream with red bands, slightly tapered.
    ctx.fillStyle = PALETTE.towerCream;
    ctx.beginPath();
    ctx.moveTo(x - 34, baseY);
    ctx.lineTo(x - 20, topY + 46);
    ctx.lineTo(x + 20, topY + 46);
    ctx.lineTo(x + 34, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.towerRed;
    for (const bandY of [290, 205]) {
      ctx.beginPath();
      ctx.moveTo(x - 30 + (bandY - baseY) * 0.06, bandY);
      ctx.lineTo(x + 30 - (bandY - baseY) * 0.06, bandY);
      ctx.lineTo(x + 28 - (bandY + 34 - baseY) * 0.06, bandY + 34);
      ctx.lineTo(x - 28 + (bandY + 34 - baseY) * 0.06, bandY + 34);
      ctx.closePath();
      ctx.fill();
    }
    // Gallery rail and lamp room.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x - 34, topY + 40, 68, 8);
    ctx.fillStyle = '#20242e';
    ctx.fillRect(x - 26, topY + 8, 52, 34);
    const lampGlow = state.lampLit ? 0.95 : state.lampOiled ? 0.45 : 0.18;
    ctx.fillStyle = `rgba(255, 214, 130, ${lampGlow})`;
    ctx.fillRect(x - 20, topY + 12, 40, 26);
    ctx.strokeStyle = '#20242e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 20, topY + 12, 40, 26);
    ctx.beginPath();
    ctx.moveTo(x - 4, topY + 12);
    ctx.lineTo(x - 4, topY + 38);
    ctx.moveTo(x + 12, topY + 12);
    ctx.lineTo(x + 12, topY + 38);
    ctx.stroke();
    // Roof cap.
    ctx.fillStyle = PALETTE.towerRed;
    ctx.beginPath();
    ctx.moveTo(x - 30, topY + 8);
    ctx.lineTo(x, topY - 14);
    ctx.lineTo(x + 30, topY + 8);
    ctx.closePath();
    ctx.fill();
    // Door at the tower foot.
    ctx.fillStyle = state.doorOpen ? '#1a120c' : PALETTE.woodDark;
    roundRect(x - 36, baseY - 74, 34, 74, 6);
    ctx.fill();
    ctx.fillStyle = '#c9a35c';
    ctx.beginPath();
    ctx.arc(x - 8, baseY - 40, 3, 0, Math.PI * 2);
    ctx.fill();
    // The beam, sweeping the sea once the lamp burns.
    if (state.lampLit) {
      const angle = state.beamAngle;
      const bx = x;
      const by = topY + 25;
      const beam = ctx.createLinearGradient(bx, by, bx + Math.cos(angle) * BEAM.length, by + Math.sin(angle) * BEAM.length);
      beam.addColorStop(0, 'rgba(255, 224, 150, 0.6)');
      beam.addColorStop(1, 'rgba(255, 224, 150, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      const half = BEAM.spread;
      ctx.lineTo(bx + Math.cos(angle - half) * BEAM.length, by + Math.sin(angle - half) * BEAM.length);
      ctx.lineTo(bx + Math.cos(angle + half) * BEAM.length, by + Math.sin(angle + half) * BEAM.length);
      ctx.closePath();
      ctx.fill();
      // Lamp halo.
      const halo = ctx.createRadialGradient(bx, by, 2, bx, by, 90);
      halo.addColorStop(0, 'rgba(255, 220, 140, 0.7)');
      halo.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(bx - 90, by - 90, 180, 180);
    } else if (state.lampOiled) {
      ctx.fillStyle = 'rgba(255, 214, 130, 0.12)';
      ellipse(x, topY + 25, 34, 22);
    }
  }

  function drawCottageAndShed(state) {
    // Cottage.
    ctx.fillStyle = PALETTE.cottageWall;
    ctx.fillRect(140, 400, 190, 108);
    ctx.fillStyle = PALETTE.roof;
    ctx.beginPath();
    ctx.moveTo(128, 402);
    ctx.lineTo(235, 340);
    ctx.lineTo(342, 402);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a3b2c';
    ctx.fillRect(296, 350, 22, 44);
    // Warm windows.
    ctx.fillStyle = PALETTE.windowGlow;
    ctx.fillRect(158, 428, 34, 30);
    ctx.fillRect(272, 428, 34, 30);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(158, 428, 34, 30);
    ctx.strokeRect(272, 428, 34, 30);
    ctx.beginPath();
    ctx.moveTo(175, 428);
    ctx.lineTo(175, 458);
    ctx.moveTo(289, 428);
    ctx.lineTo(289, 458);
    ctx.stroke();
    // Door.
    ctx.fillStyle = PALETTE.wood;
    roundRect(216, 444, 40, 64, 5);
    ctx.fill();
    ctx.fillStyle = '#c9a35c';
    ctx.beginPath();
    ctx.arc(248, 478, 3, 0, Math.PI * 2);
    ctx.fill();
    // Tide chart pinned by the door.
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillRect(268, 404, 44, 34);
    ctx.strokeStyle = '#8a744e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(268, 404, 44, 34);
    ctx.strokeStyle = '#5d6b8a';
    ctx.beginPath();
    ctx.moveTo(272, 432);
    ctx.quadraticCurveTo(282, 416, 292, 428);
    ctx.quadraticCurveTo(302, 438, 308, 424);
    ctx.stroke();
    // Shed.
    ctx.fillStyle = '#7d6242';
    ctx.fillRect(352, 408, 118, 100);
    ctx.fillStyle = '#4a3220';
    ctx.beginPath();
    ctx.moveTo(344, 410);
    ctx.lineTo(411, 370);
    ctx.lineTo(478, 410);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(352 + i * 29, 408);
      ctx.lineTo(352 + i * 29, 508);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.woodDark;
    roundRect(396, 444, 34, 64, 4);
    ctx.fill();
    if (!state.hasOil) {
      // The oil can, glinting through the shed's open slats.
      ctx.fillStyle = '#3f6b4f';
      ctx.fillRect(362, 484, 22, 18);
      ctx.fillStyle = '#c9a35c';
      ctx.fillRect(380, 488, 10, 4);
    }
    // Lobster pots beside the shed.
    ctx.strokeStyle = '#8a6a3e';
    ctx.lineWidth = 2;
    for (const px of [478, 500]) {
      ctx.strokeRect(px, 480, 26, 26);
      ctx.beginPath();
      ctx.moveTo(px, 493);
      ctx.lineTo(px + 26, 493);
      ctx.stroke();
    }
  }

  function drawJetty() {
    ctx.fillStyle = '#5d4630';
    for (let i = 0; i < 7; i += 1) {
      ctx.fillRect(560 + i * 26, 436, 22, 10);
    }
    ctx.fillStyle = '#4a3524';
    ctx.fillRect(552, 440, 8, 26);
    ctx.fillRect(724, 440, 8, 26);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(742, 424, 6, 42);
  }

  function drawGull(state, time) {
    const x = 775;
    const y = 398;
    const bob = Math.sin(time * 2.2) * 2;
    ctx.fillStyle = '#e8e6df';
    ellipse(x, y + bob, 16, 10);
    ctx.beginPath();
    ctx.arc(x + 12, y - 8 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(x + 18, y - 9 + bob);
    ctx.lineTo(x + 26, y - 6 + bob);
    ctx.lineTo(x + 18, y - 5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#14101c';
    ctx.beginPath();
    ctx.arc(x + 14, y - 10 + bob, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cfd0c8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 2 + bob);
    ctx.quadraticCurveTo(x - 20, y - 8 + bob, x - 26, y - 2 + bob);
    ctx.stroke();
  }

  function drawBram(state, time) {
    const x = 331;
    const y = PATH.y;
    const sway = Math.sin(time * 0.9) * 1.5;
    // Long grey coat.
    ctx.fillStyle = '#5d5a66';
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x - 11, y - 52);
    ctx.lineTo(x + 11, y - 52);
    ctx.lineTo(x + 14, y);
    ctx.closePath();
    ctx.fill();
    // Head and white beard.
    ctx.fillStyle = '#d9b48f';
    ctx.beginPath();
    ctx.arc(x, y - 62, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e6df';
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 58);
    ctx.quadraticCurveTo(x, y - 34, x + 9, y - 58);
    ctx.quadraticCurveTo(x, y - 50, x - 9, y - 58);
    ctx.fill();
    // Cap.
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.arc(x, y - 68, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 12, y - 70, 24, 4);
    // Lantern in hand, glowing warm.
    const lx = x + 20 + sway;
    const ly = y - 34;
    ctx.strokeStyle = '#2c2620';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 10, y - 44);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 22);
    glow.addColorStop(0, 'rgba(255, 210, 122, 0.8)');
    glow.addColorStop(1, 'rgba(255, 210, 122, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 22, ly - 22, 44, 44);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(lx - 5, ly - 8, 10, 14);
    ctx.fillStyle = PALETTE.windowGlow;
    ctx.fillRect(lx - 3, ly - 5, 6, 8);
  }

  function drawWren(state, time) {
    const wren = state.wren;
    const x = wren.x;
    const y = wren.y;
    const walking = wren.walking;
    const phase = wren.stepPhase;
    const bob = walking ? Math.abs(Math.sin(phase)) * WALK.bob : Math.sin(time * 1.8) * 0.8;
    const legSwing = walking ? Math.sin(phase) * 7 : 0;
    const facing = wren.facing;
    // Legs.
    ctx.strokeStyle = '#2e3440';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - 26 - bob);
    ctx.lineTo(x - 4 + legSwing, y);
    ctx.moveTo(x, y - 26 - bob);
    ctx.lineTo(x + 4 - legSwing, y);
    ctx.stroke();
    // Teal coat.
    ctx.fillStyle = '#2f6b6b';
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 26 - bob);
    ctx.lineTo(x - 9, y - 56 - bob);
    ctx.lineTo(x + 9, y - 56 - bob);
    ctx.lineTo(x + 12, y - 26 - bob);
    ctx.closePath();
    ctx.fill();
    // Red scarf, fluttering.
    ctx.fillStyle = '#b03a2a';
    ctx.fillRect(x - 8, y - 58 - bob, 16, 6);
    const flutter = Math.sin(time * 3 + phase) * 3;
    ctx.beginPath();
    ctx.moveTo(x - facing * 6, y - 56 - bob);
    ctx.lineTo(x - facing * 22, y - 50 - bob + flutter);
    ctx.lineTo(x - facing * 20, y - 46 - bob + flutter);
    ctx.lineTo(x - facing * 4, y - 52 - bob);
    ctx.closePath();
    ctx.fill();
    // Head, hair bun.
    ctx.fillStyle = '#d9b48f';
    ctx.beginPath();
    ctx.arc(x, y - 66 - bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath();
    ctx.arc(x, y - 69 - bob, 9, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - facing * 8, y - 76 - bob, 4, 0, Math.PI * 2);
    ctx.fill();
    // Arm reaching toward where she walks.
    ctx.strokeStyle = '#2f6b6b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + facing * 6, y - 50 - bob);
    ctx.lineTo(x + facing * 14, y - 38 - bob + (walking ? Math.sin(phase) * 3 : 0));
    ctx.stroke();
    // Soft shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(x, y + 2, 16, 4);
  }

  function drawHotspotHints(state, hoverId, time) {
    for (const id of Object.keys(HOTSPOTS)) {
      const spot = HOTSPOTS[id];
      const cx = spot.rect.x + spot.rect.w / 2;
      const cy = spot.rect.y + spot.rect.h / 2;
      const pulse = 0.5 + 0.5 * Math.sin(time * 2 + cx * 0.01);
      const isHover = hoverId === id;
      // A faint sparkle above each usable thing; the hovered one glows gold.
      ctx.fillStyle = isHover ? `rgba(255, 200, 100, ${0.7 + 0.3 * pulse})` : `rgba(255, 220, 150, ${0.25 + 0.2 * pulse})`;
      const r = isHover ? 7 : 4;
      ctx.beginPath();
      ctx.arc(cx, spot.rect.y - 14, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 14, spot.rect.y - 4, r * 0.6, 0, Math.PI * 2);
      ctx.arc(cx + 14, spot.rect.y - 6, r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      if (isHover) {
        ctx.strokeStyle = 'rgba(255, 200, 100, 0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        roundRect(spot.rect.x - 6, spot.rect.y - 6, spot.rect.w + 12, spot.rect.h + 12, 10);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  function drawItemIcon(itemId, x, y, size) {
    const s = size / 48;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (itemId === 'key') {
      ctx.strokeStyle = '#c9a35c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(16, 16, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(22, 22);
      ctx.lineTo(38, 38);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(32, 32);
      ctx.lineTo(38, 26);
      ctx.moveTo(36, 36);
      ctx.lineTo(42, 30);
      ctx.stroke();
    } else if (itemId === 'oil') {
      ctx.fillStyle = '#3f6b4f';
      roundRect(8, 18, 24, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#2c4f38';
      ctx.fillRect(28, 10, 12, 10);
      ctx.beginPath();
      ctx.moveTo(38, 12);
      ctx.lineTo(44, 20);
      ctx.lineTo(38, 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a35c';
      ctx.fillRect(12, 22, 6, 12);
      ctx.fillStyle = '#e8dcc0';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('OIL', 12, 34);
    } else if (itemId === 'matches') {
      ctx.fillStyle = '#8a4a2e';
      roundRect(8, 14, 32, 22, 3);
      ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(8, 14, 32, 8);
      ctx.strokeStyle = '#d9c69a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(14 + i * 9, 40);
        ctx.lineTo(14 + i * 9, 28);
        ctx.stroke();
        ctx.fillStyle = '#b03a2a';
        ctx.beginPath();
        ctx.arc(14 + i * 9, 27, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawDialogue(dialogue, time) {
    if (!dialogue.isBusy()) return;
    const { x, y, w, h } = DIALOGUE;
    ctx.fillStyle = 'rgba(20, 16, 28, 0.82)';
    roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = '#c9a35c';
    ctx.lineWidth = 2;
    roundRect(x, y, w, h, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(dialogue.speaker(), x + 20, y + 26);
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '17px Georgia, serif';
    wrapText(dialogue.visibleText(), x + 20, y + 52, w - 40, 24);
    if (!dialogue.isTyping()) {
      const blink = 0.4 + 0.6 * Math.abs(Math.sin(time * 3));
      ctx.fillStyle = `rgba(255, 179, 71, ${blink})`;
      ctx.font = '13px Georgia, serif';
      ctx.fillText('click to continue ▸', x + w - 150, y + h - 12);
    }
  }

  function wrapText(text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let lineY = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, lineY);
        line = word;
        lineY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, lineY);
  }

  function drawInventory(inventory, selectedId) {
    const { x, y, w, h, slot, gap } = INVENTORY;
    ctx.fillStyle = 'rgba(20, 16, 28, 0.78)';
    roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 163, 92, 0.6)';
    ctx.lineWidth = 1.5;
    roundRect(x, y, w, h, 12);
    ctx.stroke();
    ctx.fillStyle = '#cbb28a';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('WREN’S PACK', x + 16, y + 28);
    const items = inventory.list();
    for (let i = 0; i < 4; i += 1) {
      const sx = x + 150 + i * (slot + gap);
      const sy = y + 8;
      const item = items[i];
      ctx.fillStyle = item && item.id === selectedId ? 'rgba(255, 179, 71, 0.35)' : 'rgba(255, 255, 255, 0.07)';
      roundRect(sx, sy, slot, slot, 8);
      ctx.fill();
      ctx.strokeStyle = item && item.id === selectedId ? PALETTE.accent : 'rgba(201, 163, 92, 0.45)';
      ctx.lineWidth = item && item.id === selectedId ? 2.5 : 1.5;
      roundRect(sx, sy, slot, slot, 8);
      ctx.stroke();
      if (item) {
        drawItemIcon(item.id, sx + 8, sy + 8, 48);
        ctx.fillStyle = '#e8dcc0';
        ctx.font = '11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.name, sx + slot / 2, sy + slot - 6);
        ctx.textAlign = 'left';
      }
    }
    ctx.fillStyle = '#9a8a6a';
    ctx.font = '12px Georgia, serif';
    ctx.fillText('Click an item to hold it, then click where it belongs.', x + 460, y + 30);
    ctx.fillText('M mute · H help · Tab next hotspot', x + 460, y + 52);
  }

  function drawHoverLabel(label, mouseX, mouseY) {
    if (!label) return;
    ctx.font = 'bold 15px Georgia, serif';
    const width = ctx.measureText(label).width + 24;
    const lx = Math.max(8, Math.min(VIEW.width - width - 8, mouseX + 16));
    const ly = Math.max(8, mouseY - 34);
    ctx.fillStyle = 'rgba(20, 16, 28, 0.9)';
    roundRect(lx, ly, width, 28, 8);
    ctx.fill();
    ctx.strokeStyle = '#c9a35c';
    ctx.lineWidth = 1.5;
    roundRect(lx, ly, width, 28, 8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillText(label, lx + 12, ly + 19);
  }

  function drawTitle(state, time) {
    ctx.fillStyle = 'rgba(12, 10, 22, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillText('The Lantern Keeper', VIEW.width / 2, 240);
    ctx.shadowBlur = 0;
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillStyle = '#e8c98f';
    ctx.fillText('A point-and-click tale of one lamp, one storm, one ship.', VIEW.width / 2, 282);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillText('The Merryweather is coming in with the storm, and the great lamp is dark.', VIEW.width / 2, 330);
    ctx.fillText('Talk to Bram. Find oil and matches. Light the lamp before half past nine.', VIEW.width / 2, 358);
    const pulse = 0.6 + 0.4 * Math.sin(time * 2.4);
    ctx.fillStyle = `rgba(255, 179, 71, ${pulse})`;
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('— Click anywhere to begin —', VIEW.width / 2, 440);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#cbb28a';
    ctx.fillText('Click to walk · Click a glowing thing to use it · Click an item, then the lamp', VIEW.width / 2, 480);
    ctx.textAlign = 'left';
  }

  function drawEnding(state) {
    ctx.fillStyle = 'rgba(12, 10, 22, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = 'bold 52px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 16;
    ctx.fillText('The Merryweather is safe', VIEW.width / 2, 300);
    ctx.shadowBlur = 0;
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillStyle = '#e8c98f';
    const minutes = Math.floor(state.elapsedSeconds / 60);
    const seconds = Math.floor(state.elapsedSeconds % 60).toString().padStart(2, '0');
    ctx.fillText(`Wren lit the great lamp in ${minutes}:${seconds} — and the light brought her home.`, VIEW.width / 2, 348);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillText('Press R or click to play again.', VIEW.width / 2, 400);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, dialogue, inventory, hover, mouse, time) {
    fitCanvas();
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawSky(state.seedStars, time);
    drawSea(state, time);
    drawCliffAndGround();
    drawJetty();
    drawCottageAndShed(state);
    drawLighthouse(state, time);
    drawGull(state, time);
    drawBram(state, time);
    drawWren(state, time);
    drawHotspotHints(state, hover ? hover.id : null, time);
    if (screen === SCREEN_TITLE) drawTitle(state, time);
    drawDialogue(dialogue, time);
    drawInventory(inventory, inventory.selected());
    if (screen === SCREEN_PLAY) drawHoverLabel(hover ? hover.verb : null, mouse.x, mouse.y);
    if (screen === SCREEN_END) drawEnding(state);
    // Vignette and grain, last, over everything.
    const vignette = ctx.createRadialGradient(640, 360, 300, 640, 360, 780);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(10,8,18,0.42)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.drawImage(grain, 0, 0);
  }

  return { draw, drawItemIcon, INVENTORY, DIALOGUE };
}
