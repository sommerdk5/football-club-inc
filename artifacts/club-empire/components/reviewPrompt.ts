// 2.0.1 (owner order 17.12.2026; flag review.prompt): when the app may ask Apple's own rating
// prompt (StoreKit requestReview via expo-store-review). Pure: no React Native, no storage calls;
// components/ReviewPrompter.tsx does the I/O. Apple's system prompt only, never our own dialog.
//
// Rules (owner order):
//  - only at a positive moment: the Promoted or Champions season banner, shown during live play.
//    The banner effect in GameContext skips the initial load, and the app must have been in the
//    foreground for MIN_FOREGROUND_MS, so it is never asked at start or right after a return;
//  - at most once per app version (askedVersion), and only from the MIN_SESSIONS-th session on;
//  - never during a purchase, a rewarded ad or an interstitial, and only while the app is active.
// iOS decides itself whether anything is shown (at most 3 times a year; never in TestFlight).

export const REVIEW_STORAGE_KEY = 'club-empire/review-prompt/v1';
/** Sessions (this one included) before the first ask. */
export const MIN_SESSIONS = 3;
/** A return to the foreground after at least this long in the background starts a new session. */
export const NEW_SESSION_AFTER_MS = 30 * 60_000;
/** Time in the foreground (since start or the last return) before a banner may lead to an ask. */
export const MIN_FOREGROUND_MS = 60_000;
/** Delay after the banner appears, so the player first sees the result. */
export const REVIEW_DELAY_MS = 1_500;
/** After an ask the next interstitial waits at least this long, so it never covers Apple's prompt. */
export const REVIEW_AD_HOLD_MS = 60_000;

export type ReviewRecord = { v: 1; sessions: number; askedVersion: string | null };

export const EMPTY_RECORD: ReviewRecord = Object.freeze({ v: 1, sessions: 0, askedVersion: null }) as ReviewRecord;

/** Stored JSON → record. Anything unreadable counts as a fresh record (never asks early). */
export function parseReviewRecord(raw: string | null | undefined): ReviewRecord {
  if (!raw) return { ...EMPTY_RECORD };
  try {
    const o = JSON.parse(raw) as Partial<ReviewRecord> | null;
    const sessions = typeof o?.sessions === 'number' && Number.isFinite(o.sessions) && o.sessions > 0 ? Math.min(Math.floor(o.sessions), 1_000_000) : 0;
    const askedVersion = typeof o?.askedVersion === 'string' && o.askedVersion ? o.askedVersion : null;
    return { v: 1, sessions, askedVersion };
  } catch {
    return { ...EMPTY_RECORD };
  }
}

export const serializeReviewRecord = (r: ReviewRecord): string => JSON.stringify({ v: 1, sessions: r.sessions, askedVersion: r.askedVersion });

/** Cold start = a new session. */
export const countSession = (r: ReviewRecord): ReviewRecord => ({ ...r, sessions: Math.min(r.sessions + 1, 1_000_000) });

/** Return to the foreground: a new session only after a long enough break. */
export function isNewSessionOnReturn(backgroundedAt: number | null, now: number): boolean {
  return backgroundedAt !== null && now - backgroundedAt >= NEW_SESSION_AFTER_MS;
}

export const markAsked = (r: ReviewRecord, version: string): ReviewRecord => ({ ...r, askedVersion: version });

/** Positive moments: promotion and the Division 1 title. Never relegation, a plain season end or a match. */
export const isPositiveMoment = (bannerKind: string | null | undefined): boolean => bannerKind === 'promoted' || bannerKind === 'champions';

export type ReviewInput = {
  flagOn: boolean;
  isIos: boolean;
  /** Loaded from storage (null while loading). */
  record: ReviewRecord | null;
  /** App version from the binary (null if unknown: never ask). */
  version: string | null;
  bannerKind: string | null | undefined;
  msInForeground: number;
  appActive: boolean;
  purchaseInProgress: boolean;
  rewardedShowing: boolean;
  interstitialShowing: boolean;
};

export type ReviewDecision = 'ask' | 'flag-off' | 'not-ios' | 'loading' | 'no-version' | 'already-asked' | 'too-few-sessions'
  | 'not-positive' | 'too-soon' | 'busy';

export function reviewDecision(i: ReviewInput): ReviewDecision {
  if (!i.flagOn) return 'flag-off';
  if (!i.isIos) return 'not-ios';
  if (!i.record) return 'loading';
  if (!i.version) return 'no-version';
  if (i.record.askedVersion === i.version) return 'already-asked';
  if (i.record.sessions < MIN_SESSIONS) return 'too-few-sessions';
  if (!isPositiveMoment(i.bannerKind)) return 'not-positive';
  if (!(i.msInForeground >= MIN_FOREGROUND_MS)) return 'too-soon';
  if (!i.appActive || i.purchaseInProgress || i.rewardedShowing || i.interstitialShowing) return 'busy';
  return 'ask';
}

/** App Store "write a review" page (Settings link, flag settings.rateApp). */
export const APP_STORE_ID = '6840331126';
export const APP_STORE_REVIEW_URL = `https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`;
