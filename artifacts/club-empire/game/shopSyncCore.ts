import type { ShopLedgerKind } from './shopCredit';

/**
 * Platform-free core of the shop ledger sync (credits, refund clawbacks and
 * restorations). The React Native wiring lives in components/shopApi.ts and
 * components/ShopSync.tsx; this file is checked by game/shopSync.check.ts.
 */

export type ShopRequest = <T>(path: string, body?: unknown) => Promise<T>;

export type ShopCredit = { transactionId: string; productId: string; cashAmount: number };
export type ShopAdjustment = {
  adjustmentId: string;
  kind: 'clawback' | 'restore';
  transactionId: string;
  productId: string;
  cashAmount: number;
};
export type ShopAdFreeSignal = 'revoked' | 'entitled' | 'none';

export type ShopLedgerApply = (
  id: string,
  productId: string,
  cashAmount: number,
  kind: ShopLedgerKind,
) => Promise<boolean>;

/** Pulls verified credits, applies and saves each, then acknowledges the saved ones. */
export async function syncCreditsCore(
  request: ShopRequest,
  apply: ShopLedgerApply,
  isKnownProduct: (productId: string) => boolean,
): Promise<string[]> {
  const response = await request<{ credits?: ShopCredit[] }>('/credits');
  const acknowledged: string[] = [];
  const applied: string[] = [];
  for (const credit of response?.credits ?? []) {
    if (typeof credit?.transactionId !== 'string' || !isKnownProduct(credit.productId)) continue;
    if (!Number.isSafeInteger(credit.cashAmount) || credit.cashAmount < 1) continue;
    if (await apply(credit.transactionId, credit.productId, credit.cashAmount, 'credit')) {
      acknowledged.push(credit.transactionId);
      applied.push(credit.productId);
    }
  }
  if (acknowledged.length) await request('/credits/ack', { transactionIds: acknowledged });
  return applied;
}

/**
 * Pulls pending refund adjustments in server order, applies and saves each,
 * then acknowledges them. A clawback is acknowledged with the amount the
 * saved game actually removed (read back from the persisted save, so a
 * reload before the acknowledgement reports the same amount); when that
 * cannot be read the acknowledgement waits for the next sync.
 */
export async function syncAdjustmentsCore(
  request: ShopRequest,
  apply: ShopLedgerApply,
  readSavedClawback: (clawbackId: string) => Promise<number | null>,
): Promise<{ applied: number; adFree: ShopAdFreeSignal }> {
  const response = await request<{
    adjustments?: ShopAdjustment[];
    adFreeRevoked?: boolean;
    adFreeEntitled?: boolean;
  }>('/adjustments');
  const acknowledged: { adjustmentId: string; appliedAmount: number }[] = [];
  for (const adjustment of response?.adjustments ?? []) {
    if (typeof adjustment?.adjustmentId !== 'string' || typeof adjustment.productId !== 'string') continue;
    if (adjustment.kind !== 'clawback' && adjustment.kind !== 'restore') continue;
    if (!Number.isSafeInteger(adjustment.cashAmount) || adjustment.cashAmount < 1) continue;
    // Stop at the first failure: later entries may depend on this one's order.
    if (!(await apply(adjustment.adjustmentId, adjustment.productId, adjustment.cashAmount, adjustment.kind))) break;
    if (adjustment.kind === 'clawback') {
      const removed = await readSavedClawback(adjustment.adjustmentId);
      if (removed === null) break;
      acknowledged.push({ adjustmentId: adjustment.adjustmentId, appliedAmount: removed });
    } else {
      acknowledged.push({ adjustmentId: adjustment.adjustmentId, appliedAmount: adjustment.cashAmount });
    }
  }
  if (acknowledged.length) await request('/adjustments/ack', { adjustments: acknowledged });
  return {
    applied: acknowledged.length,
    adFree: response?.adFreeRevoked === true ? 'revoked' : response?.adFreeEntitled === true ? 'entitled' : 'none',
  };
}

/** Reads the amount a clawback removed from a raw persisted save (JSON). */
export function clawbackAmountFromSaveJson(raw: string | null, clawbackId: string): number | null {
  if (!raw || !/^refund_[0-9a-f]{40}$/.test(clawbackId)) return null;
  const match = new RegExp(`"${clawbackId}=(\\d{1,10})"`).exec(raw);
  return match ? Number(match[1]) : null;
}

/**
 * Remove Ads from server signals: a verified refund revokes the remembered
 * status; a verified purchase/reinstatement restores it only when it was this
 * signal that revoked it (RevenueCat CustomerInfo stays authoritative in the
 * shop, so the server never grants ad-free on its own otherwise).
 */
export function adFreeAfterServerSignal(
  remembered: boolean,
  revokedByServer: boolean,
  signal: ShopAdFreeSignal,
): { adFree: boolean; revokedByServer: boolean } {
  if (signal === 'revoked') return { adFree: false, revokedByServer: remembered || revokedByServer };
  if (signal === 'entitled' && revokedByServer) return { adFree: true, revokedByServer: false };
  return { adFree: remembered, revokedByServer };
}

export const SHOP_SYNC_INTERVAL_MS = 12 * 60 * 1000;
export const SHOP_SYNC_JITTER_MS = 3 * 60 * 1000;
export const SHOP_SYNC_MAX_BACKOFF_MS = 60 * 60 * 1000;
/** Shortest gap between two automatic syncs (app start/resume bursts). */
export const SHOP_SYNC_MIN_GAP_MS = 30 * 1000;

/** Next periodic sync delay: 12 min ± 3 min jitter, doubled per consecutive failure up to 60 min. */
export function nextShopSyncDelayMs(consecutiveFailures: number, random: () => number = Math.random) {
  const base = Math.min(
    SHOP_SYNC_MAX_BACKOFF_MS,
    SHOP_SYNC_INTERVAL_MS * 2 ** Math.max(0, Math.min(consecutiveFailures, 8)),
  );
  const jitter = (random() * 2 - 1) * SHOP_SYNC_JITTER_MS;
  return Math.max(SHOP_SYNC_MIN_GAP_MS, Math.min(SHOP_SYNC_MAX_BACKOFF_MS, Math.round(base + jitter)));
}

/** Runs one sync at a time; concurrent callers share the running one. */
export function createExclusiveRunner<T>(run: () => Promise<T>) {
  let inFlight: Promise<T> | null = null;
  return () => {
    if (!inFlight) inFlight = run().finally(() => { inFlight = null; });
    return inFlight;
  };
}
