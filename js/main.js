import { C, skins, stock } from './config.js';
import { World } from './game.js';
import { audio } from './audio.js';
import { ads } from './ads.js';
import { platform } from './platform.js';
import { LANGUAGES, t, select, gameTitle } from './i18n.js';
import atlas from './atlas.js';
const w = new World(),
  native = platform.isNativeApp(),
  keys = new Set(),
  pads = new Map(),
  images = {};
if (location.search === '?smoke' && !native) window.rocks = { w, audio, ads };
document.title = gameTitle;
platform.applyBodyClass();
let c,
  canvas,
  buttons = [],
  popup = '',
  busy = false,
  acc = 0,
  slow = 0,
  unavailable = 0;
const ink = '#090f28',
  cream = '#fff3cd',
  red = '#df4229',
  teal = '#145277',
  gold = '#ffbf32',
  aqua = '#58f6ef';
const stars = Array.from({ length: 130 }, (_, i) => ({
  x: Math.random() * 1280,
  y: Math.random() * 720,
  z: 1 + (i % 3),
}));
const input = { turn: 0, thrust: 0, stick: null, fire: false, dash: false };
function rect(x, y, a, b, r, col, line = 0, edge = ink) {
  c.beginPath();
  c.roundRect(x, y, a, b, r);
  c.fillStyle = col;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = edge;
    c.stroke();
  }
}
function text(v, x, y, size, color = cream, max = 1000, stroke = 0) {
  c.font = size + 'px Lilita, "Noto Color Emoji", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = ink;
    c.strokeText(v, x, y, max);
  }
  c.fillStyle = color;
  c.fillText(v, x, y, max);
}
function art(key, x, y, size, a = 0) {
  const [file, sx, sy, sw, sh] = atlas[key],
    s = size / Math.max(sw, sh);
  c.save();
  c.translate(x, y);
  if (a) c.rotate(a);
  c.drawImage(
    images[file],
    sx,
    sy,
    sw,
    sh,
    (-sw * s) / 2,
    (-sh * s) / 2,
    sw * s,
    sh * s,
  );
  c.restore();
}
function button(label, x, y, a, b, fn, col = red, size = 28) {
  buttons.push({ x, y, a, b, fn });
  rect(x - a / 2, y - b / 2 + 6, a, b, b * 0.42, ink, 4);
  rect(x - a / 2, y - b / 2, a, b, b * 0.42, col, 4);
  rect(
    x - a / 2 + 4,
    y - b / 2 + 4,
    a - 8,
    b - 8,
    b * 0.38,
    '#ffffff08',
    2,
    '#ffffff60',
  );
  text(label, x, y + 1, size, col === gold ? ink : cream, a - 20);
}
function ring(x, y, r, color, width = 3) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function drawStage() {
  const p = w.p;
  c.drawImage(images.space, 0, 0);
  c.fillStyle = '#d7edff';
  for (const s of stars) {
    if (w.low && s.z === 3) continue;
    const x = (s.x + 1280 - (((w.time * 8 + p.x * 0.04) * s.z) % 1280)) % 1280;
    c.fillRect(x, (s.y + 720 - p.y * 0.04 * s.z) % 720, s.z, s.z);
  }
  c.save();
  if (w.shake)
    c.translate(
      Math.sin(w.time * 170) * w.shake * 30,
      Math.cos(w.time * 135) * w.shake * 24,
    );
  for (const o of w.loot.items)
    if (o.live) art(o.type, o.x, o.y, o.r * 2 + Math.sin(w.time * 5) * 3);
  for (const b of w.targets) {
    if (!b.hp) continue;
    if (b.type === 'hunter') {
      c.strokeStyle = '#64eaff88';
      c.lineWidth = 3;
      for (const r of w.targets)
        if (r.kind && Math.hypot(r.x - b.x, r.y - b.y) < 320) {
          c.beginPath();
          c.moveTo(b.x, b.y);
          c.lineTo(r.x, r.y);
          c.stroke();
        }
    }
    if (b.hurt) c.globalAlpha = 0.58;
    art(b.type, b.x, b.y, b.r * 2.22, b.a);
    c.globalAlpha = 1;
    if (b.type === 'golem' && b.wait < 0.6) ring(b.x, b.y, b.r + 8, '#ff6543');
  }
  for (const s of w.shots.items)
    if (s.live) {
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.a);
      const enemy = s.type === 'enemy';
      rect(
        -12,
        -5,
        24,
        10,
        5,
        enemy ? '#ff3550' : '#ffc123',
        3,
        enemy ? '#ff735a' : '#ff8c00',
      );
      rect(-6, -2, 14, 4, 2, '#ffffed');
      c.restore();
    }
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.a);
  if (w.thrust || w.dash)
    art('flame', -54, 7, w.dash ? 88 : 44 + 6 * Math.sin(w.time * 45));
  if (w.immune || w.power.shield) {
    ring(0, 0, 55, aqua, 4);
    ring(0, 0, 50, '#52ebff55', 7);
  }
  if (Math.cos(p.a) < 0) c.scale(1, -1);
  art(w.profile.skin, 0, 0, 90);
  if (w.power.spinach) art('fist', 49, 3, 48 + 7 * Math.sin(22 * w.time));
  c.restore();
  for (const o of w.fx.items)
    if (o.live) {
      c.globalAlpha = Math.min(1, o.ttl * 5);
      art(o.type, o.x, o.y, o.r * 2, o.a + o.ttl * 3);
    }
  c.restore();
  if (w.flash) rect(0, 0, 1280, 720, 0, '#ff49474a');
  rect(192, 14, 852, 56, 26, '#08142be8', 2, '#536187');
  text('♥ ' + w.lives, 263, 43, 32, '#ff796c');
  text(t(1) + ' ' + w.n, 433, 43, 28, cream, 185);
  text(String(w.score).padStart(7, '0'), 650, 43, 35, gold);
  text('★ ' + w.best, 902, 43, 28, cream, 222);
  if (w.boss?.hp > 0) {
    rect(430, 84, 420, 15, 7, ink);
    rect(432, 86, (416 * w.boss.hp) / w.boss.max, 11, 5, red);
  }
  let x = 242;
  for (const k in w.power)
    if (w.power[k]) {
      art(k, x, 102, 42);
      text(Math.ceil(w.power[k]), x + 35, 102, 23);
      x += 80;
    }
  c.globalAlpha = 0.78;
  rect(44, 468, 200, 200, 100, '#091432bb', 4, '#89d7ff');
  const stick = input.stick;
  const d = (stick?.force || 0) * 56;
  rect(
    103 + d * Math.cos(stick?.a || 0),
    527 + d * Math.sin(stick?.a || 0),
    82,
    82,
    41,
    teal,
    4,
    aqua,
  );
  rect(1068, 478, 170, 170, 85, red, 5, '#ffbd7a');
  ring(1153, 563, 75, '#ffb580', 2);
  rect(930, 544, 112, 112, 56, w.cool ? ink : teal, 4, aqua);
  c.globalAlpha = 1;
  text(t(13), 1153, 563, 37, cream, 140, 4);
  text(w.cool ? w.cool.toFixed(1) : t(14), 986, 600, 23, cream, 94, 3);
}
function showShop() {
  const p = w.profile;
  for (const [i, k] of skins.entries()) {
    const x = 354 + i * 286,
      owned = k === 'green' || p[k];
    art(k, x, 278, 155);
    button(
      p.skin === k ? '✓' : owned ? '◆' : '●  ' + stock[k][0],
      x,
      393,
      194,
      53,
      () => w.buy(k),
      p.skin === k ? gold : teal,
    );
    const key = ['rate', 'shield', 'life'][i],
      level = p[key] || 0,
      cost = stock[key][level];
    text(t(i + 15), x, 467, 31, cream, 245);
    text('+' + level + ' / ' + stock[key].length, x, 505, 23, aqua);
    button(
      cost ? '●  ' + cost : '✓',
      x,
      566,
      194,
      61,
      () => w.buy(key),
      cost <= p.gold ? gold : teal,
    );
  }
}
function paint() {
  buttons = [];
  if (w.mode === 'menu') {
    c.drawImage(images.cover, 0, 0);
    text('★   ' + t(8) + '   ' + w.best + '   ★', 906, 365, 30, cream, 390, 6);
    button(t(0), 906, 457, 350, 90, () => w.start(), gold, 48);
    button(t(12), 906, 558, 310, 68, () => (popup = 'shop'), red, 32);
    button(t(10), 906, 644, 265, 57, () => (popup = 'lang'), teal, 25);
    text('v' + C.surum, 1220, 690, 19, cream, 98, 4);
  } else drawStage();
  if (w.mode === 'play') button('Ⅱ', 53, 44, 67, 61, pause, teal);
  if (['menu', 'play'].includes(w.mode)) {
    button(
      ['♫', '♪ ×', '×'][audio.mode],
      w.mode === 'menu' ? 56 : 136,
      44,
      68,
      60,
      () => audio.cycle(),
      teal,
    );
    if (!native) button('⛶', 1218, 119, 68, 60, full, teal, 36);
  } else {
    rect(0, 0, 1280, 720, 0, '#04091fb8');
    rect(364, 118, 552, 490, 44, '#142342', 5, '#6689bb');
    const over = w.mode === 'over',
      clear = w.mode === 'clear';
    text(clear ? t(7) : over ? t(5) : t(2), 640, 194, 48, gold, 494, 4);
    if (clear) {
      art('coin', 594, 269, 52);
      text('+' + w.earned, 666, 269, 38);
      button('▶   ×2', 640, 365, 345, 74, () => advance(true), gold, 36);
      button(
        t(1) + ' ' + (w.n + 1) + '  ▶',
        640,
        479,
        345,
        78,
        () => advance(false),
        teal,
        32,
      );
    } else {
      if (over && !w.used)
        button('▶  ' + t(6), 640, 292, 370, 68, revive, gold);
      button(
        over ? t(11) : t(3),
        640,
        395,
        345,
        76,
        () => (over ? w.start() : pause()),
        red,
        36,
      );
      button(t(4), 640, 502, 295, 62, () => (w.mode = 'menu'), teal);
    }
  }
  if (popup) {
    buttons = [];
    rect(0, 0, 1280, 720, 0, '#050a21d9');
    rect(120, 77, 1040, 570, 38, '#142342', 5, '#6689bb');
    text(t(popup === 'lang' ? 10 : 12), 640, 143, 44, gold);
    button('×', 1096, 138, 60, 57, () => (popup = ''));
    if (popup === 'shop') showShop();
    else
      LANGUAGES.forEach(({ name, code, flag }, i) =>
        button(
          flag + ' ' + name,
          282 + (i % 4) * 239,
          248 + Math.floor(i / 4) * 102,
          222,
          74,
          () => {
            select(code);
            popup = '';
          },
          teal,
          24,
        ),
      );
  }
  rect(1090, 16, 165, 54, 26, '#09132fe8', 2, '#b08039');
  art('coin', 1121, 43, 43);
  text(w.profile.gold, 1192, 43, 29, gold, 96);
  if (unavailable > performance.now())
    text('⚠ AdMob', 640, 650, 28, cream, 244, 5);
}
async function advance(double) {
  busy = true;
  try {
    if (double) {
      if (!(await ads.showRewardedInterstitial())) {
        unavailable = performance.now() + 2000;
        return;
      }
      w.credit(w.earned);
    }
    if (w.n % 3 === 0) await ads.maybeInterstitial();
    w.stage(w.n + 1);
  } finally {
    busy = false;
  }
}
async function revive() {
  busy = true;
  try {
    if (await ads.showRewarded()) {
      w.used = true;
      w.lives = 1;
      w.immune = C.immune;
      w.mode = 'play';
    } else unavailable = performance.now() + 2000;
  } finally {
    busy = false;
  }
}
async function full() {
  if (native) return;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else {
      await document.documentElement.requestFullscreen();
      await screen.orientation.lock('landscape');
    }
  } catch {}
}
function pause() {
  keys.clear();
  pads.clear();
  if (w.mode === 'play') w.mode = 'paused';
  else if (w.mode === 'paused') w.mode = 'play';
}
window.rocksBack = () => {
  if (busy) return true;
  if (popup) popup = false;
  else if (w.mode === 'menu') return false;
  else if (w.mode === 'over' || w.mode === 'clear') w.mode = 'menu';
  else pause();
  return true;
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (w.mode === 'play') {
      w.mode = 'paused';
      pads.clear();
      keys.clear();
    }
    audio.ctx?.suspend();
  } else if (!busy) audio.ctx?.resume();
});
window.onkeydown = (e) => {
  if (e.repeat || busy) return;
  audio.init();
  keys.add(e.code);
  if (!native && e.code === 'KeyO') full();
  if (e.code === 'KeyP' || e.code === 'Escape') window.rocksBack();
  if (e.code === 'Enter' && !popup) {
    if (w.mode === 'menu') w.start();
  }
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  keys.clear();
  pads.clear();
};
function pointer(e) {
  if (busy) return;
  const r = canvas.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 1280) / r.width,
    y = ((e.clientY - r.top) * 720) / r.height;
  if (e.type === 'pointerdown') {
    audio.init();
    canvas.setPointerCapture(e.pointerId);
    const b = buttons.find(
      (b) => Math.abs(b.x - x) < b.a / 2 && Math.abs(b.y - y) < b.b / 2,
    );
    if (b) {
      audio.play('click');
      buttons = [];
      b.fn();
      return;
    }
    if (w.mode !== 'play') return;
    if (Math.hypot(x - 1153, y - 563) < 101) {
      pads.set(e.pointerId, 'fire');
      return;
    }
    if (Math.hypot(x - 986, y - 600) < 65) {
      pads.set(e.pointerId, 'dash');
      return;
    }
    if (x > 310 || y < 383) return;
  } else if (typeof pads.get(e.pointerId) !== 'object') return;
  const u = x - 144,
    v = y - 568;
  pads.set(e.pointerId, {
    a: Math.atan2(v, u),
    force: Math.min(1, Math.max(0, (Math.hypot(u, v) - 9) / 67)),
  });
}
const key = (a, b) => Number(keys.has(a) || keys.has(b));
function tick() {
  if (busy || document.hidden) return;
  if (w.mode !== 'play') {
    pads.clear();
    return;
  }
  input.turn = key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA');
  input.thrust = key('ArrowUp', 'KeyW') - key('ArrowDown', 'KeyS');
  input.fire = keys.has('Space');
  input.dash = key('ShiftLeft', 'ShiftRight');
  input.stick = null;
  for (const pad of pads.values()) {
    if (typeof pad === 'string') input[pad] = true;
    else if (pad.force) input.stick = pad;
  }
  w.step(input);
}
class Orbit extends Phaser.Scene {
  create() {
    canvas = this.game.canvas;
    canvas.onpointerdown = canvas.onpointermove = pointer;
    canvas.onpointerup = canvas.onpointercancel = (e) =>
      pads.delete(e.pointerId);
    this.surface = this.textures.createCanvas('orbit', 1280, 720);
    c = this.surface.context;
    this.add.image(0, 0, 'orbit').setOrigin(0);
    paint();
    document.querySelector('#load').remove();
    ads.init(audio);
  }
  update(time, delta) {
    acc += Math.min(120, delta);
    while (acc >= 1000 / C.fps) {
      tick();
      acc -= 1000 / C.fps;
    }
    slow = Math.max(0, slow + (delta > 1000 / C.lowFPS ? 1 : -1));
    if (slow > 70 && !w.low) {
      w.low = true;
      c.imageSmoothingQuality = 'low';
      c.imageSmoothingEnabled = false;
    }
    paint();
  }
}
await Promise.all([
  document.fonts.load('32px Lilita'),
  document.fonts.load('32px Lilita', 'Ş'),
]);
await new Promise((resolve) =>
  requestAnimationFrame(() => requestAnimationFrame(resolve)),
);
let loaded = 0;
await Promise.all(
  ['cover', 'space', 'atlas'].map(async (name) => {
    const img = new Image();
    img.src = 'assets/' + name + '.webp';
    try {
      await img.decode();
      images[name] = img;
    } catch (e) {
      throw e;
    }
    document.querySelector('#color').style.clipPath =
      'inset(0 ' + (100 - (++loaded * 100) / 3) + '% 0 0)';
  }),
);
await new Promise((resolve) => setTimeout(resolve, 120));
new Phaser.Game({
  type: Phaser.CANVAS,
  width: 1280,
  height: 720,
  scene: Orbit,
  banner: false,
  audio: { noAudio: true },
  input: { mouse: false, touch: false, keyboard: false },
  scale: { mode: Phaser.Scale.NONE },
});
