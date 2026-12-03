import { useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { useGame } from '@/context/GameContext';
import { getAdState, rememberAdFree } from '@/components/adState';
import {
  allShopSessionManagers,
  shopSessionManager,
  syncShopAdjustments,
  syncVerifiedCredits,
} from '@/components/shopApi';
import { syncAllShopSessions } from '@/game/shopSessionCore';
import { findCashShopPack, TEST_AD_CREDIT_ID } from '@workspace/api-zod';
import {
  adFreeAfterServerSignal,
  createExclusiveRunner,
  nextShopSyncDelayMs,
  SHOP_SYNC_MIN_GAP_MS,
} from '@/game/shopSyncCore';

const AD_FREE_REVOKED_BY_SERVER_KEY = 'club-empire/ads/ad-free-revoked-by-server/v1';

/**
 * Background shop ledger sync: verified credits, refund clawbacks and
 * restorations, and the Remove Ads refund/reinstatement signal. Runs on app
 * start, when the app becomes active, and every ~12 minutes (jittered, backed
 * off after failures) during play. Only for players who already have a shop
 * session (it never creates one). Offline or server errors are silent and
 * simply retried later; the game never depends on it. Renders nothing.
 */
export function ShopSync() {
  const { status, applyVerifiedShopCredit } = useGame();
  const applyRef = useRef(applyVerifiedShopCredit);
  applyRef.current = applyVerifiedShopCredit;
  const ready = status === 'ready';

  useEffect(() => {
    if (!ready) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let failures = 0;
    let lastRunAt = 0;

    const syncOnce = createExclusiveRunner(async () => {
      const apply = (...args: Parameters<typeof applyVerifiedShopCredit>) => applyRef.current(...args);
      // Every slot of this API origin (production and sandbox store environment),
      // each with its current session plus retired ones (wallets the server
      // stopped recognising or bound to the other environment are still
      // drained, so paid credits are never lost).
      const active = await shopSessionManager();
      for (const manager of allShopSessionManagers()) {
        if (manager === active) continue;
        await syncAllShopSessions(manager, async (session) => {
          await syncVerifiedCredits(
            session,
            (id, productId, amount) => apply(id, productId, amount),
            (productId) => productId === TEST_AD_CREDIT_ID || !!findCashShopPack(productId),
          );
          await syncShopAdjustments(session, apply);
        }).catch(() => undefined);
      }
      await syncAllShopSessions(active, async (session, isCurrent) => {
        await syncVerifiedCredits(
          session,
          (id, productId, amount) => apply(id, productId, amount),
          (productId) => productId === TEST_AD_CREDIT_ID || !!findCashShopPack(productId),
        );
        const { adFree: signal } = await syncShopAdjustments(session, apply);
        // Remove Ads follows the RevenueCat identity, i.e. the current session of
        // the running build's store environment only.
        if (!isCurrent) return;
        const revokedByServer = (await AsyncStorage.getItem(AD_FREE_REVOKED_BY_SERVER_KEY)) === '1';
        const next = adFreeAfterServerSignal(getAdState().adFree, revokedByServer, signal);
        if (next.adFree !== getAdState().adFree) await rememberAdFree(next.adFree);
        if (next.revokedByServer !== revokedByServer) {
          await AsyncStorage.setItem(AD_FREE_REVOKED_BY_SERVER_KEY, next.revokedByServer ? '1' : '0');
        }
      });
    });

    const schedule = () => {
      if (stopped) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void run(); }, nextShopSyncDelayMs(failures));
    };
    const run = async (force = false) => {
      if (stopped) return;
      const now = Date.now();
      if (!force && now - lastRunAt < SHOP_SYNC_MIN_GAP_MS) return schedule();
      lastRunAt = now;
      try {
        await syncOnce();
        failures = 0;
      } catch (error) {
        failures += 1;
        if (__DEV__) console.warn('Shop sync skipped; retrying later.', error);
      }
      schedule();
    };

    void run(true);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void run();
      else if (timer) { clearTimeout(timer); timer = null; }
    });
    return () => {
      stopped = true;
      subscription.remove();
      if (timer) clearTimeout(timer);
    };
  }, [ready]);

  return null;
}
