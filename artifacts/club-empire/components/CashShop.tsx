import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Text, View } from 'react-native';
import Constants from 'expo-constants';
import type { PurchasesPackage } from 'react-native-purchases';
import {
  CASH_SHOP_PACKS,
  findCashShopPack,
  TEST_AD_CREDIT_ID,
} from '@workspace/api-zod';
import { Btn, Card, F, Muted } from '@/components/ui';
import { RewardedAdOffer } from '@/components/RewardedAdOffer';
import {
  getShopSession,
  shopRequest,
  type PendingShopCredit,
  type ShopSession,
} from '@/components/shopApi';
import { money, useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';

type ShopStatus = 'loading' | 'ready' | 'unavailable' | 'error';
type CurrentOffering = { availablePackages: PurchasesPackage[] };
type PendingPurchase = { packId: string; price: string; cash: number; name: string } | null;
let configuredAppUserId: string | null = null;

const testApiKey = process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY;
const iosSandboxApiKey = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
const isExpoGo = Constants.appOwnership === 'expo';
const storeApiKey = isExpoGo ? testApiKey : iosSandboxApiKey;
const storeName = isExpoGo ? 'Test Store' : 'Apple Sandbox';

export function CashShop() {
  const c = useColors();
  const { applyVerifiedShopCredit } = useGame();
  const [status, setStatus] = useState<ShopStatus>('loading');
  const [session, setSession] = useState<ShopSession | null>(null);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [pendingVerification, setPendingVerification] = useState(false);

  const syncCredits = useCallback(async (identity: ShopSession) => {
    const response = await shopRequest<{ credits: PendingShopCredit[] }>('/credits', identity);
    const acknowledged: string[] = [];
    for (const credit of response.credits ?? []) {
      const productId =
        credit.productId === TEST_AD_CREDIT_ID
          ? TEST_AD_CREDIT_ID
          : findCashShopPack(credit.productId)?.identifier;
      if (!productId) continue;
      const saved = await applyVerifiedShopCredit(credit.transactionId, productId);
      if (saved) acknowledged.push(credit.transactionId);
    }
    if (acknowledged.length) {
      await shopRequest('/credits/ack', identity, {
        method: 'POST',
        body: JSON.stringify({ transactionIds: acknowledged }),
      });
    }
    return acknowledged.length;
  }, [applyVerifiedShopCredit]);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      if (
        !__DEV__ ||
        !storeApiKey ||
        Platform.OS !== 'ios'
      ) {
        setStatus('unavailable');
        return;
      }
      try {
        const identity = await getShopSession();
        if (cancelled) return;
        setSession(identity);
        const { default: Purchases } = await import('react-native-purchases');

        if (configuredAppUserId !== identity.appUserId) {
          if (!configuredAppUserId) {
            Purchases.configure({ apiKey: storeApiKey, appUserID: identity.appUserId });
          } else {
            await Purchases.logIn(identity.appUserId);
          }
          configuredAppUserId = identity.appUserId;
        }

        const offerings = await Purchases.getOfferings();
        const current = offerings.current as CurrentOffering | null;
        if (cancelled) return;
        setPackages(current?.availablePackages ?? []);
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
    const selected = pendingPurchase && packages.find((pkg) => pkg.product.identifier === pendingPurchase.packId);
    if (!selected || !session) return;
    setPendingPurchase(null);
    setIsPurchasing(true);
    setError(null);
    setPendingVerification(false);
    try {
      const { default: Purchases } = await import('react-native-purchases');
      await Purchases.purchasePackage(selected);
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

  if (Platform.OS !== 'ios') {
    return (
      <Card title="Club investments">
        <Muted>Optional cash packs are being tested on iOS first. Android purchases are not enabled.</Muted>
      </Card>
    );
  }

  if (!__DEV__ || !storeApiKey) {
    return (
      <Card title="Club investments">
        <Muted>
          Purchases are disabled outside development. No real payments are enabled.
        </Muted>
      </Card>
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
            const available = packages.find((pkg) => pkg.product.identifier === pack.identifier);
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
                  <Muted>{money(pack.cash)} club cash</Muted>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 5 }}>
                  <Text style={{ fontFamily: F.b, fontSize: 13, color: c.foreground }}>
                    {price ?? 'Price unavailable'}
                  </Text>
                  <Btn
                    small
                    testID={`buy-cash-${pack.key}`}
                    kind="ghost"
                    label={isPurchasing ? 'Working…' : 'Review'}
                    disabled={status !== 'ready' || !available || isPurchasing}
                    reason={status !== 'ready' ? `${storeName} is loading` : 'This pack is not available in the store'}
                    onPress={() => {
                      if (available && price) {
                        setPendingPurchase({ packId: pack.identifier, price, cash: pack.cash, name: pack.name });
                      }
                    }}
                  />
                </View>
              </View>
            );
          })}
        </View>
        <Muted>
          {isExpoGo
            ? 'Test Store prices come directly from RevenueCat. Final iOS prices will use Apple’s localized store listing.'
            : 'Apple sandbox prices come directly from the localized iOS store listing.'}
        </Muted>
        {isExpoGo && (
          <Muted>Apple sandbox purchases require a native iOS test build; Expo Go can only preview the shop.</Muted>
        )}
        <Muted>
          {isExpoGo
            ? 'Test Store purchases are simulated and never charge real money.'
            : 'Apple sandbox transactions do not charge real money.'}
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

      <Card title="Optional rewarded ad">
        <RewardedAdOffer session={session} />
      </Card>

      <Modal
        visible={!!pendingPurchase}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingPurchase(null)}
      >
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#101B2BCC' }}>
          <View style={{ backgroundColor: c.card, borderRadius: c.radius + 4, padding: 18, gap: 12 }}>
            <Text style={{ fontFamily: F.b, fontSize: 20, color: c.foreground }}>Confirm sandbox purchase</Text>
            <Text style={{ fontFamily: F.m, fontSize: 15, lineHeight: 22, color: c.foreground }}>
              {pendingPurchase?.name} · {money(pendingPurchase?.cash ?? 0)} club cash
            </Text>
            <Text style={{ fontFamily: F.s, fontSize: 17, color: c.primary }}>
              {storeName} price: {pendingPurchase?.price}
            </Text>
            <Muted>This is a development sandbox transaction. It will not charge you.</Muted>
            <Btn
              testID="confirm-sandbox-purchase"
              kind="primary"
              label={isPurchasing ? 'Processing…' : `Confirm test purchase · ${pendingPurchase?.price ?? ''}`}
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
