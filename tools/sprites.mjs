import sharp from 'sharp';
import { openSync } from 'fontkit';
import { writeFile } from 'node:fs/promises';
const frames = {},
  cuts = {},
  atlas = [];
async function sheet(file, rows) {
  const src = 'assets/src/' + file + '.png',
    { width } = await sharp(src).metadata(),
    n = rows.length;
  for (const [i, name] of rows.flat().entries()) {
    const x = i % n,
      y = Math.floor(i / n),
      edge = (i) => Math.round((width * i) / n);
    const cut = await sharp(src)
      .extract({
        left: edge(x),
        top: edge(y),
        width: edge(x + 1) - edge(x),
        height: edge(y + 1) - edge(y),
      })
      .png()
      .toBuffer();
    const { data, info } = await sharp(cut)
      .trim({ threshold: 32 })
      .resize(196, 196, { fit: 'inside' })
      .png()
      .toBuffer({ resolveWithObject: true });
    const left = (atlas.length % 5) * 200 + 2,
      top = Math.floor(atlas.length / 5) * 200 + 2;
    frames[name] = ['atlas', left, top, info.width, info.height];
    atlas.push({ input: data, left, top });
    cuts[name] = cut;
  }
}
await sheet('ships', [
  ['green', 'blue', 'red'],
  ['pirate', 'hunter', 'golem'],
  ['carrier', 'flame', 'blast'],
]);
await sheet('items', [
  ['stone0', 'stone1', 'stone2', 'coin'],
  ['ice0', 'ice1', 'ice2', 'spinach'],
  ['lava0', 'lava1', 'lava2', 'shield'],
  ['magnet', 'triple', 'fist', 'spark'],
]);
await sharp({
  create: { width: 1000, height: 1000, channels: 4, background: '#00000000' },
})
  .composite(atlas)
  .webp({ quality: 93 })
  .toFile('assets/atlas.webp');
await sharp(cuts.green).resize(512, 512).png().toFile('assets/icon.png');
await writeFile(
  'js/atlas.js',
  'export default ' + JSON.stringify(frames, null, 2) + ';\n',
);
await sharp('assets/src/space.png')
  .resize(1280, 720)
  .webp({ quality: 90 })
  .toFile('assets/space.webp');
const font = openSync('assets/lilita-one-latin-400-normal.woff2');
function title(word, y, width, fill) {
  let x = 0;
  const paths = font
    .layout(word)
    .glyphs.map((g) => {
      const path =
        '<path transform="translate(' + x + ' 0)" d="' + g.path.toSVG() + '"/>';
      x += g.advanceWidth;
      return path;
    })
    .join('');
  const s = width / x;
  return [
    [13, 154, '#080e27'],
    [10, 82, '#bd361a'],
    [0, 72, '#14132d'],
    [0, 0, fill],
  ]
    .map(
      ([dy, stroke, color]) =>
        `<g transform="translate(${906 - width / 2} ${y + dy}) scale(${s} ${-s})" fill="${color}" stroke="${color}" stroke-width="${stroke}" stroke-linejoin="round">${paths}</g>`,
    )
    .join('');
}
const label = Buffer.from(
  `<svg width="1280" height="720" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(-5 906 200)">${title('POPEYE', 171, 478, '#fff5d7')}${title('ROCKS', 290, 443, '#ffbd27')}</g></svg>`,
);
const layers = [];
for (const [k, left, top, size, angle] of [
  ['ice0', 475, 32, 97, 0],
  ['stone1', 55, 66, 128, 0],
  ['lava0', 446, 553, 155, 0],
  ['flame', 0, 364, 236, 0],
  ['green', 88, 108, 505, -6],
  ['stone0', 15, 568, 99, 0],
  ['lava1', 1128, 552, 144, 0],
]) {
  layers.push({
    input: await sharp(cuts[k])
      .resize(size)
      .rotate(angle, { background: '#00000000' })
      .png()
      .toBuffer(),
    left,
    top,
  });
}
await sharp('assets/space.webp')
  .composite([...layers, { input: label }])
  .webp({ quality: 94 })
  .toFile('assets/cover.webp');
