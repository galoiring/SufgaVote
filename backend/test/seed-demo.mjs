// Adds demo couples (with generated photos) to a running API. For rehearsals / local testing only.
//   API=http://localhost:3001/api node test/seed-demo.mjs
const API = process.env.API || 'http://localhost:3001/api';
const couples = [
  ['שירה', 'אבי', 'פיסטוק וורדים', '#9BC46B'],
  ['Sarah', 'Itzik', 'Crème Brûlée', '#E3B04B'],
  ['מאיה', 'תום', 'שוקולד צ׳ילי', '#5B3222'],
  ['נועה', 'עידו', 'לוטוס קרמל', '#C8853E'],
  ['רוני', 'גיא', 'ריבת תות קלאסית', '#D2334A'],
];
import zlib from 'node:zlib';

// Minimal PNG encoder: draws a donut in the given glaze colour
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const donutPng = (color, size = 400) => {
  const [bg, dough, glaze] = [hex('#FBEEDB'), hex('#E39B2D'), hex(color)];
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - size / 2, y - size / 2);
      const dg = Math.hypot(x - size / 2, y - size / 2 + 8);
      const c = dg < size * 0.1 ? bg : dg < size * 0.33 ? glaze : d < size * 0.37 && d > size * 0.12 ? dough : bg;
      raw.set(c, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
for (const [p1, p2, name, color] of couples) {
  const form = new FormData();
  form.append('partner1', p1); form.append('partner2', p2); form.append('sufganiaName', name);
  form.append('description', 'סופגניה לדוגמה לבדיקות');
  form.append('photo', new Blob([donutPng(color)], { type: 'image/png' }), 'demo.png');
  const res = await fetch(`${API}/register`, { method: 'POST', body: form });
  console.log(res.status, name);
}
