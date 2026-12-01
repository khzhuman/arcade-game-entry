// NOVA LOOP — audio.js
// All sound is synthesized with WebAudio from code: no audio files, no
// network. The context is created lazily on the first user gesture so the
// game never complains on load. Everything is guarded: if audio is
// unavailable the game stays silent and keeps playing.
window.NL = window.NL || {};

NL.createAudio = function () {
  const audio = {
    ctx: null,
    muted: false
  };

  audio.ensure = function () {
    if (audio.ctx || audio.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio.ctx = new AC();
    } catch (err) { audio.ctx = null; }
  };

  audio.toggleMute = function () {
    audio.muted = !audio.muted;
    if (audio.muted && audio.ctx) {
      try { audio.ctx.close(); } catch (err) { /* already closed */ }
      audio.ctx = null;
    }
    return audio.muted;
  };

  // One short oscillator blip, sliding from freq to slideTo.
  audio.blip = function (freq, dur, type, vol, slideTo) {
    if (!audio.ctx || audio.muted) return;
    try {
      const t = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
      gain.gain.setValueAtTime(vol || 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(audio.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) { /* sound is optional */ }
  };

  // A ring flown through: pitch climbs with the chain.
  audio.ring = function (chain) {
    const base = 520 + Math.min(chain, 12) * 45;
    audio.blip(base, 0.16, 'sine', 0.14, base * 1.6);
    audio.blip(base * 2, 0.1, 'triangle', 0.05, base * 2.4);
  };

  // A graze: a tiny tick, barely there.
  audio.graze = function () {
    audio.blip(1900, 0.05, 'square', 0.04, 2400);
  };

  // Dying: a low burst downwards.
  audio.death = function () {
    audio.blip(220, 0.5, 'sawtooth', 0.16, 40);
    audio.blip(110, 0.6, 'triangle', 0.12, 30);
  };

  // Clearing a wave: a little rising arpeggio.
  audio.waveClear = function () {
    audio.blip(523, 0.12, 'triangle', 0.12);
    setTimeout(function () { audio.blip(659, 0.12, 'triangle', 0.12); }, 90);
    setTimeout(function () { audio.blip(784, 0.2, 'triangle', 0.14); }, 180);
  };

  // Starting a run: one soft click.
  audio.start = function () {
    audio.blip(440, 0.08, 'sine', 0.1, 660);
  };

  return audio;
};
