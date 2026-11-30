// fighters.js — the two fighters of Emberfall Duel: their looks, stats and moves,
// and the Fighter class that runs one fighter's body: walking, jumping, blocking,
// attacking, taking hits and falling. No drawing here; render.js draws a Fighter.

export const ARENA = { left: 70, right: 1210, ground: 620, width: 1280, height: 720 };

// One move: how far it reaches, how hard it hits, and its timing in 60 fps frames.
export const MOVES = {
  jab:     { name: 'Jab',      damage: 6,  range: 92,  height: 96, startup: 5,  active: 4, recovery: 9,  stun: 11, blockstun: 6,  push: 60,  meter: 8,  lift: 0 },
  heavy:   { name: 'Heavy',    damage: 13, range: 128, height: 110, startup: 12, active: 5, recovery: 18, stun: 19, blockstun: 11, push: 150, meter: 12, lift: 0 },
  special: { name: 'Special',  damage: 22, range: 250, height: 130, startup: 16, active: 6, recovery: 26, stun: 28, blockstun: 16, push: 260, meter: 0,  lift: 0 },
};

export const FIGHTER_DEFS = {
  ash: {
    id: 'ash',
    name: 'ASH',
    title: 'the Ember Knight',
    // Look
    armor: '#c9331a', armorDark: '#7e1d0e', cloth: '#3a1f16', skin: '#e8b98d',
    trim: '#ffb347', blade: '#d7dee6', bladeEdge: '#ffffff', accent: '#ff6a1a',
    // Body
    height: 158, width: 58, walkSpeed: 250, jumpSpeed: 780, weight: 1.0,
    // Moves: Ash hits harder and reaches further, but recovers slower.
    moves: {
      jab:     { ...MOVES.jab,     damage: 7,  range: 96 },
      heavy:   { ...MOVES.heavy,   damage: 15, range: 138, startup: 13, recovery: 20 },
      special: { ...MOVES.special, damage: 24, range: 265, name: 'Ember Burst' },
    },
    specialKind: 'flame',
    blurb: 'A slow ember that burns through guards.',
  },
  gale: {
    id: 'gale',
    name: 'GALE',
    title: 'the Wind Duelist',
    // Look
    armor: '#159a8c', armorDark: '#0b4f47', cloth: '#123c38', skin: '#f0c9a0',
    trim: '#bff5ec', blade: '#dfe9ee', bladeEdge: '#ffffff', accent: '#37e0c8',
    // Body
    height: 150, width: 52, walkSpeed: 305, jumpSpeed: 830, weight: 0.9,
    // Moves: Gale is quicker and jumps higher, but each hit lands lighter.
    moves: {
      jab:     { ...MOVES.jab,     damage: 5, range: 88, startup: 4, recovery: 7 },
      heavy:   { ...MOVES.heavy,   damage: 11, range: 118, startup: 10, recovery: 15 },
      special: { ...MOVES.special, damage: 19, range: 240, name: 'Gale Rush', dash: 300 },
    },
    specialKind: 'dash',
    blurb: 'A gust that crosses the arena in a blink.',
  },
};

const GRAVITY = 2300;

// An input frame for one fighter: what its player (or the CPU) wants this step.
export function emptyInput() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
}

export class Fighter {
  constructor(def, side) {
    this.def = def;
    this.side = side; // 0 = left player, 1 = right player
    this.roundsWon = 0; // match-level: reset() must not touch it, a round ends, not the match
    this.reset(side === 0 ? 380 : 900, side === 0 ? 1 : -1);
  }

  reset(x, facing) {
    const d = this.def;
    this.x = x;
    this.y = ARENA.ground; // feet on the ground
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = 100;
    this.meter = 0;
    this.state = 'idle'; // idle | walk | jump | attack | block | hit | ko | win
    this.stateTime = 0;
    this.attack = null; // { move, key, t, hasHit }
    this.stun = 0; // frames of hit/block stun left
    this.walkPhase = 0;
    this.hitFlash = 0;
    this.airborne = false;
    this.dashTime = 0;
    this.dashDir = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  // The body box an attack must overlap to land, in canvas coordinates.
  bodyBox() {
    const crouch = this.state === 'block' ? 0.82 : 1;
    const h = this.def.height * crouch;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  get grounded() { return this.y >= ARENA.ground - 0.5; }

  get blocking() {
    return this.state === 'block' && this.grounded;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko' || this.state === 'win';
  }

  // The attack box while a move is in its active frames, or null.
  attackBox() {
    if (this.state !== 'attack' || !this.attack) return null;
    const a = this.attack;
    const m = a.move;
    if (a.t < m.startup || a.t >= m.startup + m.active) return null;
    const reach = this.facing * (this.width / 2 + m.range / 2);
    return {
      x: this.x + reach - m.range / 2,
      y: this.y - m.height - 8,
      w: m.range,
      h: m.height,
    };
  }

  startAttack(key) {
    const move = this.def.moves[key];
    if (!move) return false;
    if (key === 'special' && this.meter < 100) return false;
    if (key === 'special') this.meter = 0;
    this.state = 'attack';
    this.stateTime = 0;
    this.attack = { move, key, t: 0, hasHit: false };
    // Gale's special carries her across the arena.
    if (move.dash) {
      this.dashTime = 12;
      this.dashDir = this.facing;
      this.vx = this.facing * (move.dash / 0.2);
    }
    return true;
  }

  takeHit(move, fromX, blocked) {
    if (this.state === 'ko') return 0;
    const dir = this.x < fromX ? -1 : 1;
    if (blocked) {
      this.health = Math.max(0, this.health - 1); // chip damage
      this.state = 'hit';
      this.stateTime = 0;
      this.stun = move.blockstun;
      this.vx = dir * move.push * 0.35;
      this.meter = Math.min(100, this.meter + 4);
      return 1;
    }
    this.health = Math.max(0, this.health - move.damage);
    this.state = 'hit';
    this.stateTime = 0;
    this.stun = move.stun;
    this.vx = dir * move.push;
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateTime = 0;
      this.vx = dir * 320;
      this.vy = -260;
    }
    this.meter = Math.min(100, this.meter + 5);
    this.hitFlash = 6;
    return move.damage;
  }

  update(input, dt, other) {
    const step = dt * 60; // work in 60 fps frames
    this.stateTime += step;
    if (this.hitFlash > 0) this.hitFlash -= step;

    // Always face the opponent while standing on the ground and free to act.
    if (this.grounded && !this.busy) {
      this.facing = other.x >= this.x ? 1 : -1;
    }

    if (this.state === 'ko') {
      this.applyPhysics(dt);
      return;
    }
    if (this.state === 'win') {
      this.applyPhysics(dt);
      return;
    }

    if (this.state === 'hit') {
      this.stun -= step;
      if (this.stun <= 0 && this.health > 0) {
        this.state = 'idle';
        this.stateTime = 0;
      }
      this.applyPhysics(dt);
      return;
    }

    if (this.state === 'attack') {
      const a = this.attack;
      a.t += step;
      const total = a.move.startup + a.move.active + a.move.recovery;
      if (this.dashTime > 0) {
        this.dashTime -= step;
        if (this.dashTime <= 0) this.vx = 0;
      }
      if (a.t >= total) {
        this.attack = null;
        this.state = this.grounded ? 'idle' : 'jump';
        this.stateTime = 0;
      }
      this.applyPhysics(dt);
      return;
    }

    // Free to act.
    if (!this.grounded) {
      this.state = 'jump';
      // Air attacks are allowed: the same moves, swung in the air.
      if (input.light) this.startAttack('jab');
      else if (input.heavy) this.startAttack('heavy');
      this.applyPhysics(dt);
      return;
    }

    if (input.block) {
      this.state = 'block';
      this.vx = 0;
    } else if (input.light) {
      this.startAttack('jab');
    } else if (input.heavy) {
      this.startAttack('heavy');
    } else if (input.special) {
      this.startAttack('special');
    } else if (input.jump) {
      this.vy = -this.def.jumpSpeed;
      this.state = 'jump';
      this.stateTime = 0;
    } else if (input.left || input.right) {
      this.state = 'walk';
      const dir = input.left ? -1 : 1;
      // A fighter never walks through the one it faces: combat.js pushes them apart.
      this.vx = dir * this.def.walkSpeed;
      this.walkPhase += step * 0.16;
    } else {
      this.state = 'idle';
      this.vx = 0;
    }
    this.applyPhysics(dt);
  }

  applyPhysics(dt) {
    // Gravity and the ground.
    if (!this.grounded || this.vy < 0) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= ARENA.ground) {
        this.y = ARENA.ground;
        this.vy = 0;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateTime = 0;
        }
      }
    }
    this.x += this.vx * dt;
    // Friction on the ground, and the arena walls.
    if (this.grounded && this.state !== 'walk' && this.state !== 'attack') {
      this.vx *= Math.pow(0.0001, dt); // strong decay
      if (Math.abs(this.vx) < 5) this.vx = 0;
    }
    const half = this.width / 2;
    if (this.x < ARENA.left + half) this.x = ARENA.left + half;
    if (this.x > ARENA.right - half) this.x = ARENA.right - half;
  }
}
