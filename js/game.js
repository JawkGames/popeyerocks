import { C, rocks, foes, powers, stock, skins } from './config.js';
import { read, save } from './save.js';
import { audio } from './audio.js';
const tau = Math.PI * 2,
  rand = (n) => Math.random() * n,
  pick = (a) => a[Math.floor(rand(a.length))];
const materials = Object.keys(rocks),
  boosts = Object.keys(powers);
const delta = (v, size) => v - size * Math.round(v / size);
const dx = (a, b) => delta(b.x - a.x, 1280),
  dy = (a, b) => delta(b.y - a.y, 720);
const distance = (a, b) => Math.hypot(dx(a, b), dy(a, b));
const angle = (a, b) => Math.atan2(dy(a, b), dx(a, b));
const hit = (a, b) => distance(a, b) < a.r + b.r;
function velocity(o, a, s) {
  o.vx = Math.cos(a) * s;
  o.vy = Math.sin(a) * s;
}
function move(o, dt) {
  o.x = (o.x + 1280 + o.vx * dt) % 1280;
  o.y = (o.y + 720 + o.vy * dt) % 720;
}
class Pool {
  constructor(size) {
    this.items = Array.from({ length: size }, () => ({ live: false }));
    this.index = 0;
  }
  spawn(type, source, a, s, r, ttl = Infinity) {
    const o = this.items[this.index++ % this.items.length];
    Object.assign(o, { type, x: source.x, y: source.y, a, r, ttl, live: true });
    velocity(o, a, s);
    return o;
  }
  reset() {
    for (const o of this.items) o.live = false;
  }
}
export class World {
  constructor() {
    this.mode = 'menu';
    this.best = +read('best', 0);
    this.profile = JSON.parse(read('pilot', '{"gold":0,"skin":"green"}'));
    this.shots = new Pool(144);
    this.fx = new Pool(120);
    this.loot = new Pool(96);
    this.time = 0;
    this.low = false;
  }
  persist() {
    save('pilot', JSON.stringify(this.profile));
  }
  buy(k) {
    const p = this.profile,
      level = p[k] || 0,
      cost = stock[k]?.[level];
    if (skins.includes(k) && (level || k === 'green')) p.skin = k;
    else if (cost <= p.gold) {
      p.gold -= cost;
      p[k] = level + 1;
      if (skins.includes(k)) p.skin = k;
    }
    this.persist();
  }
  start() {
    this.score = 0;
    this.lives = C.lives + (this.profile.life || 0);
    this.used = false;
    this.stage(1);
  }
  stage(n) {
    this.mode = 'play';
    this.n = n;
    this.earned = 0;
    this.time = 0;
    this.shake = 0;
    this.p = { x: 640, y: 360, vx: 0, vy: 0, r: 26, a: 0 };
    this.immune = C.immune;
    this.cool = 0;
    this.dash = 0;
    this.reload = 0;
    this.flash = 0;
    this.power = { spinach: 0, shield: 0, triple: 0, magnet: 0 };
    this.targets = [];
    this.shots.reset();
    this.fx.reset();
    this.loot.reset();
    this.boss = null;
    for (let i = 0; i < Math.min(2 + n, 14); i++) {
      const a = ((i + rand(0.6)) * tau) / Math.min(2 + n, 14);
      this.rock(
        { x: 640 + 510 * Math.cos(a), y: 360 + 290 * Math.sin(a) },
        pick(materials),
        0,
        a + Math.PI + rand(1.6) - 0.8,
      );
    }
    if (n % 5 === 0) this.boss = this.enemy(n % 10 ? 'golem' : 'carrier');
    else if (n % 2 === 0 || n >= 6)
      this.enemy(n % 3 === 0 ? 'hunter' : 'pirate');
  }
  rock(o, kind, size, a) {
    const b = {
      x: o.x,
      y: o.y,
      kind,
      type: kind + size,
      size,
      r: [54, 34, 19][size],
      hp: 1,
      a: rand(tau),
      spin: rand(2) - 1,
    };
    velocity(
      b,
      a,
      (50 + (180 * this.n) / (this.n + 28) + size * 38 + rand(25)) *
        rocks[kind].speed,
    );
    this.targets.push(b);
  }
  enemy(type) {
    const def = foes[type],
      hp = def.hp + (def.boss ? this.n : 0);
    const b = {
      ...def,
      type,
      x: 150,
      y: 150,
      a: 0,
      hp,
      max: hp,
      wait: def.period,
      round: 0,
    };
    velocity(b, 0, def.speed);
    this.targets.push(b);
    return b;
  }
  attack(b, dt) {
    const p = this.p,
      aim = angle(b, p);
    b.wait -= dt;
    if (b.type === 'hunter') {
      let nearest = null,
        d = 320;
      for (const r of this.targets)
        if (r.kind && r.hp && !(r.launched > this.time) && distance(b, r) < d) {
          nearest = r;
          d = distance(b, r);
        }
      if (nearest) {
        if (d < 70) {
          velocity(nearest, angle(nearest, p), 275);
          nearest.launched = this.time + 1.4;
        } else velocity(nearest, angle(nearest, b), 180);
      }
    }
    if (b.type !== 'golem' || b.wait < b.period - 0.58)
      velocity(b, aim + (b.boss ? 0.98 : 0.62), b.speed);
    if (b.wait > 0) return;
    b.wait = b.period;
    b.round++;
    const fire = (a) => this.shots.spawn('enemy', b, a, 225, 7, 4.4);
    switch (b.type) {
      case 'pirate':
        fire(aim);
        break;
      case 'golem':
        velocity(b, aim, 460);
        for (let j = 0; j < 10; j++) fire((j * tau) / 10 + b.round * 0.22);
        break;
      case 'carrier':
        if (
          b.round % 4 === 0 &&
          this.targets.filter((o) => o.type === 'pirate').length < 3
        ) {
          const e = this.enemy('pirate');
          e.x = b.x;
          e.y = b.y;
        } else for (let j = -2; j <= 2; j++) fire(aim + j * 0.17);
        break;
    }
  }
  burst(b, big = false) {
    this.shake = big ? 0.32 : 0.09;
    this.fx.spawn('blast', b, rand(tau), 0, b.r * 1.5, 0.24);
    for (let i = 0; i < (this.low ? 4 : 13); i++)
      this.fx.spawn(
        'spark',
        b,
        rand(tau),
        70 + rand(220),
        4 + rand(10),
        0.2 + rand(0.38),
      );
  }
  points(n) {
    const old = this.score;
    this.score += n;
    if (Math.floor(old / C.extra) < Math.floor(this.score / C.extra)) {
      this.lives++;
      audio.play('clear');
    }
    if (this.score > this.best) {
      this.best = this.score;
      save('best', this.best);
    }
  }
  damage(b) {
    b.hurt = 0.09;
    if (--b.hp > 0) return;
    this.burst(b, b.boss);
    audio.play('squash');
    this.points(
      b.kind ? rocks[b.kind].points * (b.size + 1) : b.boss ? 3000 : 650,
    );
    if (b.size < 2)
      for (const sign of [-1, 1])
        this.rock(
          b,
          b.kind,
          b.size + 1,
          Math.atan2(b.vy, b.vx) + sign * (0.6 + rand(0.5)),
        );
    this.loot.spawn('coin', b, rand(tau), 30, 15, 12);
    if (Math.random() < 0.16 || (!b.kind && !b.boss))
      this.loot.spawn(pick(boosts), b, rand(tau), 64, 22, 12);
  }
  credit(n) {
    this.earned += n;
    this.profile.gold += n;
    this.persist();
  }
  hurt() {
    if (this.immune || this.power.shield || this.dash) return;
    this.burst(this.p, true);
    this.immune = C.immune;
    this.flash = 0.22;
    audio.play('die');
    navigator.vibrate?.(45);
    if (--this.lives <= 0) this.mode = 'over';
  }
  pilot(input, dt) {
    const p = this.p;
    if (input.stick) p.a = input.stick.a;
    else p.a += input.turn * dt * 4.2;
    this.thrust = input.stick ? input.stick.force : input.thrust;
    if (input.dash && !this.cool) {
      this.cool = C.dash;
      this.dash = 0.16;
      audio.play('shield');
    }
    if (this.dash) velocity(p, p.a, 950);
    else {
      const drag = Math.exp(-1.65 * dt);
      p.vx = p.vx * drag + Math.cos(p.a) * this.thrust * 610 * dt;
      p.vy = p.vy * drag + Math.sin(p.a) * this.thrust * 610 * dt;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 350) velocity(p, Math.atan2(p.vy, p.vx), 350);
    }
    move(p, dt);
    if (input.fire && !this.reload) {
      this.reload =
        (this.power.spinach ? 0.085 : 0.23) /
        (1 + 0.18 * (this.profile.rate || 0));
      const m = this.power.triple ? 1 : 0;
      for (let i = -m; i <= m; i++) {
        const s = this.shots.spawn('shot', p, p.a + i * 0.2, 790, 6, 1.35);
        move(s, 0.05);
      }
      audio.play('pop');
    }
  }
  step(input, dt = 1 / C.fps) {
    if (this.mode !== 'play') return;
    this.time += dt;
    for (const k of ['immune', 'dash', 'cool', 'reload', 'shake', 'flash'])
      this[k] = Math.max(0, this[k] - dt);
    for (const k of boosts) this.power[k] = Math.max(0, this.power[k] - dt);
    this.pilot(input, dt);
    for (const pool of [this.fx, this.loot, this.shots])
      for (const o of pool.items)
        if (o.live) {
          o.ttl -= dt;
          if (o.ttl <= 0) {
            o.live = false;
            continue;
          }
          if (o.type === 'coin' && this.power.magnet)
            velocity(o, angle(o, this.p), 510);
          move(o, dt);
          if (pool === this.loot && hit(o, this.p)) {
            o.live = false;
            if (o.type === 'coin') this.credit(1);
            else
              this.power[o.type] =
                powers[o.type] +
                (o.type === 'shield' ? (this.profile.shield || 0) * 2 : 0);
            audio.play(o.type === 'shield' ? 'shield' : 'pickup');
          }
          if (o.type === 'enemy' && hit(o, this.p)) {
            o.live = false;
            this.hurt();
            if (this.mode === 'over') return;
          }
        }
    const count = this.targets.length;
    for (let i = 0; i < count; i++) {
      const b = this.targets[i];
      if (!b.hp) continue;
      if (b.kind) b.a += b.spin * dt;
      else this.attack(b, dt);
      b.hurt = Math.max(0, (b.hurt || 0) - dt);
      move(b, dt);
      for (const s of this.shots.items)
        if (s.live && s.type === 'shot' && hit(b, s)) {
          s.live = false;
          this.damage(b);
          if (!b.hp) break;
        }
      if (!b.hp) continue;
      if (this.power.spinach && b.kind && distance(this.p, b) < b.r + 43)
        this.damage(b);
      else if (hit(b, this.p)) {
        this.hurt();
        if (this.mode === 'over') return;
      }
    }
    for (let i = count - 1; i >= 0; i--)
      if (!this.targets[i].hp) this.targets.splice(i, 1);
    if (!this.targets.length) {
      this.credit(
        this.loot.items.filter((o) => o.live && o.type === 'coin').length,
      );
      this.mode = 'clear';
      audio.play('clear');
    }
  }
}
