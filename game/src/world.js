// The game's rules and state, with no drawing and no browser in it: the circuit (a smoothed
// closed loop cut into samples), the player's car physics, three rival cars that follow the
// centreline, laps, checkpoints and the race clock. step() advances one fixed step and returns
// what happened as bit flags, so the caller can react without the world knowing about screens
// or sound. Nothing here allocates after createWorld returns.
import {
  CAR, COUNTDOWN, FIELD, RIVALS, TOTAL_LAPS, TRACK_HALF, TRACK_POINTS, TRACK_SAMPLES,
} from './config.js';

export const EVENT_FINISH = 1;
export const EVENT_LAP = 2;
export const EVENT_COUNTDOWN_GO = 4;

/** One Catmull-Rom point on a closed loop. */
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

/** Build the circuit: sampled centreline points, their headings and arc lengths. */
export function buildTrack() {
  const points = [];
  const n = TRACK_POINTS.length;
  const per = Math.floor(TRACK_SAMPLES / n);
  for (let i = 0; i < n; i += 1) {
    const p0 = TRACK_POINTS[(i - 1 + n) % n];
    const p1 = TRACK_POINTS[i];
    const p2 = TRACK_POINTS[(i + 1) % n];
    const p3 = TRACK_POINTS[(i + 2) % n];
    for (let j = 0; j < per; j += 1) points.push(catmullRom(p0, p1, p2, p3, j / per));
  }
  const count = points.length;
  const heading = new Array(count);
  const cum = new Array(count + 1);
  cum[0] = 0;
  for (let i = 0; i < count; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % count];
    heading[i] = Math.atan2(b[1] - a[1], b[0] - a[0]);
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return { points, heading, cum, count, length: cum[count] };
}

/** The nearest centreline sample to (x, y): index and distance in pixels. */
export function nearestSample(track, x, y) {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < track.count; i += 1) {
    const p = track.points[i];
    const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return { index: best, dist: Math.sqrt(bestDist) };
}

/** A point on the centreline `ahead` pixels past sample `index`, plus its heading. */
export function pointAhead(track, index, ahead) {
  const target = (track.cum[index] + ahead) % track.length;
  let lo = 0;
  let hi = track.count;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (track.cum[mid] <= target) lo = mid + 1;
    else hi = mid;
  }
  const i = Math.max(0, lo - 1);
  const j = (i + 1) % track.count;
  const seg = track.cum[j] - track.cum[i] || 1;
  const t = (target - track.cum[i]) / seg;
  const a = track.points[i];
  const b = track.points[j];
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, heading: track.heading[i] };
}

function makeCar(color, number) {
  return { x: 0, y: 0, angle: 0, speed: 0, color, number, dist: 0, lap: 1, offTrack: false };
}

export function createWorld(random) {
  const track = buildTrack();
  const player = makeCar('#29b6f6', 3);
  const rivals = RIVALS.map((r) => {
    const car = makeCar(r.color, r.number);
    car.baseSpeed = r.speed;
    car.offset = r.offset;
    return car;
  });
  const state = {
    track,
    player,
    rivals,
    time: 0,
    countdown: COUNTDOWN,
    go: false,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    bestLap: 0,
    finished: false,
    finishTime: 0,
    position: 4,
    lastSample: 0,
    passedHalf: false,
  };

  /** Line the cars up on the grid, player at the back, facing down the start straight. */
  function reset() {
    state.time = 0;
    state.countdown = COUNTDOWN;
    state.go = false;
    state.lap = 1;
    state.lapStart = 0;
    state.lapTimes = [];
    state.bestLap = 0;
    state.finished = false;
    state.finishTime = 0;
    state.position = 4;
    state.passedHalf = false;
    // Line the cars up on the grid, rivals ahead and the player at the back, facing down
    // the start straight.
    const cars = [...rivals, player];
    cars.forEach((car, i) => {
      const row = Math.floor(i / 2);
      const side = i % 2 === 0 ? -1 : 1;
      const back = track.length - 70 - row * 52;
      const at = pointAhead(track, 0, back % track.length);
      const nx = Math.cos(at.heading + Math.PI / 2);
      const ny = Math.sin(at.heading + Math.PI / 2);
      car.x = at.x + nx * side * 22;
      car.y = at.y + ny * side * 22;
      car.angle = at.heading;
      car.speed = 0;
      car.dist = back;
      car.lap = 1;
      car.offTrack = false;
    });
    state.lastSample = nearestSample(track, player.x, player.y).index;
    state.startDist = player.dist;
  }

  /** Steer helper: turn `angle` toward `target` by at most `maxTurn` radians. */
  function turnToward(angle, target, maxTurn) {
    let diff = target - angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > maxTurn) return angle + maxTurn;
    if (diff < -maxTurn) return angle - maxTurn;
    return angle + diff;
  }

  function stepPlayer(dt, steer, throttle, brake) {
    const car = player;
    const near = nearestSample(track, car.x, car.y);
    car.offTrack = near.dist > TRACK_HALF + 4;
    const grip = car.offTrack ? 0.45 : 1;
    if (throttle > 0) car.speed += CAR.accel * grip * dt;
    if (brake > 0) {
      car.speed -= (car.speed > 5 ? CAR.brake : CAR.accel * 0.6) * dt;
    }
    const top = car.offTrack ? CAR.offTrackTopSpeed : CAR.topSpeed;
    car.speed -= car.speed * (car.offTrack ? CAR.offTrackDrag : CAR.drag) * dt * 0.4;
    if (car.speed > top) car.speed = top;
    if (car.speed < -CAR.reverseMax) car.speed = -CAR.reverseMax;
    if (throttle === 0 && brake === 0 && Math.abs(car.speed) < 4) car.speed = 0;

    const steerFactor = Math.min(1, Math.abs(car.speed) / 140) * (car.speed < 0 ? -1 : 1);
    const rate = CAR.steerRate * steerFactor * (1 - Math.min(0.45, Math.abs(car.speed) / CAR.topSpeed * 0.45));
    car.angle = turnToward(car.angle, car.angle + steer * rate * dt, Math.abs(steer * rate * dt));

    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;
    car.x = Math.min(FIELD.width - 10, Math.max(10, car.x));
    car.y = Math.min(FIELD.height - 10, Math.max(10, car.y));

    // Lap progress: follow the nearest sample around the loop, counting wraps.
    const now = nearestSample(track, car.x, car.y);
    let delta = now.index - state.lastSample;
    if (delta > track.count / 2) delta -= track.count;
    if (delta < -track.count / 2) delta += track.count;
    state.lastSample = now.index;
    const stepDist = (delta * track.length) / track.count;
    car.dist += stepDist;
    // Race distance counts from the grid: the first lap is the run to the line plus one loop.
    const raceDist = car.dist - state.startDist;
    const progress = ((raceDist % track.length) + track.length) % track.length;
    if (progress > track.length / 2) state.passedHalf = true;
    return { progress };
  }

  function stepRivals(dt) {
    for (const car of rivals) {
      const gap = player.dist - car.dist;
      let speed = car.baseSpeed * (1 + 0.06 * Math.sin(state.time * 0.7 + car.number));
      if (gap > 500) speed *= 1.05;
      else if (gap < -500) speed *= 0.95;
      car.dist += speed * dt;
      car.speed = speed;
      const at = pointAhead(track, 0, ((car.dist % track.length) + track.length) % track.length);
      const nx = Math.cos(at.heading + Math.PI / 2);
      const ny = Math.sin(at.heading + Math.PI / 2);
      car.x = at.x + nx * car.offset;
      car.y = at.y + ny * car.offset;
      car.angle = at.heading;
      car.lap = Math.floor((car.dist - state.startDist) / track.length) + 1;
    }
  }

  function racePosition() {
    const all = [player, ...rivals];
    const sorted = [...all].sort((a, b) => b.dist - a.dist);
    return sorted.indexOf(player) + 1;
  }

  /**
   * One fixed step. `steer` is -1, 0 or 1; `throttle` and `brake` are 0 or 1.
   * During the countdown the cars hold still; after the finish the world idles.
   */
  function step(dt, steer, throttle, brake) {
    let events = 0;
    if (!state.go) {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.go = true;
        state.time = 0;
        state.lapStart = 0;
        events |= EVENT_COUNTDOWN_GO;
      }
      return events;
    }
    if (state.finished) return events;
    state.time += dt;

    const before = Math.floor((player.dist - state.startDist) / track.length);
    stepPlayer(dt, steer, throttle, brake);
    stepRivals(dt);
    state.position = racePosition();

    const after = Math.floor((player.dist - state.startDist) / track.length);
    if (after > before && state.passedHalf) {
      state.passedHalf = false;
      const lapTime = state.time - state.lapStart;
      state.lapTimes.push(lapTime);
      if (state.bestLap === 0 || lapTime < state.bestLap) state.bestLap = lapTime;
      state.lapStart = state.time;
      if (after >= TOTAL_LAPS) {
        state.finished = true;
        state.finishTime = state.time;
        state.lap = TOTAL_LAPS;
        events |= EVENT_FINISH;
      } else {
        state.lap = after + 1;
        events |= EVENT_LAP;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, track, turnToward, nearestSample, pointAhead };
}
