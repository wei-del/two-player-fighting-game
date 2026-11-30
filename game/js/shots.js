// shots.js — the ?shot= presets that freeze the game into a readable scene for a
// screenshot: the title screen, a mid-fight exchange, a special move, and the end
// of a match. The game keeps rendering the frozen frame, so a screenshot always
// catches exactly this moment. Usage: index.html?shot=start|play|super|end

export const SHOT_NAMES = ['start', 'play', 'super', 'end'];

export function applyShot(game, name) {
  const { p1, p2, particles } = game;
  game.frozen = true;
  game.time = 3.2; // a fixed clock: lanterns sway, embers hang, nothing moves on
  game.shake = 0;
  game.hitstop = 0;

  if (name === 'start') {
    game.phase = 'title';
    p1.reset(300, 1);
    p2.reset(980, -1);
    p1.displayHealth = 100;
    p2.displayHealth = 100;
    return;
  }

  if (name === 'play') {
    game.phase = 'fight';
    game.round = 1;
    game.timeLeft = 47;
    game.banner = null;
    p1.reset(560, 1);
    p2.reset(712, -1);
    p1.health = 62; p1.displayHealth = 62; p1.meter = 70;
    p2.health = 45; p2.displayHealth = 45; p2.meter = 40;
    // Ash is mid heavy slash; Gale is reeling from it, sparks still in the air.
    p1.state = 'attack';
    p1.stateTime = 0;
    p1.attack = { move: p1.def.moves.heavy, key: 'heavy', t: p1.def.moves.heavy.startup + 1, hasHit: true };
    p2.state = 'hit';
    p2.stateTime = 0;
    p2.stun = 10;
    p2.hitFlash = 4;
    p2.vx = 0;
    particles.spawnSpark(672, 480, '#ffd23d', 14, 320);
    particles.spawnSpark(672, 480, '#ff6a1a', 8, 260);
    particles.spawnRing(672, 480, '#ff6a1a');
    particles.spawnText(712, 420, '15', '#ffe9a8');
    return;
  }

  if (name === 'super') {
    game.phase = 'fight';
    game.round = 2;
    game.timeLeft = 33;
    game.banner = null;
    p1.reset(520, 1);
    p2.reset(760, -1);
    p1.health = 78; p1.displayHealth = 78; p1.meter = 0;
    p2.health = 58; p2.displayHealth = 58; p2.meter = 90;
    // Ash unleashes Ember Burst; Gale holds her guard against the flame.
    p1.state = 'attack';
    p1.stateTime = 0;
    p1.attack = { move: p1.def.moves.special, key: 'special', t: p1.def.moves.special.startup + 2, hasHit: true };
    p2.state = 'block';
    p2.stateTime = 0;
    particles.spawnEmbers(700, 500, 20);
    particles.spawnSpark(700, 500, '#ff7a1a', 12, 300);
    particles.spawnRing(700, 500, '#ff7a1a');
    return;
  }

  if (name === 'end') {
    game.phase = 'matchEnd';
    game.round = 2;
    game.timeLeft = 12;
    p1.reset(560, 1);
    p2.reset(760, -1);
    p1.health = 41; p1.displayHealth = 41; p1.meter = 30;
    p2.health = 0; p2.displayHealth = 0; p2.meter = 55;
    p1.roundsWon = 2;
    p2.roundsWon = 0;
    p1.state = 'win';
    p1.stateTime = 0;
    p2.state = 'ko';
    p2.stateTime = 0;
    p2.y = 620;
    game.banner = { text: 'ASH WINS', sub: 'THE MATCH · 2 — 0', t: 0.6 };
    particles.spawnEmbers(760, 560, 12);
    return;
  }

  // Unknown shot name: fall back to the title screen.
  game.frozen = false;
  game.phase = 'title';
}
