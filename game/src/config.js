// NOVA LOOP — config.js
// Every tuning number for the game lives here, in one place.
// Nothing in this file touches the network or the DOM.
window.NL = window.NL || {};

NL.CONFIG = {
  // Arena (fixed logical size; the canvas is exactly this big).
  W: 1280,
  H: 720,

  // Nova the comet.
  NOVA_RADIUS: 14,
  NOVA_ACCEL: 1500,       // px/s^2 while steering
  NOVA_MAX_SPEED: 430,    // px/s
  NOVA_DAMPING: 1.6,      // velocity decay per second when not steering
  DIVE_SPEED: 880,        // px/s burst while diving
  DIVE_TIME: 0.45,        // seconds a dive lasts
  DIVE_COOLDOWN: 0.9,     // seconds before the next dive
  DIVE_SCORE_MULT: 2,     // rings flown through while diving pay double

  // Rings of light.
  RING_RADIUS: 52,
  RING_SCORE: 100,        // base points per ring, times the chain
  RING_PASS_DIST: 0.62,   // fraction of the ring radius that counts as "through"
  RING_LIFETIME: 16,      // seconds before an unflown ring fades away
  RING_TARGET_COUNT: 5,   // rings kept live on screen

  // Chain multiplier.
  CHAIN_MAX: 12,
  CHAIN_START: 1,

  // Graze: flying very close to a wisp without touching it.
  GRAZE_SCORE: 25,
  GRAZE_DIST: 82,         // centre distance that counts as a graze
  GRAZE_MIN_SPEED: 200,   // must be moving fast for a graze to count
  GRAZE_RESET_DIST: 170,  // drift this far away before the wisp can graze again

  // Lives and waves.
  LIVES: 3,
  WAVE_BASE_RINGS: 6,     // rings to clear wave 1
  WAVE_RING_STEP: 2,      // extra rings per wave
  WAVE_CLEAR_BONUS: 500,  // times the wave number
  INVULN_TIME: 2.2,       // seconds of safety after a hit
  DEATH_BANNER_TIME: 1.4, // seconds the death reason stays on screen

  // Threats.
  WISP_RADIUS: 26,
  WISP_BASE_SPEED: 90,
  WISP_SPEED_PER_WAVE: 12,
  WISP_MAX_COUNT: 12,
  ASTEROID_MIN_R: 16,
  ASTEROID_MAX_R: 30,
  ASTEROID_SPEED: 55,

  // Palette: a dark sky, neon light, one purple threat.
  COLORS: {
    bgTop: '#070a1c',
    bgBottom: '#04050d',
    star: '#cfe8ff',
    ringA: '#37f5ff',   // cyan
    ringB: '#ff4fd8',   // magenta
    ringCore: '#ffffff',
    novaCore: '#ffffff',
    novaMid: '#ffd23e',
    novaTail: '#ff7a1a',
    wispGlow: '#8a3cff',
    wispCore: '#0d0218',
    asteroid: '#8d8578',
    asteroidDark: '#5c564c',
    score: '#ffffff',
    chain: '#ffd23e',
    danger: '#ff4d5e',
    ok: '#37f5ff',
    dim: '#8fa3c8'
  }
};

// Rings a wave asks for: wave 1 wants 6, then +2 every wave.
NL.waveTarget = function (wave) {
  return NL.CONFIG.WAVE_BASE_RINGS + NL.CONFIG.WAVE_RING_STEP * (wave - 1);
};
