// TF-A-06 (round 3, flag ui.nameFit): long player and team names stay readable. Pure, no React
// Native: game/league-squad-r3.check.ts tests it headlessly at 320 and 390 pt. Widths come from the
// Inter Bold estimate in headerFit.ts (wider than the Medium/SemiBold faces used, so it errs
// towards the shorter form or a second line, never towards clipping). The full name always stays
// the accessibility label, and the team page / squad row shows it in full.
import { linesNeeded, textWidth } from '@/components/headerFit';
import { TEXT_FLOOR } from '@/constants/tokens';
import { NAME_POOLS } from '@/game/playerNames';

/** HUD quick-action chip title (components/ui.tsx s.chipT): Inter Bold 12 pt, maxWidth 130. */
export const CHIP_TITLE = Object.freeze({ size: 12, maxWidth: 130 });

const SAFE = (w: number) => w * 1.05 + 2;
export const fitsLine = (text: string, size: number, room: number, letterSpacing = 0) =>
  SAFE(textWidth(text, size, letterSpacing)) <= room;

const familyFirst = (nationality?: string) => !!NAME_POOLS.find((p) => p.country === nationality)?.familyFirst;

/** "Valdemar Thomsen" → "V. Thomsen"; "Felipe Rodríguez Medina" → "F. Rodríguez Medina";
 *  family-first names keep the family name: "Tanaka Hiroshi" → "Tanaka H.". One word stays as is. */
export function shortPersonName(full: string, nationality?: string): string {
  const w = full.trim().split(/\s+/);
  if (w.length < 2) return full.trim();
  if (familyFirst(nationality)) return `${w[0]} ${w.slice(1).map((x) => `${[...x][0]}.`).join(' ')}`;
  return `${[...w[0]][0]}. ${w.slice(1).join(' ')}`;
}

export type ChipFit = { text: string; lines: 1 | 2 };

/** Shorter and shorter forms of a player name: full, "V. Thomsen" / "F. Rodríguez Medina", then
 *  initial + first family name ("F. Rodríguez", the Spanish short form). */
export function nameForms(full: string, nationality?: string): string[] {
  const w = full.trim().split(/\s+/);
  const forms = [full.trim(), shortPersonName(full, nationality)];
  if (!familyFirst(nationality) && w.length > 2) forms.push(`${[...w[0]][0]}. ${w[1]}`);
  return [...new Set(forms)];
}

/**
 * HUD chip title. The RC label when it fits on one line; for "Train <player>" the first shorter
 * name form that fits one line, else the first that fits two lines (no ellipsis, whole words).
 * `scale` = font scale in use.
 */
export function chipTitleFit(label: string, player: { name: string; nationality?: string } | null, scale = 1): ChipFit {
  const size = CHIP_TITLE.size * scale, room = CHIP_TITLE.maxWidth;
  if (fitsLine(label, size, room)) return { text: label, lines: 1 };
  const texts = player && label.endsWith(player.name)
    ? nameForms(player.name, player.nationality).map((f) => `${label.slice(0, label.length - player.name.length)}${f}`)
    : [label];
  const one = texts.find((t) => fitsLine(t, size, room));
  if (one) return { text: one, lines: 1 };
  return { text: texts.find((t) => linesNeeded(t, size, room) <= 2) ?? texts[texts.length - 1], lines: 2 };
}

/** Short tab label for a department table: "A · Div 3" (the role letter); the full name is the
 *  accessibility label and stands under the tabs. Falls back to the RC label without a letter. */
export const teamTabLabel = (role: string | null, div: number, rcLabel: string) =>
  role && role !== 'Dev' ? `${role} · Div ${div}` : rcLabel;

/** Lines a name needs in `room` pt at `size` (Infinity when a single word is wider than the room). */
export const nameLines = (name: string, size: number, room: number) => linesNeeded(name, size, room);

/** Width estimate in pt (for checks and layout decisions). */
export const nameWidth = (name: string, size: number) => textWidth(name, size);

/** Dynamic Type cap for name texts with the flag ON (design brief: 1.3×). */
export const NAME_SCALE_CAP = 1.3;
export const nameScale = (fontScale: number) => Math.min(Math.max(1, fontScale), NAME_SCALE_CAP);

export type NameFit = { size: number; lines: number; fits: boolean };
/** Largest size from `base` down to 12 pt at which `name` fits `room` in at most `maxLines`
 *  lines with whole words (no word is ever split). */
export function fitName(name: string, base: number, room: number, scale = 1, maxLines = 2): NameFit {
  for (let size = base; size >= TEXT_FLOOR; size--) {
    const lines = linesNeeded(name, size * scale, room);
    if (lines <= maxLines) return { size, lines, fits: true };
  }
  return { size: TEXT_FLOOR, lines: maxLines, fits: false };
}

/** Extra width of the Development role chip "W · Dev" over the RC "Dev" (Inter Bold 11 pt at 1.3×). */
export const DEV_CHIP_EXTRA = Math.ceil(textWidth('W · Dev', 11 * 1.3) - textWidth('Dev', 11 * 1.3));

/** Screen (14) + card (14 + 1) padding per side. */
const CARD = 2 * 14 + 2 * 15;
/** Name room in pt per layout at window width `w` (geometry mirrored from the components). */
export const NAME_ROOM = Object.freeze({
  /** components/league.tsx ResultRow: stripe 4 + gaps 5×10 + score 36 + chip 28 + position 38 + chevron 8;
   *  a Development team's chip ("D · Dev") is DEV_CHIP_EXTRA wider. */
  result: (w: number, dev = false) => w - CARD - 164 - (dev ? DEV_CHIP_EXTRA : 0),
  /** ResultRow with the name on its own line above the result (full row). */
  resultAbove: (w: number) => w - CARD,
  /** LeagueTable: row padding 16, "#" 34, colour dot 9 + gap 6, then the number columns. */
  table: (w: number, compact: boolean) => w - CARD - 16 - 34 - 15 - (compact ? TABLE_COLS.compact : TABLE_COLS.full),
  /** LeagueTable with the name on its own line above the numbers. */
  tableStacked: (w: number) => w - CARD - 16 - 34 - 15,
  /** TeamOverview TeamRow: chevron 44 + gap 8, role chip ~24 + gap 6; Development rows are indented 24
   *  and their chip ("D · Dev") is DEV_CHIP_EXTRA wider. */
  overview: (w: number, dev: boolean) => w - CARD - 44 - 8 - 30 - (dev ? 24 + DEV_CHIP_EXTRA : 0),
});
/** P (24) + Pts (30) compact; P W D L (4×24) + GD (30) + Pts (30) full. */
export const TABLE_COLS = Object.freeze({ compact: 54, full: 156 });

/** Table names beside the numbers when every name fits there in 2 lines at >= 12 pt; otherwise
 *  each name gets its own line above the numbers (iPhone SE full tables, large text). */
export function tableLayout(names: readonly string[], w: number, scale: number, compact: boolean): 'inline' | 'stacked' {
  const room = NAME_ROOM.table(w, compact);
  return names.every((n) => fitName(n, 13, room, scale).fits) ? 'inline' : 'stacked';
}

/**
 * One short-title scheme for every club team with ui.nameFit (stack title, role chip, VoiceOver):
 * the department plus the team's letter this season, as the engine's slot name has it: "Youth A",
 * "Youth B", "Children C"; Development League teams continue the letters ("Youth D", "Youth E"),
 * so two teams never share a title and a title is never the department alone. Senior: "Senior".
 */
export const teamShortTitle = (slot: string) => slot;
/** The letter part of a slot ("Youth D" → "D"). */
export const slotLetter = (slot: string) => slot.split(' ').slice(1).join(' ') || slot;
/** Role chip of a Development League team: its letter plus the league marker ("D · Dev"). */
export const devChipText = (slot: string) => `${slotLetter(slot)} · Dev`;
/** VoiceOver: full name, then the short title (and the Development League when it applies). */
export const teamA11yName = (name: string, slot: string, dev: boolean) => `${name}, ${slot}${dev ? ', Development League' : ''}`;
