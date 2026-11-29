import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { getCatalog } from '../../../lib/catalog';
import { cutoutFsPath } from '../../../lib/flashArt';

export const getStaticPaths: GetStaticPaths = async () => {
  const { flash } = await getCatalog();
  return flash.map((f) => ({ params: { slug: f.slug }, props: { fs: cutoutFsPath(f.imageFs), name: f.title } }));
};

// 1200x630 share image: the pixel design, upscaled by a whole number, on the paper grid.
export const GET: APIRoute = async ({ props }) => {
  const { fs } = props as { fs?: string };
  const W = 1200, H = 630, cell = 30;
  let grid = '';
  for (let x = 0; x <= W; x += cell) grid += `<rect x="${x}" y="0" width="1" height="${H}" fill="#E0CCB0"/>`;
  for (let y = 0; y <= H; y += cell) grid += `<rect x="0" y="${y}" width="${W}" height="1" fill="#E0CCB0"/>`;
  const base = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#F5F5DC"/>${grid}<rect x="60" y="${H - 70}" width="${W - 120}" height="10" fill="#F4A460"/></svg>`));
  if (!fs) return new Response(new Uint8Array(await base.png().toBuffer()), { headers: { 'Content-Type': 'image/png' } });
  const meta = await sharp(fs).metadata();
  const w = meta.width ?? 16, h = meta.height ?? 16;
  const BOX = 440; // art fits a 440px box, centered on the sheet
  // Tiny pixel art: whole-number upscale, nearest neighbour, so pixels stay crisp. Photos and big images: plain fit.
  const k = Math.max(1, Math.floor(BOX / Math.max(w, h)));
  const art = w <= 128 && h <= 128
    ? await sharp(fs).resize(w * k, h * k, { kernel: 'nearest' }).png().toBuffer()
    : await sharp(fs).rotate().resize(BOX, BOX, { fit: 'inside', withoutEnlargement: false }).png().toBuffer();
  const out = await base.composite([{ input: art, gravity: 'center' }]).png().toBuffer();
  return new Response(new Uint8Array(out), { headers: { 'Content-Type': 'image/png' } });
};
