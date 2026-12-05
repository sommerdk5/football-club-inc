// WP16-lite: direct row actions and combined (multi-select) actions on the EXISTING engine
// actions (A-UX-01..04, A-UX-10..12, A-UX-24, A-UX-30/31). Pure: availability and reasons come
// from running the existing `act` on a copy, amounts from the WP04 providers. No engine change.

import { act, atCap, canPromote, upgradeCost, type Game, type Player } from '../engine';
import { promoteSuggestion, saleValue, wagePerMin } from '../contracts/providers';
import { formatMoney } from '../money';
import { applyActions, consequence, type Consequence, type SquadAction } from './queue';

export type ActionKind = 'train' | 'sell' | 'promote';
export type DirectAction = {
  kind: ActionKind;
  label: string;
  /** The existing engine actions this button sends (or stages). */
  actions: SquadAction[];
  available: boolean;
  /** Why it is disabled (A-UX-31), from the engine's own message. */
  reason: string | null;
  /** Δcash / Δwage / Δcapacity if performed now. */
  consequence: Consequence | null;
  /** Sell: needs a second tap (A-UX-01 "Sell 2 taps"); the amount is shown before it (A-UX-10). */
  confirm: string | null;
};

function evaluate(g: Game, kind: ActionKind, label: string, actions: SquadAction[], confirm: string | null = null): DirectAction {
  const r = applyActions(g, actions);
  const available = actions.length > 0 && r.failed < actions.length;
  return {
    kind, label, actions, available,
    reason: available ? null : (actions.length ? act(g, actions[0]).message || 'Not available.' : 'Nothing selected.'),
    consequence: available ? consequence(g, r.game) : null,
    confirm: available ? confirm : null,
  };
}

const sellText = (g: Game, ps: readonly Player[]) => {
  const value = ps.reduce((n, p) => n + saleValue(g, p), 0);
  return ps.length === 1
    ? (value > 0 ? `Sell ${ps[0].name} for ${formatMoney(value)}?` : `Release ${ps[0].name}? Juniors have no transfer value.`)
    : `Sell ${ps.length} players for ${formatMoney(value)} in total?`;
};

/** Train / Sell / Promote ("Move up") for one player row. */
export function rowActions(g: Game, p: Player): DirectAction[] {
  return [
    evaluate(g, 'train', `Train · ${formatMoney(upgradeCost(g, p))}`, [{ type: 'upgrade', ids: [p.id], amount: 1 }]),
    evaluate(g, 'sell', p.department === 4 ? `Sell · ${formatMoney(saleValue(g, p))}` : 'Release', [{ type: 'sell', id: p.id }], sellText(g, [p])),
    evaluate(g, 'promote', 'Move up', [{ type: 'promote', ids: [p.id] }]),
  ];
}

/** One combined action for the selected players (A-UX-24). Sell = one sell per player, in id
 *  order (the engine has no batch sell); train and promote use the engine's own batch actions. */
export function selectionActions(g: Game, ids: readonly number[]): DirectAction[] {
  const sel = g.players.filter(p => ids.includes(p.id)).sort((a, b) => a.id - b.id);
  const list = sel.map(p => p.id);
  return [
    evaluate(g, 'train', `Train ${sel.length} · 1 level`, list.length ? [{ type: 'upgrade', ids: list, amount: 1 }] : []),
    evaluate(g, 'sell', `Sell ${sel.length}`, sel.map(p => ({ type: 'sell', id: p.id }) as SquadAction), sel.length ? sellText(g, sel) : null),
    evaluate(g, 'promote', `Move up ${sel.length}`, list.length ? [{ type: 'promote', ids: list }] : []),
  ];
}

/** "Promote best" (A-UX-12): the provider's suggestion with its explanation. */
export function promoteBest(g: Game, department: number): { ids: number[]; explanation: string; action: DirectAction } {
  const s = promoteSuggestion(g, department);
  const ids = [...s.playerIds];
  return { ids, explanation: s.explanation, action: evaluate(g, 'promote', `Promote best (${ids.length})`, ids.length ? [{ type: 'promote', ids }] : []) };
}

/** A-UX-11: level (default), wage, sale value; ties by id so the order is stable. */
export type SquadSort = 'level' | 'wage' | 'saleValue';
export const SQUAD_SORTS: readonly SquadSort[] = ['level', 'wage', 'saleValue'];
export function sortPlayers(g: Game, players: readonly Player[], by: SquadSort = 'level'): Player[] {
  const key = (p: Player) => (by === 'level' ? p.level : by === 'wage' ? wagePerMin(g, p) : saleValue(g, p));
  return [...players].sort((a, b) => key(b) - key(a) || b.level - a.level || a.id - b.id);
}

/** Row status chips from RC data only (A-UX-04). */
export const rowStatus = (g: Game, p: Player) => ({ atLimit: atCap(g, p), canMoveUp: canPromote(g, p) });
