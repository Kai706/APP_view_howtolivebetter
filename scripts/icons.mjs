// 由 assets/icon.svg 生成网页和安卓用的各尺寸图标。改了图标再跑一次：node scripts/icons.mjs
import sharp from 'sharp';
import { readFileSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';

const svg = readFileSync('assets/icon.svg', 'utf8');
// 自适应图标和 maskable 图标只保证中间一圈可见，所以把画面缩到 66%，底色铺满
const inner = svg.match(/<g id="art">[\s\S]*<\/g>\s*<\/svg>/)[0].replace(/<\/svg>$/, '');
const scaled = (k, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}<g transform="translate(${512 - 512 * k} ${512 - 512 * k}) scale(${k})">${inner}</g></svg>`;
const round = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><circle cx="512" cy="512" r="512" fill="#284a7c"/><g transform="translate(77 77) scale(.85)">${inner}</g></svg>`;

const png = (src, size, out) => sharp(Buffer.from(src), { density: 300 }).resize(size, size).png().toFile(out);

await png(svg, 192, 'public/icons/icon-192.png');
await png(svg, 512, 'public/icons/icon-512.png');
await png(scaled(0.78, '#284a7c'), 512, 'public/icons/maskable-512.png');
await png(svg, 180, 'public/icons/apple-touch-icon.png');

const res = 'android/app/src/main/res';
if (existsSync(res)) {
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    const dir = `${res}/mipmap-${d}`;
    mkdirSync(dir, { recursive: true });
    await png(svg, 48 * k, `${dir}/ic_launcher.png`);
    await png(round, 48 * k, `${dir}/ic_launcher_round.png`);
    await png(scaled(0.75), 108 * k, `${dir}/ic_launcher_foreground.png`);
  }
  writeFileSync(`${res}/values/ic_launcher_background.xml`,
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#284A7C</color>\n</resources>\n');
  // 启动画面：纸色底，中间放图标
  const { readdirSync } = await import('node:fs');
  for (const dir of readdirSync(res).filter(x => x.startsWith('drawable'))) {
    const f = `${res}/${dir}/splash.png`;
    if (!existsSync(f)) continue;
    const { width, height } = await sharp(f).metadata();
    const size = Math.round(Math.min(width, height) * 0.3);
    const icon = await sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toBuffer();
    const out = await sharp({ create: { width, height, channels: 3, background: '#f3f5f2' } })
      .composite([{ input: icon, gravity: 'center' }]).png().toBuffer();
    writeFileSync(f, out);
  }
  console.log('已更新安卓图标和启动画面');
}
console.log('图标已生成');
