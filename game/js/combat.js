// combat.js — what happens when fists meet: hitboxes, damage, hitstop, screen shake,
// sparks and floating numbers. Fighters never touch each other here; this module reads
// their boxes and tells the game what landed.

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// One burst of sparks, embers or petals. Particles are pure decoration: they never
// decide a hit, so freezing them for a screenshot changes nothing about the fight.
export class Particles {
  constructor() {
    this.list = [];
  }

  spawnSpark(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({
        kind: 'spark', x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.35 + Math.random() * 0.25, age: 0,
        size: 2 + Math.random() * 3.5, color,
      });
    }
  }

  spawnEmbers(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        kind: 'ember', x: x + (Math.random() - 0.5) * 90, y: y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 70,
        life: 0.7 + Math.random() * 0.6, age: 0,
        size: 2.5 + Math.random() * 3, color: Math.random() < 0.5 ? '#ff7a1a' : '#ffc23d',
      });
    }
  }

  spawnRing(x, y, color) {
    this.list.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 0.4, age: 0, size: 8, color });
  }

  spawnText(x, y, text, color) {
    this.list.push({ kind: 'text', x, y, vx: 0, vy: -70, life: 0.8, age: 0, size: 26, color, text });
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 500 * dt;
      if (p.kind === 'ring') p.size += 620 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const k = 1 - p.age / p.life;
      if (p.kind === 'spark' || p.kind === 'ember') {
        ctx.globalAlpha = Math.max(0, k);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.size * k), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = Math.max(0, k * 0.9);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * k + 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.6));
        ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(20,8,4,0.85)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }
}

// Resolve one step of contact between attacker and defender. Returns an event the
// game turns into sound, hitstop and shake, or null when nothing connected.
export function resolveAttack(attacker, defender, particles) {
  const box = attacker.attackBox();
  if (!box || !attacker.attack || attacker.attack.hasHit) return null;
  if (!boxesOverlap(box, defender.bodyBox())) return null;
  attacker.attack.hasHit = true;

  const move = attacker.attack.move;
  const facingAttacker = defender.facing === -attacker.facing;
  const blocked = defender.blocking && facingAttacker;
  const dealt = defender.takeHit(move, attacker.x, blocked);
  attacker.meter = Math.min(100, attacker.meter + (blocked ? 3 : move.meter));

  // Where the blow landed: the front edge of the defender, chest height.
  const hx = defender.x - defender.facing * (defender.width / 2);
  const hy = defender.y - defender.height * 0.55;
  if (blocked) {
    particles.spawnSpark(hx, hy, '#7fd4ff', 10, 260);
    particles.spawnRing(hx, hy, '#9fdcff');
    return { type: 'block', attacker, defender, move, x: hx, y: hy };
  }
  const color = attacker.def.accent;
  particles.spawnSpark(hx, hy, '#ffd23d', 16, 380);
  particles.spawnSpark(hx, hy, color, 10, 300);
  particles.spawnRing(hx, hy, color);
  particles.spawnText(defender.x, defender.y - defender.height - 14, String(dealt), '#ffe9a8');
  if (attacker.attack.key === 'special') {
    particles.spawnEmbers(hx, hy, 22);
  }
  return { type: 'hit', attacker, defender, move, x: hx, y: hy, damage: dealt };
}

// Keep two fighters from walking through each other: push the second one out so
// their bodies just touch, and stop the one shoving into the other.
export function separateBodies(a, b) {
  const overlap = (a.width / 2 + b.width / 2) - Math.abs(a.x - b.x);
  if (overlap <= 0) return;
  // Bodies overlap only near the ground; a jumping fighter may cross over.
  if (Math.abs(a.y - b.y) > 70) return;
  const push = overlap + 1;
  const dir = a.x < b.x ? 1 : -1; // the way b must move to get away from a
  b.x += dir * push;
  if (dir > 0 && b.vx < 0) b.vx = 0;
  if (dir < 0 && b.vx > 0) b.vx = 0;
  if (dir > 0 && a.vx > 0) a.vx = 0;
  if (dir < 0 && a.vx < 0) a.vx = 0;
}
