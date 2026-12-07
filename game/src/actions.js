// What happens when Wren reaches a hotspot: the puzzle's answers, in the story's
// own words. Each action speaks through the dialogue box and plays one sound, so
// the player always knows what answered back. Bram's lines remember the milestones.
import { HOTSPOTS } from './world.js';

const GULL_LINES = [
  { speaker: 'Wren', text: 'A gull, judging me from its post. Fair. I would judge me too.' },
  { speaker: 'Gull', text: 'Kree! (Translation: the tide is coming in, and so is that ship.)' },
  { speaker: 'Wren', text: 'It has seen a hundred keepers come and go. It is not impressed yet.' },
];

export function createActions(world, inventory, dialogue, audio) {
  const state = world.state;

  function finishLamp() {
    state.lampLit = true;
    state.finished = true;
    audio.lampLit();
    dialogue.sayAll([
      { speaker: 'Wren', text: 'The lamp catches — light! It is burning, bright as a second moon!' },
      { speaker: 'Wren', text: 'There — the Merryweather sees it. She is turning away from the rocks.' },
    ]);
    setTimeout(() => audio.fanfare(), 1200);
  }

  function act(id, selectedItem) {
    if (id === 'bram') {
      audio.talk();
      if (!state.metBram) {
        state.metBram = true;
        state.hasKey = true;
        inventory.add('key');
        audio.pickup();
        dialogue.sayAll([
          { speaker: 'Bram', text: 'Wren! The Merryweather is coming in with the storm, and the great lamp is dark.' },
          { speaker: 'Bram', text: 'Take my key. Oil is in the shed, matches in the cottage. Oil her first — then a flame.' },
          { speaker: 'Wren', text: 'Oil first, then a flame. I will not let her down, Bram.' },
        ]);
        return 'key';
      }
      if (state.lampLit) {
        dialogue.say('Bram', 'You did it, girl. The light is burning, and the ship is safe. A keeper, through and through.');
        return 'talk';
      }
      if (state.lampOiled) {
        dialogue.say('Bram', 'She is oiled and ready. Now a match, Wren — steady hands, and mind the wind.');
        return 'talk';
      }
      if (state.hasOil && state.hasMatches) {
        dialogue.say('Bram', 'Oil and matches both? Good. Up the tower, oil the lamp, then strike. The ship is counting on you.');
        return 'talk';
      }
      if (state.hasOil) {
        dialogue.say('Bram', 'You have the oil. Matches are in the cottage, by the stove — do not dawdle.');
        return 'talk';
      }
      if (state.hasMatches) {
        dialogue.say('Bram', 'Matches in hand. The oil can is in the shed, behind the lobster pots.');
        return 'talk';
      }
      dialogue.say('Bram', 'Oil in the shed, matches in the cottage. And mind you oil her before you strike a match.');
      return 'talk';
    }

    if (id === 'shed') {
      if (state.hasOil) {
        audio.denied();
        dialogue.say('Wren', 'Nothing left in the shed but lobster pots and old rope.');
        return 'none';
      }
      state.hasOil = true;
      inventory.add('oil');
      audio.pickup();
      dialogue.say('Wren', 'The oil can — full, and heavy. One lamp, one long night. This will do.');
      return 'oil';
    }

    if (id === 'cottage') {
      if (state.hasMatches) {
        audio.denied();
        dialogue.say('Wren', 'The cottage is quiet. The stove ticks. Nothing more to take.');
        return 'none';
      }
      state.hasMatches = true;
      inventory.add('matches');
      audio.pickup();
      dialogue.say('Wren', 'Matches, dry as tinder. Now the lamp — oil first, then a flame.');
      return 'matches';
    }

    if (id === 'lampDoor') {
      if (state.doorOpen) {
        audio.denied();
        dialogue.say('Wren', 'The door stands open. Up the tower, then.');
        return 'none';
      }
      if (!state.hasKey) {
        audio.denied();
        dialogue.say('Wren', 'Locked. The key is with Bram — he never lets it out of his pocket.');
        return 'none';
      }
      state.doorOpen = true;
      audio.unlockDoor();
      dialogue.say('Wren', 'The key turns. The lamp room is open — up the winding stair.');
      return 'door';
    }

    if (id === 'lamp') {
      if (state.lampLit) {
        dialogue.say('Wren', 'The great lamp burns, sweeping the sea. Let every ship see it.');
        return 'none';
      }
      if (!state.doorOpen) {
        audio.denied();
        dialogue.say('Wren', 'The lamp room is locked. Bram holds the key.');
        return 'none';
      }
      if (selectedItem === 'matches' && !state.lampOiled) {
        audio.denied();
        dialogue.say('Wren', 'No — a dry lamp will not catch. Oil first, then a flame. Bram said so.');
        return 'none';
      }
      if (selectedItem === 'oil' && state.lampOiled) {
        audio.denied();
        dialogue.say('Wren', 'She is oiled already. Now a match.');
        return 'none';
      }
      if (!state.lampOiled) {
        if (!state.hasOil) {
          audio.denied();
          dialogue.say('Wren', 'The lamp is dry as bone. It needs oil — the can is in the shed.');
          return 'none';
        }
        state.lampOiled = true;
        inventory.remove('oil');
        audio.pour();
        dialogue.say('Wren', 'Oil, glugging into the reservoir. She is ready for a flame.');
        return 'oil';
      }
      if (!state.hasMatches) {
        audio.denied();
        dialogue.say('Wren', 'She is oiled and waiting. Matches are in the cottage, by the stove.');
        return 'none';
      }
      inventory.remove('matches');
      audio.strike();
      finishLamp();
      return 'lit';
    }

    if (id === 'gull') {
      audio.gull();
      const line = GULL_LINES[state.gullJokes % GULL_LINES.length];
      state.gullJokes += 1;
      dialogue.say(line.speaker, line.text);
      return 'gull';
    }

    if (id === 'chart') {
      audio.talk();
      if (state.lampLit) {
        dialogue.say('Wren', 'High tide at midnight — and the Merryweather safe. The chart can rest.');
      } else {
        dialogue.say('Wren', 'The tide chart: the Merryweather makes the point at half past nine. The lamp must burn by then.');
      }
      return 'chart';
    }

    return 'none';
  }

  return { act };
}

export { HOTSPOTS };
