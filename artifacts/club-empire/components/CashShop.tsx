import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Text, View } from 'react-native';
import Constants from 'expo-constants';
import type { PurchasesPackage } from 'react-native-purchases';
import { isAppleSandboxRuntime } from '@workspace/apple-store-environment';
import {
  CASH_SHOP_PACKS,
  findCashShopPack,
  TEST_AD_CREDIT_ID,
} from '@workspace/api-zod';
import { Btn, Card, F, Muted } from '@/components/ui';
import { SponsorMessage } from '@/components/SponsorMessage';
import { rememberAdFree, setAdState } from '@/components/adState';
import {
  AD_FREE_ENTITLEMENT_ID,
  cashPurchasesEnabled,
  findCashShopPackage,
  findAdFreePackage,
  REVENUECAT_OFFERING_ID,
  type RevenueCatStoreMode,
} from '@/components/revenueCatProducts';
import {
  getShopSession,
  syncVerifiedCredits,
  type ShopSession,
} from '@/components/shopApi';
import { money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';

type ShopStatus = 'loading' | 'ready' | 'unavailable' | 'error';
type CurrentOffering = { identifier: string; availablePackages: PurchasesPackage[] };
type PendingPurchase =
  | { kind: 'cash'; packId: string; price: string; cash: number; name: string }
  | { kind: 'ad_removal'; price: string; name: string }
  | null;
let configuredAppUserId: string | null = null;
let configuredApiKey: string | null = null;

const testApiKey = process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY;
const iosApiKey = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
const isExpoGo = Constants.appOwnership === 'expo';
const appleSandboxEnabled = process.env.EXPO_PUBLIC_ENABLE_APPLE_SANDBOX === 'true';
const appleLivePurchasesEnabled = process.env.EXPO_PUBLIC_ENABLE_APPLE_LIVE_PURCHASES === 'true';

export function CashShop() {
  const c = useColors();
  const { applyVerifiedShopCredit } = useGame();
  const [status, setStatus] = useState<ShopStatus>('loading');
  const [storeMode, setStoreMode] = useState<RevenueCatStoreMode | 'loading'>('loading');
  const [storeModeReason, setStoreModeReason] = useState<string | null>(null);
  const [session, setSession] = useState<ShopSession | null>(null);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [hasAdFree, setHasAdFree] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [pendingVerification, setPendingVerification] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);
  const useAppleStore = storeMode === 'apple_sandbox' || storeMode === 'apple_live';
  const useAppleSandbox = storeMode === 'apple_sandbox';
  const storeName =
    storeMode === 'apple_sandbox'
      ? 'Apple Sandbox'
      : storeMode === 'apple_live'
        ? 'App Store'
        : 'Test Store';

  const syncCredits = useCallback(async (identity: ShopSession) => {
    const applied = await syncVerifiedCredits(
      identity,
      applyVerifiedShopCredit,
      (productId) => productId === TEST_AD_CREDIT_ID || !!findCashShopPack(productId),
    );
    return applied.length;
  }, [applyVerifiedShopCredit]);

  // Share ad-free status and purchase activity so ads never interrupt a purchase.
  useEffect(() => {
    if (hasAdFree !== null) void rememberAdFree(hasAdFree);
  }, [hasAdFree]);
  useEffect(() => {
    setAdState({ purchaseInProgress: !!pendingPurchase || isPurchasing || isRestoring });
    return () => setAdState({ purchaseInProgress: false });
  }, [pendingPurchase, isPurchasing, isRestoring]);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      if (Platform.OS !== 'ios') {
        setStoreMode('disabled');
        setStoreModeReason('Purchases are available only on iOS.');
        setStatus('unavailable');
        return;
      }

      let selectedMode: RevenueCatStoreMode = 'disabled';
      if (appleSandboxEnabled && !isExpoGo && iosApiKey) {
        try {
          if (await isAppleSandboxRuntime()) selectedMode = 'apple_sandbox';
        } catch {
          // Unknown native receipt environments fail closed.
        }
      }
      if (selectedMode === 'disabled' && appleLivePurchasesEnabled && iosApiKey) {
        selectedMode = 'apple_live';
      } else if (selectedMode === 'disabled' && __DEV__ && testApiKey) {
        selectedMode = 'test_store';
      }

      const storeApiKey =
        selectedMode === 'test_store' ? testApiKey : selectedMode === 'disabled' ? undefined : iosApiKey;
      setStoreMode(selectedMode);
      if (selectedMode === 'disabled' || !storeApiKey) {
        setStoreModeReason(
          isExpoGo
            ? 'Apple sandbox purchases require a native iOS test build.'
            : appleSandboxEnabled && !appleLivePurchasesEnabled
              ? 'This build did not verify an Apple sandbox receipt. Purchases stay off to prevent live charges.'
              : 'Apple App Store purchases remain disabled until live purchases are explicitly approved.',
        );
        setStatus('unavailable');
        return;
      }

      try {
        const identity = await getShopSession();
        if (cancelled) return;
        setSession(identity);
        const { default: Purchases } = await import('react-native-purchases');

        if (configuredApiKey !== storeApiKey) {
          Purchases.configure({ apiKey: storeApiKey, appUserID: identity.appUserId });
          configuredApiKey = storeApiKey;
          configuredAppUserId = identity.appUserId;
        } else if (configuredAppUserId !== identity.appUserId) {
          await Purchases.logIn(identity.appUserId);
          configuredAppUserId = identity.appUserId;
        }

        const [offerings, customerInfo] = await Promise.all([
          Purchases.getOfferings(),
          Purchases.getCustomerInfo(),
        ]);
        const current = offerings.current as CurrentOffering | null;
        if (cancelled) return;
        if (current && current.identifier !== REVENUECAT_OFFERING_ID) {
          throw new Error(`RevenueCat returned "${current.identifier}" instead of the configured ${REVENUECAT_OFFERING_ID} offering.`);
        }
        setPackages(current?.availablePackages ?? []);
        setHasAdFree(Boolean(customerInfo.entitlements.active[AD_FREE_ENTITLEMENT_ID]));
        setStatus('ready');
        try {
          await syncCredits(identity);
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : 'A pending receipt could not be checked yet.');
        }
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'The shop is temporarily unavailable.');
        setStatus('error');
      }
    }
    void initialize();
    return () => { cancelled = true; };
  }, [syncCredits]);

  const purchase = async () => {
    const request = pendingPurchase;
    if (!request) return;
    const selected =
      request.kind === 'cash'
        ? (() => {
            const pack = CASH_SHOP_PACKS.find((item) => item.identifier === request.packId);
            return pack ? findCashShopPackage(packages, pack.key, useAppleStore) : undefined;
          })()
        : findAdFreePackage(packages, useAppleStore);
    if (!selected || !session) return;
    setPendingPurchase(null);
    setIsPurchasing(true);
    setError(null);
    setPendingVerification(false);
    try {
      const { default: Purchases } = await import('react-native-purchases');
      const { customerInfo } = await Purchases.purchasePackage(selected);
      if (request.kind === 'ad_removal') {
        const active = Boolean(customerInfo.entitlements.active[AD_FREE_ENTITLEMENT_ID]);
        setHasAdFree(active);
        if (!active) setError('The ad-removal purchase is not verified yet. Ads remain available.');
        return;
      }
      let credited = 0;
      for (let attempt = 0; attempt < 12 && credited === 0; attempt++) {
        credited = await syncCredits(session);
        if (!credited && attempt < 11) await new Promise((resolve) => setTimeout(resolve, 1_000));
      }
      if (credited === 0) setPendingVerification(true);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'The purchase could not be completed.';
      if (!/cancel/i.test(message)) setError(message);
    } finally {
      setIsPurchasing(false);
    }
  };

  const restorePurchases = async () => {
    if (status !== 'ready' || isRestoring || isPurchasing) return;
    setIsRestoring(true);
    setRestoreMessage(null);
    setError(null);
    try {
      const { default: Purchases } = await import('react-native-purchases');
      const customerInfo = await Purchases.restorePurchases();
      const active = Boolean(customerInfo.entitlements.active[AD_FREE_ENTITLEMENT_ID]);
      setHasAdFree(active);
      setRestoreMessage(
        active
          ? 'Ad removal has been restored.'
          : 'No ad-removal purchase was found for this store account.',
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Purchases could not be restored.');
    } finally {
      setIsRestoring(false);
    }
  };

  const requestSync = async () => {
    if (!session || syncing) return;
    setSyncing(true);
    setError(null);
    try {
      const count = await syncCredits(session);
      setPendingVerification(count === 0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Secure receipt sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const adRemovalPackage = findAdFreePackage(packages, useAppleStore);
  const adRemovalPrice = adRemovalPackage?.product.priceString;
  const canBuyCashPacks = cashPurchasesEnabled(
    storeMode === 'loading' ? 'disabled' : storeMode,
  );

  if (Platform.OS !== 'ios') {
    return (
      <Card title="Club investments">
        <Muted>Optional purchases and rewarded ads are being tested on iOS first. Android purchases are not enabled.</Muted>
      </Card>
    );
  }

  if (storeMode === 'loading') {
    return (
      <>
        <Card title="Club investments">
          <Muted>Checking the purchase environment…</Muted>
        </Card>
        <Card title="Sponsor message" kicker="Optional"><SponsorMessage /></Card>
      </>
    );
  }

  if (storeMode === 'disabled') {
    return (
      <>
        <Card title="Club investments">
          <Muted>{storeModeReason ?? 'Purchases are unavailable in this build.'}</Muted>
        </Card>
        <Card title="Sponsor message" kicker="Optional">
          <SponsorMessage />
        </Card>
      </>
    );
  }

  return (
    <>
      <Card title="Club investments" kicker={`Optional · ${storeName}`}>
        <Muted>
          A small head start, never a shortcut to success. Every facility, league goal and milestone remains available through free play.
        </Muted>
        <Muted>Each pack is a one-time purchase. No subscription is required, and you can play without buying anything.</Muted>
        <View style={{ gap: 9 }}>
          {CASH_SHOP_PACKS.map((pack) => {
            const available = findCashShopPackage(packages, pack.key, useAppleStore);
            const price = available?.product.priceString;
            return (
              <View
                key={pack.identifier}
                testID={`cash-pack-${pack.key}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingVertical: 9,
                  borderBottomWidth: 1,
                  borderColor: c.border,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: F.s, fontSize: 14, color: c.foreground }}>{pack.name}</Text>
                  <Muted>
                    {useAppleStore
                      ? 'Reward quote pending final balance'
                      : `${money(pack.cash)} club cash`}
                  </Muted>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 5 }}>
                  <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>
                    {price ?? 'Price unavailable'}
                  </Text>
                  <Btn
                    small
                    testID={`buy-cash-${pack.key}`}
                    kind="ghost"
                    label={isPurchasing ? 'Working…' : canBuyCashPacks ? 'Review' : 'Paused'}
                    disabled={status !== 'ready' || !available || isPurchasing || !canBuyCashPacks}
                    reason={
                      !canBuyCashPacks
                        ? 'Apple cash packs are paused until the dynamic reward is finalized'
                        : status !== 'ready'
                          ? `${storeName} is loading`
                          : 'This pack is not available in the store'
                    }
                    onPress={() => {
                      if (available && price) {
                        setPendingPurchase({ kind: 'cash', packId: pack.identifier, price, cash: pack.cash, name: pack.name });
                      }
                    }}
                  />
                </View>
              </View>
            );
          })}
        </View>
        {!canBuyCashPacks && (
          <Muted>Apple sandbox cash packs remain paused while the dynamic reward amounts and locked-quote receipt flow are finalized. The five RevenueCat products and packages are unchanged.</Muted>
        )}
        <Muted>
          {useAppleSandbox
            ? 'Apple sandbox prices come directly from the localized iOS store listing.'
            : 'Test Store prices come directly from RevenueCat. Final iOS prices will use Apple’s localized store listing.'}
        </Muted>
        {!useAppleStore && (
          <Muted>
            {isExpoGo
              ? 'Apple sandbox purchases require a native iOS test build; Expo Go can only preview the shop.'
              : 'Apple product prices appear after the Apple sandbox environment is selected.'}
          </Muted>
        )}
        <Muted>
          {useAppleSandbox
            ? 'Apple sandbox transactions do not charge real money.'
            : 'Test Store purchases are simulated and never charge real money.'}
        </Muted>
        {status === 'loading' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ActivityIndicator color={c.primary} />
            <Muted>Connecting to {storeName}…</Muted>
          </View>
        )}
        {status === 'error' && error && <Muted>{error}</Muted>}
        {pendingVerification && (
          <View style={{ gap: 6 }}>
            <Muted>The store returned the purchase; its signed server receipt is still being checked.</Muted>
            <Btn
              small
              kind="ghost"
              label={syncing ? 'Checking…' : 'Check secure receipt'}
              disabled={syncing || !session}
              onPress={() => { void requestSync(); }}
            />
          </View>
        )}
        {error && status === 'ready' && <Muted>{error}</Muted>}
      </Card>

      <Card title="Remove optional ads" kicker="One-time · optional">
        <Muted>The displayed amount is the localized store price. This is a one-time purchase, never a subscription.</Muted>
        {hasAdFree ? (
          <Muted>Ad removal is active. Your club can still progress fully through free play.</Muted>
        ) : (
          <>
            <Muted>Removes the ads shown after every second senior match. Sponsor messages are then collected without watching an ad. No club cash, facilities or sporting progress are included.</Muted>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Text style={{ fontFamily: F.b, fontSize: 14, color: c.foreground }}>
                {adRemovalPrice ?? 'Price unavailable'}
              </Text>
              <Btn
                small
                testID="review-ad-removal"
                kind="ghost"
                label="Review"
                disabled={status !== 'ready' || !adRemovalPackage || !adRemovalPrice || isPurchasing}
                reason="Ad removal is not available in this store yet"
                onPress={() => {
                  if (adRemovalPrice) {
                    setPendingPurchase({ kind: 'ad_removal', price: adRemovalPrice, name: 'Remove optional ads' });
                  }
                }}
              />
            </View>
          </>
        )}
        <Btn
          small
          testID="restore-purchases"
          kind="ghost"
          label={isRestoring ? 'Restoring…' : 'Restore purchases'}
          disabled={status !== 'ready' || isRestoring || isPurchasing}
          reason="The store is still connecting"
          onPress={() => { void restorePurchases(); }}
        />
        <Muted>Restore applies to ad removal, a non-consumable purchase. Club cash packs cannot be restored.</Muted>
        {restoreMessage && <Muted>{restoreMessage}</Muted>}
      </Card>

      <Card title="Sponsor message" kicker="Optional">
        {status === 'loading' ? (
          <Muted>Checking ad removal before the sponsor message is offered…</Muted>
        ) : (
          // When the store is unreachable, the last verified ad-free status is used.
          <SponsorMessage adFree={status === 'ready' ? hasAdFree === true : undefined} />
        )}
      </Card>

      <Modal
        visible={!!pendingPurchase}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingPurchase(null)}
      >
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#101B2BCC' }}>
          <View style={{ backgroundColor: c.card, borderRadius: c.radius + 4, padding: 18, gap: 12 }}>
            <Text style={{ fontFamily: F.b, fontSize: 20, color: c.foreground }}>
              {storeMode === 'apple_live' ? 'Confirm purchase' : 'Confirm sandbox purchase'}
            </Text>
            <Text style={{ fontFamily: F.m, fontSize: 15, lineHeight: 22, color: c.foreground }}>
              {pendingPurchase?.kind === 'cash'
                ? `${pendingPurchase.name} · ${money(pendingPurchase.cash)} club cash`
                : pendingPurchase?.name}
            </Text>
            <Text style={{ fontFamily: F.s, fontSize: 17, color: c.primary }}>
              {storeName} price: {pendingPurchase?.price}
            </Text>
            <Muted>
              {storeMode === 'apple_live'
                ? 'This Apple App Store purchase uses live billing.'
                : storeMode === 'apple_sandbox'
                  ? 'Apple sandbox transaction. It will not charge real money.'
                  : 'Simulated Test Store transaction. It will not charge real money.'}
            </Muted>
            <Btn
              testID="confirm-sandbox-purchase"
              kind="primary"
              label={isPurchasing ? 'Processing…' : `${storeMode === 'apple_live' ? 'Confirm purchase' : 'Confirm test purchase'} · ${pendingPurchase?.price ?? ''}`}
              disabled={isPurchasing || !pendingPurchase}
              onPress={() => { void purchase(); }}
            />
            <Btn
              kind="ghost"
              label="Cancel"
              disabled={isPurchasing}
              onPress={() => setPendingPurchase(null)}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}
