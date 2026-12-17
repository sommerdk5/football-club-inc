// 2.0.1 (owner order 17.12.2026; flag review.prompt): asks Apple's own StoreKit rating prompt at a
// positive moment. Rules in components/reviewPrompt.ts (pure, checked by game/review-prompt.check.ts).
// Renders nothing. Flag OFF: reads and stores nothing, never calls StoreKit.
// Apple's system prompt only: no own "rate us" dialog, nothing in return for a rating.
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';
import { useGameUi } from '@/context/GameContext';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { getAdState, holdInterstitialFor } from '@/components/adState';
import { appVersionInfo } from '@/components/appVersion';
import {
  countSession,
  isNewSessionOnReturn,
  isPositiveMoment,
  markAsked,
  parseReviewRecord,
  REVIEW_AD_HOLD_MS,
  REVIEW_DELAY_MS,
  REVIEW_STORAGE_KEY,
  reviewDecision,
  serializeReviewRecord,
  type ReviewRecord,
} from '@/components/reviewPrompt';

const save = (r: ReviewRecord) => AsyncStorage.setItem(REVIEW_STORAGE_KEY, serializeReviewRecord(r)).catch(() => {});

export function ReviewPrompter() {
  const on = useFeatureFlag('review.prompt') && Platform.OS === 'ios';
  const { banner } = useGameUi();
  const record = useRef<ReviewRecord | null>(null);
  const sessionCounted = useRef(false);
  const foregroundAt = useRef(Date.now());
  const backgroundedAt = useRef<number | null>(null);
  const asking = useRef(false);

  // Count this session once, then every return after a long break. 'inactive' (Control Center,
  // Apple's own prompt) is not a break.
  useEffect(() => {
    if (!on) return;
    if (!sessionCounted.current) {
      sessionCounted.current = true;
      void (async () => {
        const raw = await AsyncStorage.getItem(REVIEW_STORAGE_KEY).catch(() => null);
        record.current = countSession(parseReviewRecord(raw));
        await save(record.current);
      })();
    }
    const sub = AppState.addEventListener('change', (s) => {
      const now = Date.now();
      if (s === 'background') {
        if (backgroundedAt.current === null) backgroundedAt.current = now;
      } else if (s === 'active' && backgroundedAt.current !== null) {
        if (isNewSessionOnReturn(backgroundedAt.current, now) && record.current) {
          record.current = countSession(record.current);
          void save(record.current);
        }
        foregroundAt.current = now;
        backgroundedAt.current = null;
      }
    });
    return () => sub.remove();
  }, [on]);

  // A Promoted / Champions banner during live play: ask shortly after it appears, while it shows.
  const kind = banner?.kind ?? null;
  const key = banner?.key ?? null;
  useEffect(() => {
    if (!on || !isPositiveMoment(kind)) return;
    const t = setTimeout(() => {
      if (asking.current) return;
      const ads = getAdState();
      const version = appVersionInfo(Constants).version;
      const decision = reviewDecision({
        flagOn: on,
        isIos: Platform.OS === 'ios',
        record: record.current,
        version,
        bannerKind: kind,
        msInForeground: Date.now() - foregroundAt.current,
        appActive: AppState.currentState === 'active',
        purchaseInProgress: ads.purchaseInProgress,
        rewardedShowing: ads.rewardedShowing,
        interstitialShowing: ads.interstitialShowing,
      });
      if (decision !== 'ask' || !version || !record.current) return;
      asking.current = true;
      void (async () => {
        try {
          // false in TestFlight and where StoreKit cannot ask: nothing is marked, nothing shown.
          if (!(await StoreReview.isAvailableAsync())) return;
          record.current = markAsked(record.current!, version);
          await save(record.current);
          holdInterstitialFor(REVIEW_AD_HOLD_MS);
          await StoreReview.requestReview();
        } catch {
          // Never surfaces an error: the rating prompt is optional.
        } finally {
          asking.current = false;
        }
      })();
    }, REVIEW_DELAY_MS);
    return () => clearTimeout(t);
  }, [on, kind, key]);

  return null;
}
