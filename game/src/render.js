// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. The whole
// circuit is drawn in one frame, so the track, the cars, the lap counter, the speed and the
// finish line are all visible at a glance. Canvas text for the HUD and the panels.
import { CAR, FIELD, FONT, KMH_PER_PXS, PALETTE, TOTAL_LAPS, TRACK_HALF, TRACK_WIDTH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };
const MINIMAP = { x: 1090, y: 16, w: 174, h: 96 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

/** "1:23.456" for a time in seconds. */
export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.---';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  const whole = Math.floor(rest);
  const millis = Math.floor((rest - whole) * 1000);
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const lapLabel = cachedLabel('LAP ');
  const speedLabel = cachedLabel('');

  // Fixed decorations, placed once where the track is not: palm trees, sand patches,
  // a grandstand and the tyre stack by the first corner.
  const trees = [];
  const sand = [];
  {
    let seed = 1234567;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 26; i += 1) {
      trees.push({ x: 40 + rnd() * 1200, y: 100 + rnd() * 560, r: 9 + rnd() * 6 });
    }
    for (let i = 0; i < 5; i += 1) {
      sand.push({ x: 60 + rnd() * 1160, y: 110 + rnd() * 540, rx: 46 + rnd() * 40, ry: 22 + rnd() * 18 });
    }
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function pathThrough(points, close) {
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) context.lineTo(points[i][0], points[i][1]);
    if (close) context.closePath();
  }

  function drawGrass() {
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.grassDark;
    for (const patch of sand) {
      context.beginPath();
      context.ellipse(patch.x, patch.y, patch.rx, patch.ry, 0.4, 0, Math.PI * 2);
      context.fill();
    }
    for (const tree of trees) {
      context.fillStyle = PALETTE.treeTrunk;
      context.fillRect(tree.x - 2, tree.y - 2, 4, 8);
      context.fillStyle = PALETTE.tree;
      context.beginPath();
      context.arc(tree.x, tree.y - 4, tree.r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#388e3c';
      context.beginPath();
      context.arc(tree.x - tree.r * 0.3, tree.y - tree.r * 0.4, tree.r * 0.55, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawTrack(track) {
    const points = track.points;
    // Red/white kerbs on the outside edge, then the asphalt.
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.strokeStyle = PALETTE.kerbRed;
    context.lineWidth = TRACK_WIDTH + 10;
    pathThrough(points, true);
    context.stroke();
    context.strokeStyle = PALETTE.asphalt;
    context.lineWidth = TRACK_WIDTH;
    pathThrough(points, true);
    context.stroke();
    // Centre dashes.
    context.strokeStyle = PALETTE.centreLine;
    context.lineWidth = 3;
    context.setLineDash([18, 26]);
    pathThrough(points, true);
    context.stroke();
    context.setLineDash([]);
    // Edge lines.
    context.strokeStyle = 'rgba(245,245,245,0.85)';
    context.lineWidth = 2;
    context.beginPath();
    for (let i = 0; i < track.count; i += 1) {
      const a = points[i];
      const b = points[(i + 1) % track.count];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const x1 = a[0] + nx * (TRACK_HALF - 4);
      const y1 = a[1] + ny * (TRACK_HALF - 4);
      if (i === 0) context.moveTo(x1, y1);
      else context.lineTo(x1, y1);
    }
    context.closePath();
    context.stroke();

    // The checkered start/finish line across the track at sample 0.
    const p = points[0];
    const heading = track.heading[0];
    const nx = Math.cos(heading + Math.PI / 2);
    const ny = Math.sin(heading + Math.PI / 2);
    const cols = 8;
    const rows = 2;
    const cellW = TRACK_WIDTH / cols;
    const cellH = 12;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const along = Math.cos(heading) * (r * cellH - cellH);
        const across = -TRACK_HALF + c * cellW;
        context.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#fafafa';
        context.save();
        context.translate(p[0] + Math.cos(heading) * (r * cellH - cellH) + nx * across, p[1] + Math.sin(heading) * (r * cellH - cellH) + ny * across);
        context.rotate(heading);
        context.fillRect(0, 0, cellH + 1, cellW + 1);
        context.restore();
        void along;
      }
    }
    // Grandstand beside the start straight, clear of the HUD panels.
    context.fillStyle = PALETTE.grandstand;
    context.fillRect(820, 56, 220, 34);
    context.fillStyle = '#78909c';
    for (let i = 0; i < 8; i += 1) context.fillRect(828 + i * 26, 62, 18, 8);
    text('NEON COAST GP', 930, 82, 15, PALETTE.text, 'center', 'bold');
  }

  function drawCar(car, isPlayer) {
    context.save();
    context.translate(car.x, car.y);
    context.rotate(car.angle);
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.fillRect(-CAR.length / 2 + 2, -CAR.width / 2 + 3, CAR.length, CAR.width);
    context.fillStyle = car.color;
    context.beginPath();
    context.roundRect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 6);
    context.fill();
    context.fillStyle = '#102027';
    context.beginPath();
    context.roundRect(2, -CAR.width / 2 + 4, 12, CAR.width - 8, 3);
    context.fill();
    context.fillStyle = '#e8f4f8';
    context.fillRect(CAR.length / 2 - 4, -CAR.width / 2 + 3, 3, 4);
    context.fillRect(CAR.length / 2 - 4, CAR.width / 2 - 7, 3, 4);
    context.fillStyle = '#111111';
    context.fillRect(-CAR.length / 2 + 2, -CAR.width / 2 - 2, 8, 4);
    context.fillRect(-CAR.length / 2 + 2, CAR.width / 2 - 2, 8, 4);
    context.fillRect(CAR.length / 2 - 10, -CAR.width / 2 - 2, 8, 4);
    context.fillRect(CAR.length / 2 - 10, CAR.width / 2 - 2, 8, 4);
    text(String(car.number), -2, 4, 12, '#ffffff', 'center', 'bold');
    context.restore();
    if (isPlayer) {
      context.strokeStyle = '#ffffff';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(car.x, car.y, CAR.length / 2 + 8, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawMinimap(state) {
    const track = state.track;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of track.points) {
      minX = Math.min(minX, p[0]);
      minY = Math.min(minY, p[1]);
      maxX = Math.max(maxX, p[0]);
      maxY = Math.max(maxY, p[1]);
    }
    const sx = MINIMAP.w / (maxX - minX);
    const sy = MINIMAP.h / (maxY - minY);
    const scale = Math.min(sx, sy) * 0.92;
    const ox = MINIMAP.x + (MINIMAP.w - (maxX - minX) * scale) / 2;
    const oy = MINIMAP.y + (MINIMAP.h - (maxY - minY) * scale) / 2;
    const map = (x, y) => [ox + (x - minX) * scale, oy + (y - minY) * scale];
    context.fillStyle = 'rgba(16,24,32,0.75)';
    context.beginPath();
    context.roundRect(MINIMAP.x - 6, MINIMAP.y - 6, MINIMAP.w + 12, MINIMAP.h + 12, 8);
    context.fill();
    context.strokeStyle = '#cfd8dc';
    context.lineWidth = 3;
    context.lineJoin = 'round';
    context.beginPath();
    track.points.forEach((p, i) => {
      const [x, y] = map(p[0], p[1]);
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.stroke();
    for (const car of [state.player, ...state.rivals]) {
      const [x, y] = map(car.x, car.y);
      context.fillStyle = car.color;
      context.beginPath();
      context.arc(x, y, car === state.player ? 5 : 3.5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHud(state, best) {
    context.textBaseline = 'top';
    // Top-left: lap and position.
    context.fillStyle = 'rgba(16,24,32,0.78)';
    context.beginPath();
    context.roundRect(16, 16, 210, 92, 10);
    context.fill();
    text(lapLabel(state.lap) + ` / ${TOTAL_LAPS}`, 32, 28, 30, PALETTE.text, 'left', 'bold');
    text(`P${state.position} / 4`, 32, 66, 22, PALETTE.gold, 'left', 'bold');
    // Top-centre: race time and best lap.
    context.fillStyle = 'rgba(16,24,32,0.78)';
    context.beginPath();
    context.roundRect(490, 16, 300, 92, 10);
    context.fill();
    text(formatTime(state.time), 640, 26, 30, PALETTE.text, 'center', 'bold');
    text(`BEST LAP  ${formatTime(state.bestLap)}`, 640, 66, 18, PALETTE.muted, 'center');
    drawMinimap(state);
    // Bottom-right: big speed readout.
    context.fillStyle = 'rgba(16,24,32,0.78)';
    context.beginPath();
    context.roundRect(1090, 600, 174, 104, 10);
    context.fill();
    const kmh = Math.round(Math.abs(state.player.speed) * KMH_PER_PXS);
    text(speedLabel(kmh), 1177, 612, 44, PALETTE.text, 'center', 'bold');
    text('km/h', 1177, 664, 18, PALETTE.muted, 'center');
    // Bottom-left: off-track warning and lap times.
    if (state.player.offTrack) {
      text('OFF TRACK — SLOW DOWN', 32, 668, 22, '#ff8a65', 'left', 'bold');
    } else if (state.lapTimes.length > 0) {
      text(`LAP ${state.lapTimes.length}  ${formatTime(state.lapTimes[state.lapTimes.length - 1])}`, 32, 668, 20, PALETTE.muted, 'left');
    }
    if (best > 0) text(`BEST RACE  ${formatTime(best)}`, 32, 636, 16, PALETTE.muted, 'left');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(16,24,32,0.92)';
    context.beginPath();
    context.roundRect(x, y, PANEL.width, height, 12);
    context.fill();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.gold, 'center', 'bold');
  }

  function drawField(state) {
    drawGrass();
    drawTrack(state.track);
    for (const car of state.rivals) drawCar(car, false);
    drawCar(state.player, true);
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      drawPanel(
        'NEON COAST GP',
        [
          '3 laps around the Neon Coast circuit. Beat the 3 rivals.',
          'Drive with ↑ ↓ or W S. Steer with ← → or A D. Pause with P.',
          'Stay on the asphalt — the grass is slow. First over the line wins.',
          best > 0 ? `Best race so far: ${formatTime(best)}` : 'No race finished yet — set the first time!',
        ],
        'Press Space or click to start',
      );
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_COUNTDOWN) {
      const n = Math.ceil(state.countdown);
      context.textBaseline = 'alphabetic';
      text(n > 0 ? String(n) : 'GO!', FIELD.width / 2, FIELD.height / 2 - 40, 110, n > 0 ? '#ff5252' : '#69f0ae', 'center', 'bold');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The race will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `You finished P${state.position} of 4 in ${formatTime(state.finishTime)}.`,
        `Best lap ${formatTime(state.bestLap)} — ${state.lapTimes.map((t) => formatTime(t)).join('  ·  ')}`,
        best > 0 ? `Best race so far: ${formatTime(best)}` : '',
      ];
      drawPanel(state.position === 1 ? 'YOU WIN!' : 'RACE OVER', lines, 'Press Space or click to race again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
