import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Text, View } from 'react-native';
import Constants from 'expo-constants';
import type { PurchasesPackage } from 'react-native-purchases';
import { getAppleStoreEnvironment } from '@workspace/apple-store-environment';
import {
  CASH_SHOP_PACKS,
  calculateCashShopReward,
  findCashShopPack,
  TEST_AD_CREDIT_ID,
} from '@workspace/api-zod';
import { Btn, Card, F, Muted } from '@/components/ui';
import { SurfaceStatusBar } from '@/components/SurfaceStatusBar';
import { SponsorMessage } from '@/components/SponsorMessage';
import { rememberAdFree, setAdState } from '@/components/adState';
import {
  AD_FREE_ENTITLEMENT_ID,
  cashPurchasesEnabled,
  findCashShopPackage,
  findAdFreePackage,
  localizedStorePrice,
  REVENUECAT_OFFERING_ID,
  selectApplePurchaseMode,
  type RevenueCatStoreMode,
} from '@/components/revenueCatProducts';
import {
  getVerifiedShopSession,
  createCashShopQuote,
  cancelCashShopQuote,
  getPendingCashShopAttempts,
  getShopPurchaseStatus,
  resetCashShopQuoteAttempt,
  verifyCashShopQuote,
  syncShopAdjustments,
  syncVerifiedCredits,
  type ShopSession,
} from '@/components/shopApi';
import type { ShopStoreEnvironment } from '@/game/shopSessionCore';
import { useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { cashShopReferenceRate } from '@/game/engine';
import { packIncomeEstimate } from '@/game/shop/incomeEstimate';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { playerShopText } from '@/components/shopErrorText';
import { ShopPackCard, ShopSectionHeader, ShopTermsSection } from '@/components/ShopCards';
import { BEST_VALUE_NOTE, SHOP_ICON } from '@/components/shopCardsModel';
import { bestValuePackId } from '@/game/shop/bestValue';

type ShopStatus = 'loading' | 'ready' | 'unavailable' | 'error';
type CurrentOffering = { identifier: string; availablePackages: PurchasesPackage[] };
type PendingPurchase =
  | { kind: 'cash'; packId: string; price: string; cashAmount: number; quoteId: string; name: string }
  | { kind: 'ad_removal'; price: string; name: string }
  | null;
let configuredAppUserId: string | null = null;
let configuredApiKey: string | null = null;

function formatExactClubCash(amount: number) {
  return `$${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount)}`;
}
const testApiKey = process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY;
const iosApiKey = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
const isExpoGo = Constants.appOwnership === 'expo';
// Sandbox (TestFlight / App Review) purchases are on by default in every build,
// so Apple reviews the same binary that is released (F-01). They can never
// reach a production wallet: the server binds each wallet to the verified
// store environment of its first purchase. A build can still opt out with
// EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=false, and the owner can pause the whole
// test economy server-side (SANDBOX_TEST_ECONOMY=off -> sandboxTestEconomy false).
const appleSandboxEnabled = process.env.EXPO_PUBLIC_ENABLE_APPLE_SANDBOX !== 'false';

export function CashShop() {
  const c = useColors();
  const { game, applyVerifiedShopCredit } = useGame();
  // Display only (A-NAV-12, shop-income-entry.md): the confirmed quote before purchase stays binding.
  const minutesOn = useFeatureFlag('shop.minutesOfIncome');
  const passiveText = useFeatureFlag('shop.passiveIncomeText');
  // Review 2.0.0 D4 (shop.playerMessages): messages without developer terms. OFF = RC text.
  const playerMessages = useFeatureFlag('shop.playerMessages');
  const shown = (text: string) => playerShopText(text, playerMessages);
  // Round 3 F5 (shop.cardsV2): product cards, best-value badge, terms in one expandable section.
  // Layout only: the same Btn elements, handlers and price strings as OFF. OFF = RC layout.
  const cardsV2 = useFeatureFlag('shop.cardsV2');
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
  const [pendingQuoteProductIds, setPendingQuoteProductIds] = useState<string[]>([]);
  const [cashQuoteApiReady, setCashQuoteApiReady] = useState(false);
  const [quotingPackId, setQuotingPackId] = useState<string | null>(null);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);
  const [storeEnvironment, setStoreEnvironment] = useState<ShopStoreEnvironment>('production');
  const useAppleStore =
    storeMode === 'apple_sandbox' ||
    storeMode === 'apple_read_only' ||
    storeMode === 'apple_live';
  const useAppleSandbox = storeMode === 'apple_sandbox';
  const storeName =
    storeMode === 'apple_sandbox'
      ? 'Apple Sandbox'
      : storeMode === 'apple_live'
        ? 'App Store'
        : storeMode === 'apple_read_only'
          ? 'App Store'
        : 'Test Store';

  const syncCredits = useCallback(async (identity: ShopSession) => {
    const applied = await syncVerifiedCredits(
      identity,
      applyVerifiedShopCredit,
      (productId) => productId === TEST_AD_CREDIT_ID || !!findCashShopPack(productId),
    );
    try {
      // Refund clawbacks/restorations of claimed packs. Ad-free status here
      // stays with RevenueCat CustomerInfo, which drops refunded entitlements.
      await syncShopAdjustments(identity, applyVerifiedShopCredit);
    } catch {
      // Retried on the next sync; never blocks crediting.
    }
    try {
      const pending = await getPendingCashShopAttempts(identity);
      setCashQuoteApiReady(pending.cashPurchasesReady);
      setPendingQuoteProductIds([...new Set(pending.quotes.map((quote) => quote.productId))]);
      setPendingVerification(pending.quotes.length > 0);
      if (!pending.cashPurchasesReady) {
        setError('Cash purchases are paused until the RevenueCat webhook is secured.');
      }
      return {
        appliedProductIds: applied,
        pendingQuoteProductIds: pending.quotes.map((quote) => quote.productId),
      };
    } catch (cause) {
      setCashQuoteApiReady(false);
      setError(cause instanceof Error ? cause.message : 'The cash quote service is not available.');
      return { appliedProductIds: applied, pendingQuoteProductIds: null };
    }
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
      let appleEnvironment: 'sandbox' | 'production' | 'unknown' = 'unknown';
      let productionEnabled = false;
      let sandboxAllowed = false;
      let productionBlockedReason: string | null = null;
      if (!isExpoGo && iosApiKey) {
        try {
          appleEnvironment = await getAppleStoreEnvironment();
        } catch {
          appleEnvironment = 'unknown';
        }
      }

      if ((appleEnvironment === 'production' || appleEnvironment === 'sandbox') && iosApiKey) {
        try {
          const purchaseStatus = await getShopPurchaseStatus();
          productionEnabled =
            appleEnvironment === 'production' &&
            purchaseStatus.schemaReady &&
            purchaseStatus.webhookConfigured &&
            purchaseStatus.appleProductionPurchasesEnabled;
          productionBlockedReason = purchaseStatus.productionPurchasesBlockedReason ?? null;
          sandboxAllowed =
            appleEnvironment === 'sandbox' &&
            purchaseStatus.schemaReady &&
            purchaseStatus.sandboxTestEconomy !== false;
        } catch {
          // A server outage or missing production gate must never enable live purchases.
        }
      }
      selectedMode = selectApplePurchaseMode(
        appleEnvironment,
        appleSandboxEnabled && sandboxAllowed && !!iosApiKey && !isExpoGo,
        productionEnabled && !!iosApiKey && !isExpoGo,
      );
      if (selectedMode === 'disabled' && __DEV__ && testApiKey) {
        selectedMode = 'test_store';
      }

      const storeApiKey =
        selectedMode === 'test_store' ? testApiKey : selectedMode === 'disabled' ? undefined : iosApiKey;
      setStoreMode(selectedMode);
      if (selectedMode === 'disabled' || !storeApiKey) {
        setStoreModeReason(
          isExpoGo
            ? 'Apple sandbox purchases require a native iOS test build.'
          : appleEnvironment === 'production'
            ? productionBlockedReason === 'update_required'
              ? 'Please update Football Club Inc. from the App Store to make purchases.'
              : 'Apple production purchases remain paused until separately approved.'
            : appleSandboxEnabled
              ? 'This build did not verify an Apple sandbox receipt. Purchases stay off to prevent live charges.'
              : 'Apple App Store purchases remain disabled until live purchases are explicitly approved.',
        );
        setStatus('unavailable');
        return;
      }

      try {
        // Verified (401 -> replaced once) before RevenueCat is configured, so the
        // RevenueCat App User ID always matches the wallet the quotes lock to.
        const walletEnvironment: ShopStoreEnvironment =
          selectedMode === 'apple_live' || selectedMode === 'apple_read_only' ? 'production' : 'sandbox';
        const identity = await getVerifiedShopSession(walletEnvironment);
        if (cancelled) return;
        setStoreEnvironment(walletEnvironment);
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
        try {
          await syncCredits(identity);
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : 'A pending receipt could not be checked yet.');
        }
        setStatus('ready');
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
    setIsPurchasing(true);
    setError(null);
    setPendingVerification(false);
    let attemptMarked = false;
    let storeCallStarted = false;
    try {
      if (request.kind === 'cash') {
        const lockedQuote = await verifyCashShopQuote(session, request.quoteId, request.packId, storeEnvironment);
        attemptMarked = true;
        if (lockedQuote.cashAmount !== request.cashAmount) {
          throw new Error('The reward quote changed. Review the updated amount before purchasing.');
        }
        setPendingQuoteProductIds((current) => [...new Set([...current, request.packId])]);
        setPendingVerification(true);
      }
      setPendingPurchase(null);
      const { default: Purchases } = await import('react-native-purchases');
      storeCallStarted = true;
      const { customerInfo } = await Purchases.purchasePackage(selected);
      if (request.kind === 'ad_removal') {
        const active = Boolean(customerInfo.entitlements.active[AD_FREE_ENTITLEMENT_ID]);
        setHasAdFree(active);
        if (!active) setError('The ad-removal purchase is not verified yet. Ads remain available.');
        return;
      }
      let credited = false;
      let lastSync: Awaited<ReturnType<typeof syncCredits>> | null = null;
      for (let attempt = 0; attempt < 12 && !credited; attempt++) {
        lastSync = await syncCredits(session);
        credited = lastSync.appliedProductIds.includes(request.packId);
        if (!credited && attempt < 11) await new Promise((resolve) => setTimeout(resolve, 1_000));
      }
      setPendingVerification(
        !credited ||
        !lastSync ||
        lastSync.pendingQuoteProductIds === null ||
        lastSync.pendingQuoteProductIds.length > 0,
      );
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'The purchase could not be completed.';
      const cancelled = !!cause && typeof cause === 'object' &&
        'userCancelled' in cause && cause.userCancelled === true;
      if (request.kind === 'cash' && session && attemptMarked && (!storeCallStarted || cancelled)) {
        try {
          const reset = await resetCashShopQuoteAttempt(session, request.quoteId);
          if (reset) {
            setPendingQuoteProductIds((current) => current.filter((id) => id !== request.packId));
            setPendingVerification(false);
          }
        } catch {
          setPendingVerification(true);
          setError('The purchase result is still being checked. Do not retry until it is resolved.');
        }
      } else if (request.kind === 'cash' && storeCallStarted && !cancelled) {
        setPendingVerification(true);
      }
      if (!cancelled) setError(message);
      if (request.kind === 'cash') {
        // A lost verify response may have locked the server quote already.
        setPendingPurchase(null);
        try {
          await syncCredits(session);
        } catch {
          setCashQuoteApiReady(false);
          setPendingVerification(true);
        }
      }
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
      const result = await syncCredits(session);
      setPendingVerification(
        result.pendingQuoteProductIds === null ||
        result.pendingQuoteProductIds.length > 0,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Secure receipt sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const reviewCashPack = async (packId: string, price: string, name: string) => {
    if (!session || !game || quotingPackId) return;
    setQuotingPackId(packId);
    setError(null);
    try {
      const quote = await createCashShopQuote(
        session,
        packId,
        cashShopReferenceRate(game),
        storeEnvironment,
      );
      if (quote.attemptedAt) {
        setPendingQuoteProductIds((current) => [...new Set([...current, packId])]);
        setPendingVerification(true);
        setError('A previous purchase for this pack is still waiting for receipt verification.');
        return;
      }
      setPendingPurchase({
        kind: 'cash',
        packId,
        price,
        cashAmount: quote.cashAmount,
        quoteId: quote.quoteId,
        name,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'A locked reward quote could not be prepared.');
    } finally {
      setQuotingPackId(null);
    }
  };

  const closePurchaseReview = async () => {
    const request = pendingPurchase;
    if (!request || isPurchasing) return;
    if (request.kind === 'cash' && session) {
      setIsPurchasing(true);
      setError(null);
      try {
        await cancelCashShopQuote(session, request.quoteId);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'The unused reward quote could not be released.');
        setIsPurchasing(false);
        return;
      }
      setIsPurchasing(false);
    }
    setPendingPurchase(null);
  };

  const adRemovalPackage = findAdFreePackage(packages, useAppleStore);
  const adRemovalPrice = localizedStorePrice(adRemovalPackage?.product);
  const canBuyCashPacks = cashPurchasesEnabled(
    storeMode === 'loading' ? 'disabled' : storeMode,
  ) && cashQuoteApiReady;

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

  const confirmModal = (
      <Modal
        visible={!!pendingPurchase}
        transparent
        animationType="fade"
        onRequestClose={() => { void closePurchaseReview(); }}
      >
        <SurfaceStatusBar surface="dimmedModal" />
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#101B2BCC' }}>
          <View style={{ backgroundColor: c.card, borderRadius: c.radius + 4, padding: 18, gap: 12 }}>
            <Text style={{ fontFamily: F.b, fontSize: 20, color: c.foreground }}>
              {storeMode === 'apple_live' ? 'Confirm purchase' : 'Confirm sandbox purchase'}
            </Text>
            <Text style={{ fontFamily: F.m, fontSize: 15, lineHeight: 22, color: c.foreground }}>
              {pendingPurchase?.kind === 'cash'
                ? `${pendingPurchase.name} · ${formatExactClubCash(pendingPurchase.cashAmount)} club cash`
                : pendingPurchase?.name}
            </Text>
            <Text style={{ fontFamily: F.s, fontSize: 17, color: c.primary }}>
              {storeName} price: {pendingPurchase?.price}
            </Text>
            {error && <Muted>{shown(error)}</Muted>}
            <Muted>
              {storeMode === 'apple_live'
                ? 'This Apple App Store purchase uses live billing.'
                : storeMode === 'apple_sandbox'
                  ? 'Apple sandbox transaction. It will not charge real money.'
                  : 'Simulated Test Store transaction. It will not charge real money.'}
            </Muted>
            <Btn
              raw
              testID="confirm-sandbox-purchase"
              kind="primary"
              label={isPurchasing ? 'Processing…' : `${storeMode === 'apple_live' ? 'Confirm purchase' : 'Confirm test purchase'} · ${pendingPurchase?.price ?? ''}`}
              disabled={isPurchasing || !pendingPurchase}
              onPress={() => { void purchase(); }}
            />
            <Btn
              raw
              kind="ghost"
              label="Cancel"
              disabled={isPurchasing}
              onPress={() => { void closePurchaseReview(); }}
            />
          </View>
        </View>
      </Modal>
  );

  // F5 best value (shop.cardsV2): actual club cash per shown store price; no badge when unclear.
  const bestValueId = cardsV2 && game
    ? bestValuePackId(CASH_SHOP_PACKS.map((pack) => {
        const product = findCashShopPackage(packages, pack.key, useAppleStore)?.product;
        return {
          id: pack.identifier,
          cash: calculateCashShopReward(pack.identifier, cashShopReferenceRate(game))?.cashAmount,
          priceString: localizedStorePrice(product),
          price: product?.price,
          currencyCode: product?.currencyCode,
        };
      }))
    : null;

  // Each element exists once and is placed by the RC layout (OFF) or the card layout (ON).
  const headStartNote = (
        <Muted>
          A small head start, never a shortcut to success. Every facility, league goal and milestone remains available through free play.
        </Muted>
  );
  const oneTimeNote = <Muted>Each pack is a one-time purchase. No subscription is required, and you can play without buying anything.</Muted>;
  const readOnlyNote = storeMode === 'apple_read_only' && (
            <Muted>Live purchases are paused. Existing App Store purchases can still be restored.</Muted>
          );
  const packList = (
        <View style={{ gap: cardsV2 ? 10 : 9 }}>
          {CASH_SHOP_PACKS.map((pack) => {
            const available = findCashShopPackage(packages, pack.key, useAppleStore);
            const price = localizedStorePrice(available?.product);
            const quotePending = pendingQuoteProductIds.includes(pack.identifier);
            const est = minutesOn && game ? packIncomeEstimate(game, pack.identifier, { passive: passiveText }) : null;
            const reviewButton = (
                  <Btn
                    raw
                    small
                    testID={`buy-cash-${pack.key}`}
                    kind="ghost"
                    label={quotePending ? 'Checking receipt…' : quotingPackId === pack.identifier ? 'Quoting…' : isPurchasing ? 'Working…' : canBuyCashPacks ? 'Review' : 'Paused'}
                    disabled={status !== 'ready' || !available || !price || isPurchasing || !!quotingPackId || pendingVerification || quotePending || !canBuyCashPacks}
                    reason={shown(
                      !cashQuoteApiReady
                        ? 'The locked reward service is not ready'
                        : pendingVerification || quotePending
                          ? 'A previous cash purchase is still being verified; check its receipt before retrying'
                          : !canBuyCashPacks
                        ? 'Cash packs are limited to Test Store and Apple sandbox'
                        : status !== 'ready'
                          ? `${storeName} is loading`
                          : 'This pack is not available in the store',
                    )}
                    onPress={() => {
                      if (available && price) void reviewCashPack(pack.identifier, price, pack.name);
                    }}
                  />
            );
            if (cardsV2) {
              return (
                <ShopPackCard
                  key={pack.identifier}
                  packKey={pack.key}
                  name={pack.name}
                  price={price}
                  contents={est ? `${est.minutesText} · ${est.amountText}` : 'Income-based cash · exact reward shown before purchase'}
                  contentsA11y={est?.a11y}
                  bestValue={bestValueId === pack.identifier}
                  action={reviewButton}
                />
              );
            }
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
                  {est ? (
                    <View accessible accessibilityLabel={est.a11y} testID={`cash-pack-${pack.key}-income`}>
                      <Muted>{`${est.minutesText} · ${est.amountText}`}</Muted>
                    </View>
                  ) : (
                  <Muted>
                    Income-based cash · exact reward shown before purchase
                  </Muted>
                  )}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 5 }}>
                  <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>
                    {price ?? 'Price unavailable'}
                  </Text>
                  {reviewButton}
                </View>
              </View>
            );
          })}
        </View>
  );
  const pausedNote = !canBuyCashPacks && (
          <Muted>
            {shown(storeMode === 'apple_read_only'
              ? 'Live Apple purchases are paused; no purchase can be started from this build.'
              : cashQuoteApiReady
                ? 'Cash packs are available only in Test Store, Apple sandbox, or separately approved App Store mode.'
              : 'The locked quote service is unavailable; cash purchases stay paused.')}
          </Muted>
  );
  const priceSourceNote = (
        <Muted>
          {useAppleSandbox
            ? 'Apple sandbox prices come directly from the localized iOS store listing.'
            : useAppleStore
              ? 'App Store prices come directly from the localized iOS store listing.'
              : 'Test Store prices come directly from RevenueCat. Final iOS prices will use Apple’s localized store listing.'}
        </Muted>
  );
  const storeBuildNote = !useAppleStore && (
          <Muted>
            {isExpoGo
              ? 'Apple sandbox purchases require a native iOS test build; Expo Go can only preview the shop.'
              : 'Apple product prices appear after the Apple sandbox environment is selected.'}
          </Muted>
  );
  const billingNote = (
        <Muted>
          {useAppleSandbox
            ? 'Apple sandbox (test) transactions do not charge real money. Items bought here stay in this test shop wallet and are separate from App Store purchases.'
            : storeMode === 'apple_live'
              ? 'App Store transactions use live billing.'
              : storeMode === 'apple_read_only'
                ? 'Live billing is paused. Only Restore Purchases is available.'
                : 'Test Store purchases are simulated and never charge real money.'}
        </Muted>
  );
  const connectingLine = status === 'loading' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ActivityIndicator color={c.primary} />
            <Muted>Connecting to {storeName}…</Muted>
          </View>
  );
  const statusErrorLine = status === 'error' && error && <Muted>{shown(error)}</Muted>;
  const pendingLine = pendingVerification && (
          <View style={{ gap: 6 }}>
            <Muted>The purchase receipt is still being checked. Do not start another cash purchase until it resolves.</Muted>
            <Btn
              raw
              small
              kind="ghost"
              label={syncing ? 'Checking…' : 'Check secure receipt'}
              disabled={syncing || !session}
              onPress={() => { void requestSync(); }}
            />
          </View>
  );
  const readyErrorLine = error && status === 'ready' && <Muted>{shown(error)}</Muted>;

  const adStoreNote = <Muted>The displayed amount is the localized store price. This is a one-time purchase, never a subscription.</Muted>;
  const adActiveNote = <Muted>Ad removal is active. Your club can still progress fully through free play.</Muted>;
  const adDescription = <Muted>Removes the ads shown at natural breaks after every second club matchday. Sponsor messages are then collected without watching an ad. No club cash, facilities or sporting progress are included.</Muted>;
  const adReviewButton = (
              <Btn
                raw
                small
                testID="review-ad-removal"
                kind="ghost"
                label={storeMode === 'apple_read_only' ? 'Paused' : 'Review'}
                disabled={status !== 'ready' || storeMode === 'apple_read_only' || !adRemovalPackage || !adRemovalPrice || isPurchasing}
                reason="Ad removal is not available in this store yet"
                onPress={() => {
                  if (adRemovalPrice) {
                    setPendingPurchase({ kind: 'ad_removal', price: adRemovalPrice, name: 'Remove optional ads' });
                  }
                }}
              />
  );
  const restoreButton = (
        <Btn
          raw
          small
          testID="restore-purchases"
          kind="ghost"
          label={isRestoring ? 'Restoring…' : 'Restore purchases'}
          disabled={status !== 'ready' || isRestoring || isPurchasing}
          reason="The store is still connecting"
          onPress={() => { void restorePurchases(); }}
        />
  );
  const restoreNote = <Muted>Restore applies to ad removal, a non-consumable purchase. Club cash packs cannot be restored.</Muted>;
  const restoreLine = restoreMessage && <Muted>{restoreMessage}</Muted>;
  const sponsorBody = status === 'loading' ? (
          <Muted>Checking ad removal before the sponsor message is offered…</Muted>
        ) : (
          // When the store is unreachable, the last verified ad-free status is used.
          <SponsorMessage adFree={status === 'ready' ? hasAdFree === true : undefined} />
        );

  if (cardsV2) {
    return (
      <>
        <Card title="Club investments" kicker={`Optional · ${storeName}`}>
          {headStartNote}
          {readOnlyNote}
          {packList}
          {pausedNote}
          {connectingLine}
          {statusErrorLine}
          {pendingLine}
          {readyErrorLine}
          <ShopTermsSection>
            {oneTimeNote}
            {bestValueId && <Muted>{BEST_VALUE_NOTE}</Muted>}
            {priceSourceNote}
            {storeBuildNote}
            {billingNote}
            {adStoreNote}
            {restoreNote}
          </ShopTermsSection>
        </Card>

        <Card>
          <ShopSectionHeader icon={SHOP_ICON.removeAds} kicker="One-time · optional" title="Remove optional ads" />
          {hasAdFree ? adActiveNote : (
            <>
              {adDescription}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <Text testID="ad-removal-price" style={{ fontFamily: F.b, fontSize: 17, color: c.foreground }}>
                  {adRemovalPrice ?? 'Price unavailable'}
                </Text>
                {adReviewButton}
              </View>
            </>
          )}
          {restoreButton}
          {restoreLine}
        </Card>

        <Card>
          <ShopSectionHeader icon={SHOP_ICON.sponsor} kicker="Optional" title="Sponsor message" />
          {sponsorBody}
        </Card>
        {confirmModal}
      </>
    );
  }

  return (
    <>
      <Card title="Club investments" kicker={`Optional · ${storeName}`}>
        {headStartNote}
        {oneTimeNote}
          {readOnlyNote}
        {packList}
        {pausedNote}
        {priceSourceNote}
        {storeBuildNote}
        {billingNote}
        {connectingLine}
        {statusErrorLine}
        {pendingLine}
        {readyErrorLine}
      </Card>

      <Card title="Remove optional ads" kicker="One-time · optional">
        {adStoreNote}
        {hasAdFree ? (
          adActiveNote
        ) : (
          <>
            {adDescription}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Text style={{ fontFamily: F.b, fontSize: 14, color: c.foreground }}>
                {adRemovalPrice ?? 'Price unavailable'}
              </Text>
              {adReviewButton}
            </View>
          </>
        )}
        {restoreButton}
        {restoreNote}
        {restoreLine}
      </Card>

      <Card title="Sponsor message" kicker="Optional">
        {sponsorBody}
      </Card>
      {confirmModal}
    </>
  );
}
