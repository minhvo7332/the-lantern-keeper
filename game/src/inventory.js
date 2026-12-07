// The inventory strip: what Wren carries, drawn as little painted icons in slots
// along the bottom of the screen. Clicking an item selects it; clicking a hotspot
// then tries to use it there. The strip always shows, even when it is empty.
export const ITEMS = {
  key: { id: 'key', name: 'Brass key', hint: 'The lamp-room key, warm from Bram’s pocket.' },
  oil: { id: 'oil', name: 'Oil can', hint: 'Lamp oil, sloshing. Enough for one long night.' },
  matches: { id: 'matches', name: 'Matches', hint: 'A box of matches, dry as tinder.' },
};

export function createInventory() {
  const held = [];
  let selectedId = null;

  function has(id) {
    return held.some((item) => item.id === id);
  }

  function add(id) {
    if (has(id)) return false;
    held.push(ITEMS[id]);
    return true;
  }

  function remove(id) {
    const index = held.findIndex((item) => item.id === id);
    if (index === -1) return false;
    held.splice(index, 1);
    if (selectedId === id) selectedId = null;
    return true;
  }

  function select(id) {
    selectedId = selectedId === id ? null : id;
    return selectedId;
  }

  function selected() {
    return selectedId;
  }

  function list() {
    return held.slice();
  }

  function count() {
    return held.length;
  }

  return { has, add, remove, select, selected, list, count };
}
