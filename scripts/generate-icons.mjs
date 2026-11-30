import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve('web/public/icons');
fs.mkdirSync(outDir, { recursive: true });

// Pure Node PNG encoder (RGBA) so PWA icons are valid PNG binaries without external tools
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, pixelFn) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function drawBrandPixel(x, y, w, h, maskable = false) {
  const nx = (x - w / 2) / (w / 2);
  const ny = (y - h / 2) / (h / 2);

  // Rounded square mask unless maskable (full bleed)
  if (!maskable) {
    const rx = Math.abs(nx);
    const ry = Math.abs(ny);
    const corner = 0.72;
    if (rx > corner && ry > corner) {
      const dx = rx - corner;
      const dy = ry - corner;
      if (dx * dx + dy * dy > (1 - corner) * (1 - corner)) {
        return [0, 0, 0, 0];
      }
    }
  }

  // Deep navy to midnight gradient background with subtle violet glow
  const t = (x + y) / (w + h);
  let r = Math.round(6 + t * 14);
  let g = Math.round(14 + t * 20);
  let b = Math.round(35 + t * 44);

  const dist = Math.hypot(nx, ny);
  if (dist < 0.78) {
    const glow = Math.pow(1 - dist / 0.78, 2);
    r = Math.min(255, Math.round(r + glow * 42));
    g = Math.min(255, Math.round(g + glow * 72));
    b = Math.min(255, Math.round(b + glow * 160));
  }

  // Draw crisp 5-bar voice waveform icon in electric blue -> cyan/white
  const scale = maskable ? 0.72 : 0.85;
  const sx = nx / scale;
  const sy = ny / scale;
  const bars = [
    { cx: -0.44, halfH: 0.2 },
    { cx: -0.22, halfH: 0.36 },
    { cx: 0.0, halfH: 0.5 },
    { cx: 0.22, halfH: 0.34 },
    { cx: 0.44, halfH: 0.18 },
  ];

  for (const bar of bars) {
    const halfW = 0.065;
    if (Math.abs(sx - bar.cx) <= halfW && Math.abs(sy) <= bar.halfH) {
      // Pill caps
      const bodyH = bar.halfH - halfW;
      const inside =
        Math.abs(sy) <= bodyH ||
        Math.hypot(sx - bar.cx, Math.abs(sy) - bodyH) <= halfW;
      if (inside) {
        const barBlend = (bar.cx + 0.5) / 1.0;
        const br = Math.round(59 + barBlend * 110);
        const bg = Math.round(140 + barBlend * 75);
        const bb = 255;
        return [br, bg, bb, 255];
      }
    }
  }

  return [r, g, b, 255];
}

const specs = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-maskable-512.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, maskable: false },
];

for (const spec of specs) {
  const png = encodePng(spec.size, spec.size, (x, y, w, h) =>
    drawBrandPixel(x, y, w, h, spec.maskable),
  );
  fs.writeFileSync(path.join(outDir, spec.file), png);
  console.log(`Generated ${spec.file} (${png.length} bytes)`);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#060D1F"/>
      <stop offset="55%" stop-color="#101D3D"/>
      <stop offset="100%" stop-color="#1E1B4B"/>
    </linearGradient>
    <linearGradient id="wave" x1="24" y1="64" x2="104" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="50%" stop-color="#3B82F6"/>
      <stop offset="100%" stop-color="#8B5CF6"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" rx="28" fill="url(#bg)"/>
  <rect x="28" y="50" width="10" height="28" rx="5" fill="url(#wave)"/>
  <rect x="44" y="38" width="10" height="52" rx="5" fill="url(#wave)"/>
  <rect x="60" y="26" width="10" height="76" rx="5" fill="#F8FAFC"/>
  <rect x="76" y="40" width="10" height="48" rx="5" fill="url(#wave)"/>
  <rect x="92" y="52" width="10" height="24" rx="5" fill="url(#wave)"/>
</svg>`;
fs.writeFileSync(path.join(outDir, 'favicon.svg'), svg);
console.log('Generated favicon.svg');
