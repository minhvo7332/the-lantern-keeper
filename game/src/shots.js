// The screenshot scenes behind ?shot=title|gathered|lighting|finale. Each one plays
// the real rules forward from a fresh world — the same walk-to and act calls a
// player's clicks make, with Wren's walk shortened so the frame is reached at once
// — so the frame is what real play looks like, and the same seed always gives the
// same frame. The game then paints twice and sets window.__shotReady.
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function playForward(api, steps) {
  for (const step of steps) {
    if (step.walkTo) api.walkInstant(step.walkTo);
    if (step.act) api.actNow(step.act);
    if (step.say) api.sayNow(step.say);
    if (step.setTime) api.setElapsed(step.setTime);
    if (step.wait) api.advance(step.wait);
  }
}

/**
 * Stage the named scene on a fresh world and return the screen to draw over it.
 * Any other name stages the title.
 */
export function stageShot(name, api) {
  api.resetWorld();
  if (name === 'title') {
    api.sayNow({ speaker: 'Bram', text: 'Wren! The Merryweather is coming in with the storm, and the great lamp is dark.' });
    return { screen: SCREEN_TITLE };
  }
  if (name === 'gathered') {
    playForward(api, [
      { walkTo: 'bram', act: 'bram' },
      { walkTo: 'shed', act: 'shed' },
      { walkTo: 'cottage', act: 'cottage' },
      { walkTo: 'lampDoor' },
      { say: { speaker: 'Bram', text: 'Oil her first — then a flame. The Merryweather is counting on you, Wren.' } },
    ]);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'lighting') {
    playForward(api, [
      { walkTo: 'bram', act: 'bram' },
      { walkTo: 'shed', act: 'shed' },
      { walkTo: 'cottage', act: 'cottage' },
      { walkTo: 'lampDoor', act: 'lampDoor' },
      { walkTo: 'lamp', act: 'lamp' },
      { say: { speaker: 'Wren', text: 'She is oiled and waiting. One match — steady hands, mind the wind.' } },
    ]);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'finale') {
    playForward(api, [
      { walkTo: 'bram', act: 'bram' },
      { walkTo: 'shed', act: 'shed' },
      { walkTo: 'cottage', act: 'cottage' },
      { walkTo: 'lampDoor', act: 'lampDoor' },
      { walkTo: 'lamp', act: 'lamp' },
      { walkTo: 'lamp', act: 'lamp' },
      { setTime: 187 },
      { wait: 2.5 },
    ]);
    return { screen: SCREEN_END };
  }
  return { screen: SCREEN_TITLE };
}
