import { read, save } from './save.js';
export const audio = {
  mode: +read('sound', 0),
  clips: {},
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const c = (this.ctx = new AudioContext());
    for (const id of [
      'pop',
      'pickup',
      'shield',
      'click',
      'clear',
      'die',
      'squash',
    ])
      fetch('assets/sounds/' + id + '.ogg')
        .then((r) => r.arrayBuffer())
        .then((b) => c.decodeAudioData(b))
        .then((b) => (this.clips[id] = b))
        .catch(() => {});
    this.music = c.createGain();
    this.music.connect(c.destination);
    this.music.gain.value = this.mode ? 0 : 0.25;
    fetch('assets/sounds/orbit.ogg')
      .then((r) => r.arrayBuffer())
      .then((b) => c.decodeAudioData(b))
      .then((buffer) => {
        const loop = c.createBufferSource();
        loop.buffer = buffer;
        loop.loop = true;
        loop.connect(this.music);
        loop.start();
      })
      .catch(console.warn);
  },
  cycle() {
    this.mode = (this.mode + 1) % 3;
    save('sound', this.mode);
    this.music.gain.value = this.mode ? 0 : 0.25;
  },
  play(k) {
    if (this.mode === 2 || !this.clips[k]) return;
    const a = this.ctx.createBufferSource();
    a.buffer = this.clips[k];
    a.connect(this.ctx.destination);
    a.start();
  },
};
