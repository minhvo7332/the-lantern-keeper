// The dialogue box: a queue of lines, typed out letter by letter, one speaker at a
// time. A click (or Space) finishes the line being typed, then moves to the next.
// The box is part of the scene, so the screenshots always carry a dialogue line.
export function createDialogue(onLineShown) {
  let queue = [];
  let current = null;
  let shown = 0;
  let typing = false;
  let holdSeconds = 0;

  const TYPE_SECONDS_PER_CHAR = 0.018;

  function say(speaker, text) {
    queue.push({ speaker, text });
    if (!current) advance();
  }

  function sayAll(lines) {
    for (const line of lines) queue.push(line);
    if (!current) advance();
  }

  function advance() {
    current = queue.shift() ?? null;
    shown = 0;
    typing = current !== null;
    holdSeconds = 0;
    if (current && onLineShown) onLineShown(current);
  }

  /** A click while dialogue is up: finish the line, or take the next one. */
  function press() {
    if (!current) return false;
    if (typing) {
      shown = current.text.length;
      typing = false;
      holdSeconds = 0;
      return true;
    }
    advance();
    return true;
  }

  function update(dt) {
    if (!current) return;
    if (typing) {
      shown += dt / TYPE_SECONDS_PER_CHAR;
      if (shown >= current.text.length) {
        shown = current.text.length;
        typing = false;
        holdSeconds = 0;
      }
    } else {
      holdSeconds += dt;
    }
  }

  function visibleText() {
    if (!current) return '';
    return current.text.slice(0, Math.floor(shown));
  }

  function isBusy() {
    return current !== null;
  }

  function isTyping() {
    return typing;
  }

  function speaker() {
    return current ? current.speaker : '';
  }

  function clear() {
    queue = [];
    current = null;
    shown = 0;
    typing = false;
  }

  return { say, sayAll, press, update, visibleText, isBusy, isTyping, speaker, clear };
}
