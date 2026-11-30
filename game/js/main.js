// main.js — Emberfall Duel: the game itself. A fixed-step loop drives two fighters
// through title, round intros, the fight, knockouts and the match end; render.js
// draws it all, combat.js settles the hits, audio.js makes the noise.

import { Fighter, FIGHTER_DEFS, ARENA } from './fighters.js';
import { Particles, resolveAttack, separateBodies } from './combat.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';
import { applyShot } from './shots.js';
import {
  drawStage, drawFighter, drawHUD, drawBanner, drawTitle, TITLE_BUTTONS,
  W, H, GROUND,
} from './render.js';

const STEP = 1 / 60;
const ROUND_TIME = 60;
const ROUNDS_TO_WIN = 2;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.p1 = new Fighter(FIGHTER_DEFS.ash, 0);
    this.p2 = new Fighter(FIGHTER_DEFS.gale, 1);
    this.p1.displayHealth = 100;
    this.p2.displayHealth = 100;
    this.particles = new Particles();
    this.sfx = new Sfx();
    this.input = new Input(canvas);
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.banner = null;
    this.phaseTime = 0;
    this.time = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.cpuP2 = false;
    this.soundOn = true;
    this.frozen = false;
    this.acc = 0;
    this.last = performance.now();
    this.ai = { next: 0, hold: null, blockUntil: 0 };

    this.input.onKey = (code) => this.onKey(code);
    this.attachButtons();
    const params = new URLSearchParams(location.search);
    const shot = params.get('shot');
    if (shot) {
      applyShot(this, shot);
    } else {
      this.toTitle();
    }
    // Paint one frame synchronously: a screenshot taken the moment the page
    // loads must already show the game, not an empty canvas waiting on rAF.
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  attachButtons() {
    // The canvas is the whole game: clicks land on the title buttons, and the
    // first click anywhere also wakes the audio context for later sounds.
    this.canvas.addEventListener('mousedown', () => this.sfx.ensure());
  }

  toTitle() {
    this.phase = 'title';
    this.phaseTime = 0;
    this.p1.reset(300, 1);
    this.p2.reset(980, -1);
    this.p1.displayHealth = 100;
    this.p2.displayHealth = 100;
    this.banner = null;
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(380, 1);
    this.p2.reset(900, -1);
    this.p1.displayHealth = 100;
    this.p2.displayHealth = 100;
    this.timeLeft = ROUND_TIME;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.banner = { text: `ROUND ${this.round}`, sub: '', t: 0 };
    this.sfx.round();
  }

  onKey(code) {
    if (code === 'KeyM') {
      this.soundOn = !this.soundOn;
      this.sfx.setEnabled(this.soundOn);
      return;
    }
    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.sfx.ensure();
      this.sfx.click();
      this.startMatch();
      return;
    }
    if (this.phase === 'matchEnd' && (code === 'KeyR' || code === 'Enter')) {
      this.toTitle();
    }
  }

  // The CPU that plays player two: it walks in, swings when close, guards when
  // the other fighter winds up, and sometimes jumps the gap. Deliberately
  // beatable: it decides only a few times a second and telegraphs its blocks.
  cpuInput(me, foe, dt) {
    const ai = this.ai;
    ai.next -= dt;
    const now = this.time;
    if (ai.next <= 0) {
      ai.next = 0.28 + Math.random() * 0.25;
      const dist = Math.abs(me.x - foe.x);
      const intent = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
      const toward = foe.x > me.x ? 'right' : 'left';
      if (foe.state === 'attack' && dist < 190 && Math.random() < 0.55) {
        intent.block = true;
        ai.blockUntil = now + 0.35;
      } else if (now < ai.blockUntil) {
        intent.block = true;
      } else if (dist > 150) {
        intent[toward] = true;
        if (Math.random() < 0.12) intent.jump = true;
      } else {
        const r = Math.random();
        if (me.meter >= 100 && r < 0.4) intent.special = true;
        else if (r < 0.55) intent.light = true;
        else if (r < 0.8) intent.heavy = true;
        else intent[toward] = true;
      }
      ai.hold = intent;
    }
    const held = { ...ai.hold };
    // Attacks are single-frame edges: fire them once, then clear.
    if (ai.next > 0.24) {
      ai.hold.light = false;
      ai.hold.heavy = false;
      ai.hold.special = false;
      ai.hold.jump = false;
    }
    return held;
  }

  step(dt) {
    this.time += dt;
    this.phaseTime += dt;
    if (this.banner) this.banner.t += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

    // The white ghost on each health bar chases the real health.
    for (const f of [this.p1, this.p2]) {
      if (f.displayHealth > f.health) {
        f.displayHealth = Math.max(f.health, f.displayHealth - dt * 45);
      } else {
        f.displayHealth = f.health;
      }
    }

    if (this.phase === 'intro') {
      if (this.phaseTime >= 1.0 && this.banner.text !== 'FIGHT!') {
        this.banner = { text: 'FIGHT!', sub: '', t: 0 };
      }
      if (this.phaseTime >= 1.5) {
        this.phase = 'fight';
        this.phaseTime = 0;
        this.banner = null;
      }
      return;
    }

    if (this.phase === 'roundEnd' || this.phase === 'matchEnd') {
      this.particles.update(dt);
      if (this.phase === 'roundEnd' && this.phaseTime >= 2.2) {
        const winner = this.p1.roundsWon >= ROUNDS_TO_WIN ? this.p1 : this.p2.roundsWon >= ROUNDS_TO_WIN ? this.p2 : null;
        if (winner) {
          this.phase = 'matchEnd';
          this.phaseTime = 0;
          this.banner = { text: `${winner.def.name} WINS`, sub: `THE MATCH · ${this.p1.roundsWon} — ${this.p2.roundsWon}`, t: 0 };
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase !== 'fight') return;

    // Hitstop: the whole fight holds its breath for a few frames after a blow.
    if (this.hitstop > 0) {
      this.hitstop -= dt * 60;
      this.particles.update(dt);
      return;
    }

    this.timeLeft = Math.max(0, this.timeLeft - dt);
    const in1 = this.input.p1();
    const in2 = this.cpuP2 ? this.cpuInput(this.p2, this.p1, dt) : this.input.p2();

    const before1 = this.p1.state;
    const before2 = this.p2.state;
    this.p1.update(in1, dt, this.p2);
    this.p2.update(in2, dt, this.p1);
    separateBodies(this.p1, this.p2);
    if (this.p1.state === 'attack' && before1 !== 'attack') {
      if (this.p1.attack.key === 'special') this.sfx.special();
      else this.sfx.swing();
    }
    if (this.p2.state === 'attack' && before2 !== 'attack') {
      if (this.p2.attack.key === 'special') this.sfx.special();
      else this.sfx.swing();
    }
    if (this.p1.state === 'jump' && before1 !== 'jump') this.sfx.jump();
    if (this.p2.state === 'jump' && before2 !== 'jump') this.sfx.jump();

    for (const [atk, def] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const ev = resolveAttack(atk, def, this.particles);
      if (!ev) continue;
      if (ev.type === 'block') {
        this.sfx.block();
        this.hitstop = 3;
      } else {
        if (ev.move === ev.attacker.def.moves.heavy || ev.attacker.attack.key === 'special') {
          this.sfx.heavyHit();
          this.hitstop = ev.attacker.attack.key === 'special' ? 11 : 7;
          this.shake = ev.attacker.attack.key === 'special' ? 13 : 7;
        } else {
          this.sfx.hit();
          this.hitstop = 4;
          this.shake = 3;
        }
      }
    }

    this.particles.update(dt);

    // Round over: knockout or the clock.
    if (this.p1.health <= 0 || this.p2.health <= 0 || this.timeLeft <= 0) {
      this.endRound();
    }
  }

  endRound() {
    let winner = null;
    let text = 'K.O.!';
    if (this.timeLeft <= 0 && this.p1.health > 0 && this.p2.health > 0) {
      text = 'TIME UP';
      winner = this.p1.health === this.p2.health ? null : this.p1.health > this.p2.health ? this.p1 : this.p2;
    } else {
      winner = this.p1.health <= 0 ? this.p2 : this.p1;
      this.sfx.ko();
      this.shake = 14;
      this.hitstop = 26;
    }
    if (winner) winner.roundsWon += 1;
    if (winner) {
      winner.state = 'win';
      winner.stateTime = 0;
    }
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.banner = {
      text,
      sub: winner ? `${winner.def.name} TAKES ROUND ${this.round}` : `ROUND ${this.round} IS A DRAW`,
      t: 0,
    };
  }

  handleClicks() {
    for (const c of this.input.takeClicks()) {
      if (this.phase === 'title') {
        const b = TITLE_BUTTONS;
        if (c.x >= b.start.x && c.x <= b.start.x + b.start.w && c.y >= b.start.y && c.y <= b.start.y + b.start.h) {
          this.sfx.ensure();
          this.sfx.click();
          this.startMatch();
        } else if (c.x >= b.cpu.x && c.x <= b.cpu.x + b.cpu.w && c.y >= b.cpu.y && c.y <= b.cpu.y + b.cpu.h) {
          this.cpuP2 = !this.cpuP2;
          this.sfx.click();
        } else if (c.x >= b.sound.x && c.x <= b.sound.x + b.sound.w && c.y >= b.sound.y && c.y <= b.sound.y + b.sound.h) {
          this.soundOn = !this.soundOn;
          this.sfx.setEnabled(this.soundOn);
          this.sfx.click();
        }
      } else if (this.phase === 'matchEnd') {
        this.toTitle();
      }
    }
  }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.handleClicks();
    if (!this.frozen) {
      this.acc += dt;
      let n = 0;
      while (this.acc >= STEP && n < 5) {
        this.step(STEP);
        this.acc -= STEP;
        n++;
      }
      if (n === 5) this.acc = 0;
      this.input.endStep();
    }
    this.render();
  }

  render() {
    // Render.
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    drawStage(ctx, this.time);
    // The loser is drawn first so the winner stands over them at the end.
    const order = this.p2.state === 'ko' ? [this.p2, this.p1] : [this.p1, this.p2];
    for (const f of order) drawFighter(ctx, f, this.time);
    this.particles.draw(ctx);
    ctx.restore();
    drawHUD(ctx, this);
    if (this.phase === 'title') drawTitle(ctx, this, this.time);
    if (this.banner && this.phase !== 'title') {
      drawBanner(ctx, this.banner.text, this.banner.sub, this.banner.t);
    }
  }
}

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
new Game(canvas);
