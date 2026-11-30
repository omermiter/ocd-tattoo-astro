import type { ImageMetadata } from 'astro';
import { basename, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { getImage } from 'astro:assets';
import { fsPathOf } from './colors';

// Transparent-background copies made by scripts/make-cutouts.mjs (runs before dev and build).
const cutouts = import.meta.glob<ImageMetadata>('../assets/cutouts/*.png', { eager: true, import: 'default' });

/** The flash design's picture with a transparent background when we have one, else the uploaded original. */
export function flashArt(img: ImageMetadata): ImageMetadata {
  const fs = fsPathOf(img as any);
  if (!fs) return img;
  return cutouts[`../assets/cutouts/${basename(fs)}.png`] ?? img;
}

/** File path of the transparent copy of an uploaded flash image, or the original path when there is none (build-time use). */
export function cutoutFsPath(fs?: string): string | undefined {
  if (!fs) return fs;
  const p = resolve('src/assets/cutouts', `${basename(fs)}.png`);
  return existsSync(p) ? p : fs;
}

/** A resized WebP of big flash art (for canvases and thumbnails); real pixel art is returned untouched. */
export async function flashSized(img: ImageMetadata, width: number): Promise<{ src: string; width: number; height: number }> {
  if (img.width <= 128) return { src: img.src, width: img.width, height: img.height };
  const g = await getImage({ src: img, width, format: 'webp' });
  return { src: g.src, width: Number(g.attributes.width) || width, height: Number(g.attributes.height) || width };
}
