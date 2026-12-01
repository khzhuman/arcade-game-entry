// NOVA LOOP — render.js
// Everything the eye sees: the starfield, the rings, the wisps, Nova,
// the HUD (score top-centre, lives top-left, wave top-right) and the
// title / pause / game-over panels. All sprites are drawn from code.
window.NL = window.NL || {};

NL.render = function (ctx, world, time) {
  const C = NL.CONFIG;
  const W = C.W, H = C.H;

  ctx.save();
  // Screen shake after a hit.
  if (world.shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * world.shake,
      (Math.random() - 0.5) * world.shake
    );
  }

  drawBackground(ctx, world, time);
  drawRings(ctx, world, time);
  drawAsteroids(ctx, world);
  drawWisps(ctx, world, time);
  drawNova(ctx, world, time);
  drawParticles(ctx, world);
  drawPopups(ctx, world);

  ctx.restore();

  // Red flash on a hit, drawn over the world but under the HUD.
  if (world.flash > 0) {
    ctx.fillStyle = 'rgba(255,60,80,' + (world.flash * 0.22).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
  }

  if (world.state !== 'title' && world.state !== 'gameover') drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world, time);
  if (world.state === 'paused') drawPaused(ctx, world);
  if (world.state === 'gameover') drawGameOver(ctx, world, time);
  if (world.deathT > 0 && world.state === 'playing') drawDeathBanner(ctx, world);
  if (world.waveClearT > 0 && world.state === 'playing') drawWaveClearBanner(ctx, world);
};

function drawBackground(ctx, world, time) {
  const C = NL.CONFIG;
  const g = ctx.createLinearGradient(0, 0, 0, C.H);
  g.addColorStop(0, C.COLORS.bgTop);
  g.addColorStop(1, C.COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, C.W, C.H);

  // Three faint nebulae, fixed in place.
  nebula(ctx, 220, 150, 260, 'rgba(90,40,160,0.16)');
  nebula(ctx, 1060, 130, 220, 'rgba(20,120,150,0.14)');
  nebula(ctx, 700, 620, 300, 'rgba(150,30,110,0.10)');

  // Twinkling stars.
  for (let i = 0; i < world.stars.length; i++) {
    const s = world.stars[i];
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.tw + s.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = C.COLORS.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function nebula(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawRings(ctx, world, time) {
  const C = NL.CONFIG;
  for (let i = 0; i < world.rings.length; i++) {
    const r = world.rings[i];
    const color = r.hue === 'A' ? C.COLORS.ringA : C.COLORS.ringB;
    const pulse = 1 + 0.05 * Math.sin(time * 3 + r.x);
    const rr = r.r * pulse;

    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(r.x, r.y, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = C.COLORS.ringCore;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(r.x, r.y, rr * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    // A spark orbiting the rim, so the ring reads as alive.
    const sa = time * 1.4 + r.y;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r.x + Math.cos(sa) * rr, r.y + Math.sin(sa) * rr, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawWisps(ctx, world, time) {
  const C = NL.CONFIG;
  for (let i = 0; i < world.wisps.length; i++) {
    const w = world.wisps[i];
    const wob = Math.sin(time * 2.2 + w.ph) * 3;
    const r = C.WISP_RADIUS + wob;

    ctx.save();
    // Purple halo first, then a near-black core: darkness you can see.
    ctx.shadowColor = C.COLORS.wispGlow;
    ctx.shadowBlur = 26;
    const g = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, r);
    g.addColorStop(0, C.COLORS.wispCore);
    g.addColorStop(0.62, '#2a0a4d');
    g.addColorStop(1, 'rgba(138,60,255,0.85)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // Two cold eyes, so the threat reads at a glance.
    ctx.fillStyle = '#d9b8ff';
    ctx.beginPath();
    ctx.arc(w.x - 8, w.y - 5, 2.6, 0, Math.PI * 2);
    ctx.arc(w.x + 8, w.y - 5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Three orbiting motes.
    ctx.fillStyle = C.COLORS.wispGlow;
    for (let k = 0; k < 3; k++) {
      const a = time * 1.8 + (k * Math.PI * 2) / 3 + w.ph;
      ctx.beginPath();
      ctx.arc(w.x + Math.cos(a) * (r + 9), w.y + Math.sin(a) * (r + 9), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawAsteroids(ctx, world) {
  const C = NL.CONFIG;
  for (let i = 0; i < world.asteroids.length; i++) {
    const a = world.asteroids[i];
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.beginPath();
    for (let k = 0; k < a.points.length; k++) {
      const p = a.points[k];
      const px = Math.cos(p.a) * a.r * p.d;
      const py = Math.sin(p.a) * a.r * p.d;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = C.COLORS.asteroidDark;
    ctx.fill();
    ctx.strokeStyle = C.COLORS.asteroid;
    ctx.lineWidth = 2;
    ctx.stroke();
    // A crater dot, so it reads as rock, not a blob.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(-a.r * 0.25, -a.r * 0.15, a.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawNova(ctx, world, time) {
  const C = NL.CONFIG;
  const n = world.nova;
  if (!n || !n.alive) return;
  // Blink while invulnerable after a hit: the player can see they are safe.
  if (world.invulnT > 0 && Math.floor(time * 10) % 2 === 0) return;

  ctx.save();
  // The comet tail: a fading ribbon through recent positions.
  const trail = world.trail;
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    const f = t.life / 0.35;
    ctx.globalAlpha = f * 0.5;
    ctx.fillStyle = i % 2 === 0 ? C.COLORS.novaTail : C.COLORS.novaMid;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 2 + f * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.translate(n.x, n.y);
  ctx.rotate(n.angle);
  const flame = n.diving ? 1.8 : 1 + 0.18 * Math.sin(time * 22);
  // Flame cone behind the head.
  ctx.shadowColor = C.COLORS.novaTail;
  ctx.shadowBlur = 24;
  const fg = ctx.createLinearGradient(-14, 0, -14 - 44 * flame, 0);
  fg.addColorStop(0, 'rgba(255,210,62,0.95)');
  fg.addColorStop(1, 'rgba(255,122,26,0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.lineTo(-14 - 44 * flame, 0);
  ctx.lineTo(-10, 7);
  ctx.closePath();
  ctx.fill();
  // The head: a bright comet core.
  const hg = ctx.createRadialGradient(0, 0, 1, 0, 0, C.NOVA_RADIUS + 4);
  hg.addColorStop(0, C.COLORS.novaCore);
  hg.addColorStop(0.55, C.COLORS.novaMid);
  hg.addColorStop(1, 'rgba(255,122,26,0.15)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(0, 0, C.NOVA_RADIUS + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // "DIVING" tag while a dive is running: the risk is visible.
  if (n.diving) {
    ctx.save();
    ctx.font = '700 15px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = C.COLORS.chain;
    ctx.shadowColor = C.COLORS.chain;
    ctx.shadowBlur = 10;
    ctx.fillText('DIVING x2', n.x, n.y - 30);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  for (let i = 0; i < world.popups.length; i++) {
    const p = world.popups[i];
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.5));
    ctx.font = '700 ' + p.size + 'px Arial, sans-serif';
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

// ---- HUD: score top-centre, lives top-left, wave top-right ------------
function padScore(n) {
  let s = String(Math.max(0, Math.floor(n)));
  while (s.length < 5) s = '0' + s;
  return s;
}

function drawHud(ctx, world) {
  const C = NL.CONFIG;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Lives: little comet heads, top-left.
  ctx.textAlign = 'left';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.dim;
  ctx.fillText('LIVES', 28, 34);
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    const x = 34 + i * 34, y = 56;
    ctx.save();
    ctx.shadowColor = C.COLORS.novaTail;
    ctx.shadowBlur = 10;
    const g = ctx.createRadialGradient(x, y, 1, x, y, 11);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, C.COLORS.novaMid);
    g.addColorStop(1, 'rgba(255,122,26,0.2)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Score, dead centre at the top.
  ctx.textAlign = 'center';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.dim;
  ctx.fillText('SCORE', C.W / 2, 30);
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.score;
  ctx.shadowColor = C.COLORS.ringA;
  ctx.shadowBlur = 14;
  ctx.fillText(padScore(world.score), C.W / 2, 72);
  ctx.shadowBlur = 0;

  // Chain, big, right under the score: the heart of the game.
  if (world.chain > 1) {
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillStyle = C.COLORS.chain;
    ctx.shadowColor = C.COLORS.chain;
    ctx.shadowBlur = 12;
    ctx.fillText('CHAIN x' + world.chain, C.W / 2, 106);
    ctx.shadowBlur = 0;
  } else {
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillStyle = C.COLORS.dim;
    ctx.fillText('CHAIN x1 — FLY THROUGH RINGS', C.W / 2, 100);
  }

  // Wave number + ring progress, top-right.
  ctx.textAlign = 'right';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.score;
  ctx.shadowColor = C.COLORS.ringB;
  ctx.shadowBlur = 10;
  ctx.fillText('WAVE ' + world.wave, C.W - 28, 46);
  ctx.shadowBlur = 0;
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.dim;
  ctx.fillText('RINGS ' + world.ringsThisWave + '/' + world.ringsTarget, C.W - 28, 72);

  // Dive readiness, bottom-left.
  ctx.textAlign = 'left';
  const ready = world.nova && world.nova.diveCooldown <= 0;
  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillStyle = ready ? C.COLORS.ok : C.COLORS.dim;
  ctx.fillText(ready ? 'DIVE READY  [SPACE / CLICK]' : 'DIVING…', 28, C.H - 24);

  // High score, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = C.COLORS.dim;
  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillText('HIGH ' + padScore(world.highScore), C.W - 28, C.H - 24);
  ctx.restore();
}

function drawDeathBanner(ctx, world) {
  const C = NL.CONFIG;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.danger;
  ctx.shadowColor = C.COLORS.danger;
  ctx.shadowBlur = 18;
  ctx.globalAlpha = Math.min(1, world.deathT * 2);
  ctx.fillText(world.deathReason + '  —  CHAIN LOST', C.W / 2, C.H / 2 - 90);
  ctx.restore();
}

function drawWaveClearBanner(ctx, world) {
  const C = NL.CONFIG;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.ok;
  ctx.shadowColor = C.COLORS.ok;
  ctx.shadowBlur = 18;
  ctx.globalAlpha = Math.min(1, world.waveClearT);
  ctx.fillText('WAVE CLEAR  +' + world.waveClearBonus, C.W / 2, C.H / 2 - 90);
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  const C = NL.CONFIG;
  ctx.save();
  ctx.fillStyle = 'rgba(3,4,12,0.55)';
  ctx.fillRect(0, 0, C.W, C.H);
  ctx.textAlign = 'center';

  const grad = ctx.createLinearGradient(0, 130, 0, 250);
  grad.addColorStop(0, C.COLORS.ringA);
  grad.addColorStop(1, C.COLORS.ringB);
  ctx.font = '900 104px Arial, sans-serif';
  ctx.fillStyle = grad;
  ctx.shadowColor = C.COLORS.ringB;
  ctx.shadowBlur = 30;
  ctx.fillText('NOVA LOOP', C.W / 2, 240);
  ctx.shadowBlur = 0;

  ctx.font = '700 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Fly through the rings. Chain them. Never touch the dark.', C.W / 2, 300);

  ctx.font = '400 19px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.dim;
  ctx.fillText('ARROWS / WASD or MOUSE to steer  ·  SPACE or CLICK to dive (rings pay double)', C.W / 2, 348);
  ctx.fillText('Graze a wisp for +25  ·  P pause  ·  R instant restart  ·  M mute', C.W / 2, 378);

  if (world.highScore > 0) {
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillStyle = C.COLORS.chain;
    ctx.fillText('HIGH SCORE  ' + padScore(world.highScore), C.W / 2, 440);
  }

  // Blinking prompt.
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = C.COLORS.ringA;
    ctx.shadowBlur = 16;
    ctx.fillText('PRESS ENTER', C.W / 2, 520);
  }
  ctx.restore();
}

function drawPaused(ctx, world) {
  const C = NL.CONFIG;
  ctx.save();
  ctx.fillStyle = 'rgba(3,4,12,0.6)';
  ctx.fillRect(0, 0, C.W, C.H);
  ctx.textAlign = 'center';
  ctx.font = '900 64px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', C.W / 2, C.H / 2 - 10);
  ctx.font = '700 22px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.dim;
  ctx.fillText('P TO RESUME  ·  R TO RESTART', C.W / 2, C.H / 2 + 40);
  ctx.restore();
}

function drawGameOver(ctx, world, time) {
  const C = NL.CONFIG;
  ctx.save();
  ctx.fillStyle = 'rgba(3,4,12,0.72)';
  ctx.fillRect(0, 0, C.W, C.H);
  ctx.textAlign = 'center';

  ctx.font = '900 84px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.danger;
  ctx.shadowColor = C.COLORS.danger;
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', C.W / 2, 210);
  ctx.shadowBlur = 0;

  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = C.COLORS.dim;
  ctx.fillText('FINAL SCORE', C.W / 2, 268);
  ctx.font = '900 72px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = C.COLORS.ringA;
  ctx.shadowBlur = 18;
  ctx.fillText(padScore(world.finalScore), C.W / 2, 348);
  ctx.shadowBlur = 0;

  ctx.font = '700 24px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('WAVE REACHED  ' + world.wave, C.W / 2, 412);
  ctx.fillText('BEST CHAIN  x' + world.bestChain, C.W / 2, 448);
  ctx.fillText('RINGS FLOWN  ' + world.ringsTotal, C.W / 2, 484);

  if (world.newHigh) {
    ctx.font = '900 24px Arial, sans-serif';
    ctx.fillStyle = C.COLORS.chain;
    ctx.fillText('★ NEW HIGH SCORE ★', C.W / 2, 528);
  }

  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.font = '900 28px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = C.COLORS.ringA;
    ctx.shadowBlur = 14;
    ctx.fillText('PRESS R TO FLY AGAIN', C.W / 2, 590);
  }
  ctx.restore();
}
