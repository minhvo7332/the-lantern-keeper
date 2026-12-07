// Every sound in the game is synthesised with WebAudio: no audio files, no network.
// A soft pad hums under the scene; clicks, chimes, a gull and the lamp's whoosh are
// short oscillator and noise envelopes. Audio starts on the first user gesture.
export function createAudio() {
  let context = null;
  let master = null;
  let padNodes = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** Call from any user gesture: unlocks audio and starts the evening pad. */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') void context.resume();
    startPad();
  }

  function tone(frequency, seconds, type, volume, when = 0, slideTo = null) {
    if (!context || !master) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  function noise(seconds, volume, filterFrequency, when = 0) {
    if (!context || !master) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  /** The evening pad: two slow detuned sines and a low fifth, breathing gently. */
  function startPad() {
    if (!context || !master || padNodes) return;
    const gain = context.createGain();
    gain.gain.value = 0.05;
    gain.connect(master);
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    const voices = [110, 164.81, 220].map((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.type = index === 2 ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = index === 0 ? -4 : 3;
      oscillator.connect(gain);
      oscillator.start();
      return oscillator;
    });
    lfo.start();
    padNodes = { gain, voices, lfo };
  }

  function setMuted(value) {
    muted = value;
    if (master && context) master.gain.setTargetAtTime(value ? 0 : 0.5, context.currentTime, 0.05);
  }

  return {
    unlock,
    setMuted,
    isMuted: () => muted,
    click() { tone(660, 0.07, 'sine', 0.12); },
    step() { noise(0.06, 0.05, 500); },
    pickup() { tone(523.25, 0.12, 'sine', 0.16); tone(783.99, 0.18, 'sine', 0.14, 0.08); },
    unlockDoor() { tone(180, 0.1, 'square', 0.1); tone(120, 0.16, 'square', 0.1, 0.09); noise(0.12, 0.08, 900, 0.05); },
    pour() { noise(0.5, 0.1, 1400); tone(300, 0.4, 'sine', 0.05, 0, 420); },
    strike() { noise(0.09, 0.16, 3200); tone(880, 0.1, 'sine', 0.1, 0.05); },
    lampLit() {
      tone(196, 1.4, 'sine', 0.14, 0, 392);
      tone(294, 1.4, 'sine', 0.1, 0.1, 440);
      noise(0.9, 0.1, 700, 0);
      tone(523.25, 0.5, 'sine', 0.12, 0.5);
      tone(659.25, 0.6, 'sine', 0.12, 0.65);
      tone(783.99, 0.9, 'sine', 0.12, 0.8);
    },
    gull() { tone(1150, 0.16, 'sawtooth', 0.045, 0, 820); tone(1150, 0.14, 'sawtooth', 0.04, 0.2, 900); },
    talk() { tone(392, 0.09, 'sine', 0.07); tone(330, 0.09, 'sine', 0.06, 0.09); },
    denied() { tone(220, 0.14, 'sine', 0.1, 0, 185); },
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => tone(frequency, 0.5, 'triangle', 0.14, index * 0.13));
    },
  };
}
