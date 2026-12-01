// @ts-nocheck
/**
 * Modular isometric raster sprites (original AI-generated PNGs, see ART_LICENSE.md).
 * Sprites are local require() assets (offline). The procedural SVG passed as children
 * stays visible until react-native-svg reports onLoad for the image; if the image never
 * loads (missing/failed decode), the SVG simply remains. react-native-svg's Image has no
 * onError prop, so "never loaded" is the failure signal. Crest/name are drawn by callers in code.
 */
import React, { useState } from 'react';
import { G, Image as SvgImage } from '../_svg';
import type { ImageSourcePropType } from '../_native';
import { project } from './_game_grounds';

export type SpriteMeta = {
  source: ImageSourcePropType;
  /** Pixel size of the tight-cropped PNG (from assets/grounds/sprite-manifest.json). */
  pw: number; ph: number;
  /** Fraction of image width the ground footprint spans (left corner to right corner). */
  footprint: number;
  /** Fraction from image top where the front (bottom) ground corner sits. */
  baseY: number;
};

export type SpriteKey =
  | 'clubhouse' | 'office-hr' | 'office-finance' | 'office-scouting' | 'office-maintenance' | 'office-marketing'
  | 'office-sponsorship' | 'office-ticket' | 'office-commercial' | 'office-logistics' | 'office-recruitment'
  | 'headquarters' | 'tree' | 'blossom';

export const SPRITES: Partial<Record<SpriteKey, SpriteMeta>> = {
  'clubhouse': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/clubhouse.png'), pw: 264, ph: 213, footprint: 0.92, baseY: 0.96 },
  'office-recruitment': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/recruitment.png'), pw: 235, ph: 151, footprint: 0.92, baseY: 0.96 },
  'office-hr': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/hr.png'), pw: 193, ph: 223, footprint: 0.92, baseY: 0.96 },
  'office-finance': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/finance.png'), pw: 220, ph: 199, footprint: 0.92, baseY: 0.96 },
  'office-scouting': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/scouting.png'), pw: 238, ph: 202, footprint: 0.92, baseY: 0.96 },
  'office-maintenance': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/maintenance.png'), pw: 221, ph: 180, footprint: 0.92, baseY: 0.96 },
  'office-marketing': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/marketing.png'), pw: 237, ph: 207, footprint: 0.92, baseY: 0.96 },
  'office-sponsorship': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/sponsorship.png'), pw: 241, ph: 238, footprint: 0.92, baseY: 0.96 },
  'office-ticket': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/ticket.png'), pw: 213, ph: 157, footprint: 0.92, baseY: 0.96 },
  'office-commercial': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/commercial.png'), pw: 229, ph: 219, footprint: 0.92, baseY: 0.96 },
  'office-logistics': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/logistics.png'), pw: 222, ph: 186, footprint: 0.92, baseY: 0.96 },
  'headquarters': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/headquarters.png'), pw: 252, ph: 216, footprint: 0.92, baseY: 0.96 },
  'tree': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/tree.png'), pw: 232, ph: 185, footprint: 0.92, baseY: 0.96 },
  'blossom': { source: (import.meta.env.BASE_URL.replace(/\/$/, '') + '/grounds/blossom.png'), pw: 191, ph: 188, footprint: 0.92, baseY: 0.96 },
};

/** Screen-pixel height the sprite rises above the plot's front ground corner (for hit/label extents). */
export function spriteRise(k: SpriteKey, w: number, d: number) {
  const m = SPRITES[k];
  if (!m) return 0;
  const width = ((w + d) * 17) / m.footprint;
  return width * (m.ph / m.pw) * m.baseY - (w + d) * 8.5;
}

export const hasSprite = (k: SpriteKey) => !!SPRITES[k];

/** Draws sprite k scaled so its footprint matches the world plot (x,y,w,d). Children = SVG fallback. */
export function IsometricSprite({ k, x, y, w, d, children }: { k: SpriteKey; x: number; y: number; w: number; d: number; children?: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const m = SPRITES[k];
  if (!m) return <>{children}</>;
  const left = project(x, y + d), right = project(x + w, y), bottom = project(x + w, y + d);
  const width = (right.x - left.x) / m.footprint;
  const height = width * (m.ph / m.pw);
  const cx = (left.x + right.x) / 2;
  return (
    <G>
      {!loaded && children}
      <SvgImage href={m.source} x={cx - width / 2} y={bottom.y - height * m.baseY} width={width} height={height}
        preserveAspectRatio="xMidYMax meet" opacity={loaded ? 1 : 0} onLoad={() => setLoaded(true)} />
    </G>
  );
}

/** Small fixed set of peripheral garden trees: outside all plots, pitches and hit targets. Decorative only. */
export const GARDEN_ACCENTS: { k: 'tree' | 'blossom'; x: number; y: number }[] = [
  { k: 'tree', x: -20.4, y: -19.4 }, { k: 'blossom', x: -11.4, y: -19.4 }, { k: 'tree', x: -2.2, y: -19.4 },
  { k: 'tree', x: 10.8, y: -19 }, { k: 'blossom', x: -21.4, y: -8.4 }, { k: 'tree', x: -21.4, y: -3 },
  { k: 'blossom', x: -1.4, y: -6.4 }, { k: 'tree', x: 11.6, y: -9.6 },
];
