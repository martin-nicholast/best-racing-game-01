// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from
// a fresh world for a fixed number of steps, steered by a simple autopilot (aim at a point ahead
// on the centreline, lift off where the track bends hard), so the frame is what a short race
// really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_FINISH, nearestSample, pointAhead } from './world.js';
import { SCREEN_COUNTDOWN, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 300;
const LOOKAHEAD = 150;

/** Steer toward the centreline point ahead of the player; brake for a hard bend. */
function autopilot(world) {
  const state = world.state;
  const car = state.player;
  const near = nearestSample(state.track, car.x, car.y);
  const target = pointAhead(state.track, near.index, LOOKAHEAD);
  const want = Math.atan2(target.y - car.y, target.x - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
  const sharp = Math.abs(diff) > 0.6;
  return { steer, throttle: sharp && car.speed > 200 ? 0 : 1, brake: sharp && car.speed > 260 ? 1 : 0 };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best time to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let finished = false;
  for (let index = 0; index < limit / STEP; index += 1) {
    const drive = autopilot(world);
    if (world.step(STEP, drive.steer, drive.throttle, drive.brake) & EVENT_FINISH) {
      finished = true;
      break;
    }
  }
  if (name === 'end') {
    return { screen: finished ? SCREEN_OVER : SCREEN_PLAY, best: finished ? world.state.finishTime : 0 };
  }
  return { screen: world.state.go ? SCREEN_PLAY : SCREEN_COUNTDOWN, best: 0 };
}
