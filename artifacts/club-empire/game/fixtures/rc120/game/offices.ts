// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/offices.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
import { DEPARTMENTS } from './config';
import type { Game } from './engine';

export const OFFICES = [
  { key: 'recruitment', name: 'Recruitment Office', department: 0, effect: 'Automatic Children recruitment. Manual recruitment stays available.' },
  { key: 'hr', name: 'HR Office', department: 1, effect: '10% cheaper coach hiring; 5% lower coach wages. Not senior wages.' },
  { key: 'finance', name: 'Finance Office', department: 1, effect: '5% lower building upkeep.' },
  { key: 'scouting', name: 'Scouting Office', department: 2, effect: '20% more automatic recruits per unit of time, when there is capacity.' },
  { key: 'maintenance', name: 'Maintenance Office', department: 2, effect: '10% lower player maintenance.' },
  { key: 'marketing', name: 'Marketing Office', department: 3, effect: '10% higher positive fan gains. Losses and the fan ceiling stay unchanged.' },
  { key: 'sponsorship', name: 'Sponsorship Office', department: 3, effect: '10% higher passive sponsorship and top-three season sponsorship. No extra multiplier on ads, IAP or free sponsor claims.' },
  { key: 'ticket', name: 'Ticket Office', department: 4, effect: '5% higher regular and VIP ticket revenue.' },
  { key: 'commercial', name: 'Commercial Office', department: 4, effect: '10% higher merchandise sale prices. Food and drink stay unchanged.' },
  { key: 'logistics', name: 'Logistics Office', department: 4, effect: '10% cheaper stock purchases, including restocking.' },
  { key: 'headquarters', name: 'Club Headquarters', department: 4, effect: 'A further 5% off wages, player maintenance, building upkeep and match cleaning, after other discounts. No discount on investments, training, recruitment or stock.' },
] as const;
export type OfficeKey = typeof OFFICES[number]['key'];
export type OfficeOwnership = Partial<Record<OfficeKey, boolean>>;
export const OFFICE_KEYS = OFFICES.map(o => o.key);
export const ownsOffice = (g: Game, key: OfficeKey): boolean =>
  g.offices?.[key] === true || (key === 'recruitment' && g.facilities.recruitment > 0);
export const officePrice = (g: Game, key: OfficeKey): number =>
  key === 'recruitment' ? g.config.prices.recruitment : g.config.officePrices[key];
export function officeReason(g: Game, key: OfficeKey): string {
  const office = OFFICES.find(o => o.key === key);
  if (!office) return 'Unknown office.';
  if (ownsOffice(g, key)) return 'Permanently owned.';
  if (!g.unlocked[office.department]) return `Open ${DEPARTMENTS[office.department]} first.`;
  if (key === 'headquarters' && OFFICES.some(o => o.key !== key && !ownsOffice(g, o.key))) return 'Own all ten offices first.';
  const price = officePrice(g, key);
  if (g.cash < 0 || g.cash < price) return `Need $${price.toFixed(2)} available club cash.`;
  return '';
}
export const runningCostFactor = (g: Game): number => ownsOffice(g, 'headquarters') ? 1 - g.config.officeEffects.headquarters : 1;
export const officeDiscount = (g: Game, key: OfficeKey, effect: keyof Game['config']['officeEffects']): number =>
  ownsOffice(g, key) ? 1 - g.config.officeEffects[effect] : 1;
export const officeBoost = (g: Game, key: OfficeKey, effect: keyof Game['config']['officeEffects']): number =>
  ownsOffice(g, key) ? 1 + g.config.officeEffects[effect] : 1;
