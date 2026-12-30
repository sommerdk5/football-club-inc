// Feature-flag register for Part A (MASTER-del-A §2.3, A-TEK-20..24; WP04).
//
// Rules (enforced by game/contracts-flags.check.ts):
//  - Every Part A feature is gated by exactly one flag here. Flag OFF = RC 1.2.0 behaviour.
//  - Compiled defaults are OFF (A-TEK-21/22). A build turns flags ON only through the build
//    variable EXPO_PUBLIC_FCI_FLAGS (see featureFlags.ts / flagBuildPolicy.js).
//  - The server may only turn a flag OFF, never ON, and only flags with serverMayDisable: true.
//  - A flag that needs an economic TUNING key stays OFF until Part B has filled the key (A-CFG-03).
//  - A flag counts as OFF while any flag in its requiresFlags is OFF.
//  - Keep the name list in sync with flagBuildPolicy.js (KNOWN_FLAGS); a check compares them.
//
// Adding a flag: append an entry, add the name to flagBuildPolicy.js, and record it in
// CLAUDE_REVIEW/impl/kontrakter/wp04-config-api.md. Names never change once merged.
// Launch lists (round 3): a new flag is REQUIRED last in both eas.json lists (tf-a, production)
// unless flagBuildPolicy.js LAUNCH_EXCLUDED/PROFILE_EXCLUDED names it with a reason, and it needs
// an isFeatureEnabled/useFeatureFlag consumer in app code (game/flag-consumers.check.ts).

import type { TuningKey } from './tuningSchema';

/** TestFlight build in which the flag is planned to be switched on (MASTER §9). */
export type TfBuild = 'TF1' | 'TF2' | 'TF3' | 'TF4' | 'TF5';

export type FlagDef = {
  /** Compiled default. Always false in Part A (A-TEK-21/22). */
  readonly defaultValue: false;
  /** Owning work package, e.g. "WP06". */
  readonly owner: string;
  /** Whether the server kill-switch may turn this flag OFF (it can never turn anything ON). */
  readonly serverMayDisable: boolean;
  /** Planned TestFlight build in which the flag is switched on. */
  readonly enableInTF: TfBuild;
  /**
   * Internal builds only (A-SAV-43): honoured only in a build that passed the D7 test-save guard
   * (EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed'); refused in every other EAS profile.
   */
  readonly internalOnly: boolean;
  /** TUNING keys the feature needs. An unset economic key keeps the flag OFF (A-CFG-03). */
  readonly requiresTuning: readonly TuningKey[];
  /** Flags this feature builds on. A flag counts as OFF while any of them is OFF (build or kill-switch). */
  readonly requiresFlags: readonly string[];
  /** Requirement IDs in MASTER-del-A gated by this flag. */
  readonly reqIds: readonly string[];
  readonly description: string;
};

type DefInput = Omit<FlagDef, 'defaultValue' | 'internalOnly' | 'requiresTuning' | 'requiresFlags'>
  & Partial<Pick<FlagDef, 'internalOnly' | 'requiresTuning' | 'requiresFlags'>>;
const def = (d: DefInput): FlagDef => Object.freeze({
  defaultValue: false as const, internalOnly: false, ...d,
  requiresTuning: Object.freeze([...(d.requiresTuning ?? [])]),
  requiresFlags: Object.freeze([...(d.requiresFlags ?? [])]),
  reqIds: Object.freeze([...d.reqIds]),
});

export const FLAG_REGISTRY = Object.freeze({
  // --- TF1: technical foundation ---------------------------------------------------------------
  'save.partASections': def({
    owner: 'WP02', serverMayDisable: false, enableInTF: 'TF1',
    reqIds: ['A-SAV-01', 'A-SAV-02', 'A-SAV-03', 'A-SAV-06', 'A-SAV-07', 'A-SAV-10', 'A-SAV-11', 'A-SAV-12', 'A-SAV-13'],
    description: 'Writes the new Part A save sections (sch/clk) and runs the migration chain. Not server-disableable: once a save is migrated the kill-switch must not try to "roll back"; with the flag OFF the RC loader still reads migrated saves because the sections are just extra top-level keys.',
  }),
  'save.exportInternal': def({
    owner: 'WP02', serverMayDisable: true, enableInTF: 'TF1', internalOnly: true,
    reqIds: ['A-SAV-40', 'A-SAV-41', 'A-SAV-42', 'A-SAV-43'],
    description: 'Save export via the iOS share sheet. Internal builds only; never production. Entry point: the existing test panel in More while nav.tabsV2 is OFF (TF1, needed for M1), settings behind the gear once it is ON.',
  }),
  'calendar.clubCalendar': def({
    owner: 'WP05', serverMayDisable: true, enableInTF: 'TF1',
    reqIds: ['A-UX-50', 'A-UX-51', 'A-UX-52', 'A-FIX-01', 'A-FIX-02', 'A-FIX-03', 'A-FIX-04', 'A-FIX-05'],
    description: 'One public club calendar; "Season N" = senior season everywhere; youth labels.',
  }),
  'fix.matchCounters': def({
    owner: 'WP05', serverMayDisable: true, enableInTF: 'TF1',
    reqIds: ['A-FIX-10', 'A-FIX-11', 'A-FIX-12', 'A-FIX-13'],
    description: 'Corrected senior and permanent youth match counters; walkovers not counted as played.',
  }),
  'fix.lastMatchCredit': def({
    owner: 'WP05', serverMayDisable: true, enableInTF: 'TF1',
    reqIds: ['A-FIX-20', 'A-FIX-21', 'A-FIX-22', 'A-FIX-23', 'A-FIX-24'],
    description: 'B1/B1b: a leaving player gets the last senior match credited and can win the top-scorer award.',
  }),
  'nav.shopFromBalance': def({
    owner: 'WP06', serverMayDisable: true, enableInTF: 'TF1',
    reqIds: ['A-NAV-10', 'A-NAV-11', 'A-NAV-13'],
    description: 'Tapping the cash balance opens the Shop on every screen.',
  }),
  'brand.shortName': def({
    owner: 'WP06', serverMayDisable: false, enableInTF: 'TF1',
    reqIds: ['A-NAV-20'],
    description: 'Build-time only: short home-screen name "FC Inc." (iOS CFBundleDisplayName via app.config.js). The App Store name is unchanged. Not server-disableable: it is fixed when the app is built.',
  }),
  'settings.privacyPolicy': def({
    owner: 'WP04', serverMayDisable: false, enableInTF: 'TF1',
    reqIds: ['A-TEK-30'],
    description: 'Privacy policy link (App Review requirement). Entry point: the existing More screen while nav.tabsV2 is OFF (TF1), settings behind the gear once it is ON. Not server-disableable: it must stay reachable.',
  }),
  // --- TF2: design and user experience ----------------------------------------------------------
  'nav.tabsV2': def({
    owner: 'WP06', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-NAV-01', 'A-NAV-02', 'A-NAV-03', 'A-NAV-04', 'A-BEV-01'],
    description: 'Tabs Club · Squad · League · Business · History; settings behind the gear.',
  }),
  'ui.hudV2': def({
    owner: 'WP06', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-DS-01', 'A-DS-02', 'A-DS-03'],
    description: 'One HUD in two variants (Club and compact).',
  }),
  'ui.typographyV2': def({
    owner: 'WP06', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-DS-10', 'A-DS-11', 'A-DS-12', 'A-DS-13', 'A-DS-14', 'A-DS-15'],
    description: 'Big Shoulders / Inter, 12 pt floor, exact value of abbreviated amounts.',
  }),
  'ui.designTokensV2': def({
    owner: 'WP06', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-DS-20', 'A-DS-21', 'A-DS-22', 'A-DS-23', 'A-DS-24'],
    description: 'Design tokens v1.1 (additive; base palette unchanged).',
  }),
  'ui.winChanceTiers': def({
    owner: 'WP06', serverMayDisable: true, enableInTF: 'TF2', requiresTuning: ['ui.winChanceBands'],
    reqIds: ['A-DS-30', 'A-DS-31', 'A-CFG-10'],
    description: 'Win chance shown as five tiers (word + 5 pips) instead of a percentage.',
  }),
  'shop.minutesOfIncome': def({
    owner: 'WP17', serverMayDisable: true, enableInTF: 'TF2', requiresTuning: ['shop.rewardMinutes'],
    reqIds: ['A-NAV-12', 'A-CFG-19'],
    description: '"≈ N min of income" on each cash pack, computed from pack data and current income.',
  }),
  'a11y.reduceMotion': def({
    owner: 'WP18', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-DS-40'],
    description: 'Reduce Motion: fades only (≤ 120 ms).',
  }),
  'a11y.dynamicType': def({
    owner: 'WP18', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-DS-41'],
    description: 'Basic Dynamic Type support.',
  }),
  'club.stadiumCard': def({
    owner: 'WP15', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-UX-35', 'A-UX-36', 'A-UX-37', 'A-UX-38'],
    description: 'Club screen with stadium card, full screen, next-step card and fixed overlap.',
  }),
  'club.stadiumStages': def({
    owner: 'WP15', serverMayDisable: true, enableInTF: 'TF2', requiresTuning: ['stadium.visualStageRules'], requiresFlags: ['club.stadiumCard'],
    reqIds: ['A-UX-40', 'A-UX-41', 'A-UX-42', 'A-UX-43', 'A-CFG-11'],
    description: 'Six visual stadium stages driven by stadium.visualStageRules.',
  }),
  'history.hub': def({
    owner: 'WP14', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-NAV-05', 'A-NAV-06'],
    description: 'History tab showing existing data only; no new storage.',
  }),
  'squad.directActions': def({
    owner: 'WP16', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-UX-01', 'A-UX-02', 'A-UX-03', 'A-UX-04', 'A-UX-10', 'A-UX-11', 'A-UX-12', 'A-CFG-13', 'A-CFG-16'],
    description: 'Train / Sell / Promote directly from the player row.',
  }),
  'squad.multiSelectUndo': def({
    owner: 'WP16', serverMayDisable: true, enableInTF: 'TF2', requiresTuning: ['ui.undoWindowSeconds'], requiresFlags: ['squad.directActions'],
    reqIds: ['A-UX-20', 'A-UX-21', 'A-UX-22', 'A-UX-23', 'A-UX-24', 'A-UX-25', 'A-UX-26', 'A-CFG-12'],
    description: 'Multi-select with one combined action and a 5 s Undo window.',
  }),
  'ui.consequences': def({
    owner: 'WP16', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-UX-30', 'A-UX-31', 'A-UX-32', 'A-CFG-14', 'A-CFG-15', 'A-CFG-18'],
    description: 'Generic consequence view (Δcash, Δwage/min, Δcapacity) from provider functions.',
  }),
  // --- Launch polish (owner decision 6.12.2026, plan/17 A1–A4): display only ----------------------
  'ui.seasonBanner': def({
    owner: 'WP06', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-UX-60', 'A-UX-61', 'A-UX-62'],
    description: 'Season-end banner: the season result outranks "X retired" (retirements on a muted line), CHAMPIONS variant for a Division 1 title, small prize muted but never hidden. Same events, timer and ads.',
  }),
  'shop.passiveIncomeText': def({
    owner: 'WP17', serverMayDisable: true, enableInTF: 'TF2', requiresFlags: ['shop.minutesOfIncome'],
    reqIds: ['A-NAV-14'],
    description: 'Cash-pack line reads "≈ N min of passive income" (floor: "… at minimum rate"). Wording only; amounts unchanged.',
  }),
  'shop.playerMessages': def({
    owner: 'WP17', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['A-NAV-15'],
    description: 'Shop messages and disabled-button reasons in plain player wording, without developer terms (product review 2.0.0, D4). Display only; purchase paths unchanged.',
  }),
  // --- Round 3 (2.0.0, owner master order 6.12.2026). Owner = track (R3-<track>), reqIds = the
  //     decision (R3-D5, R3-F1, R3-L2, R3-TFA-01, ...). Append below, in integration order. -----
  'calendar.youthSeasonLabel': def({
    owner: 'R3-E', serverMayDisable: true, enableInTF: 'TF2', requiresFlags: ['calendar.clubCalendar'],
    reqIds: ['R3-D5'],
    description: 'D5: "Season N" stays the senior season; the League hub header and the youth department league card add the youth season compactly ("Season 8 · Youth season 13 · Round 4/10", A-FIX-02 wording). Display only: reads ls.cal.season, nothing stored or renumbered.',
  }),
  // --- Round 3, track D (owner master order 6.12.2026: L1, TF-A-02): display only ------------------
  'club.stadiumGoal': def({
    owner: 'R3-D', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-L1'],
    description: 'Stadium goal card on Club: capacity, demand, sold-out run, next stand, its matchday gain and payback (honest "—" when it cannot be computed). Engine formulas only; economy unchanged.',
  }),
  'grounds.layoutV2': def({
    owner: 'R3-D', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-TFA-02'],
    description: 'Club Grounds: access road, paths and parking drawn inside the land, with a gated entrance; arriving cars follow the road. Display only; plots, builds, costs and capacity unchanged.',
  }),
  'shop.cardsV2': def({
    owner: 'R3-C1', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-F5'],
    description: 'F5: shop as product cards with icons, clear store prices and pack contents, a "Best value" badge only when the actual cash per shown price clearly leads, terms in one expandable section. Prices, packs, purchase flow unchanged.',
  }),
  'settings.support': def({
    owner: 'R3-C1', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-F7'],
    description: 'F7: Settings shows "Contact Support" (mailto to the owner-approved address in supportContact.js, subject "Football Club Inc. – Support", an editable body line "App version X (build)" and nothing else, no attachment) and the app version and build read from the binary. Production builds are refused unless the address is the owner-approved, verified one (supportContact.js).',
  }),
  'history.trophyRoomV2': def({
    owner: 'R3-C2', serverMayDisable: true, enableInTF: 'TF2', requiresFlags: ['history.hub'],
    reqIds: ['R3-F6'],
    description: 'Visual Trophy Room (F6): vector trophies, Senior honours first, automatic youth honours grouped per department, visual badges. Reads the permanent archive only; nothing stored.',
  }),
  'history.div1Records': def({
    owner: 'R3-C2', serverMayDisable: true, enableInTF: 'TF2', requiresFlags: ['history.hub'],
    reqIds: ['R3-L2'],
    description: 'Division 1 records (L2): seasons in Division 1, longest and current stay, best finish, fastest return; derived from the kept season history, "since Season X" when it no longer reaches back. No new save fields.',
  }),
  'badges.extended': def({
    owner: 'R3-C2', serverMayDisable: true, enableInTF: 'TF2', requiresFlags: ['history.hub'],
    reqIds: ['R3-L4'],
    description: 'Longer badge ladders (L4, History hub only): tiers appended to the existing ladders plus Senior-only ladders from the permanent archive. Pride only: no cash, no stored state, no tier is ever lost.',
  }),
  'ui.hudUnified': def({
    owner: 'R3-A1', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-F3', 'R3-TFA-04', 'R3-TFA-05'],
    description: 'One HUD structure on every tab (identity, gear, cash with net/min; full-width matchday strip; Club adds quick actions below), and bottom spacing from the real tab bar for scroll content and the Club dock (F3, TF-A-04, TF-A-05).',
  }),
  'ui.statusBarLight': def({
    owner: 'R3-A1', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-TFA-03'],
    description: 'Status bar style per background: light over the navy headers, full navy pages and dimmed modals, dark over the cream error page and light system stack headers (TF-A-03).',
  }),
  'onboarding.roadFirst': def({
    owner: 'R3-B', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-F1'],
    description: 'F1: Club shows one "next goal" card above the map (Road to league football, Senior squad before stadium) whose button runs the existing action at its shown price; locked actions say why and what unlocks them; a full squad turns "Sign a player" into "Make room" (capacity purchase only). Existing actions and prices only.',
  }),
  'ui.matchdayBanner': def({
    owner: 'R3-B', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-F2'],
    description: 'F2: compact, non-blocking matchday result strip (score, Senior matchday net, win/draw/loss colour and text); fade only with Reduce Motion; the season banner wins (a result arriving within 7 s of a season banner is not shown and has no haptic, but the banner timer restarts exactly as before, so ad pacing is unchanged); never shown for a stale result. Same events and ad rules.',
  }),
  // --- Round 3, track A2 (owner master order 6.12.2026: F4, TF-A-01, TF-A-06, L3): display only ---
  'league.simplified': def({
    owner: 'R3-A2', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-F4'],
    description: 'F4: League/Squad/team copy pass: short hero (status, next goal), explanations behind an info tap, plain labels for Ladder Playoff / W/O / reserve, stacked playoff labels (no "COOLDOW/N"), labels that never break mid-word.',
  }),
  'squad.youthCollapse': def({
    owner: 'R3-A2', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-TFA-01'],
    description: 'TF-A-01: the Youth League box on Squad is collapsed by default (compact header: division/position, round/next match, record, chevron); expanded view unchanged. Session memory only, no save field.',
  }),
  'ui.nameFit': def({
    owner: 'R3-A2', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-TFA-06'],
    description: 'TF-A-06: long player/team names stay readable: "Train V. Thomsen" chip labels, short A/B/C table tabs, two-line names in tables and Team view; full name for VoiceOver and on the team page.',
  }),
  'squad.ageProfile': def({
    owner: 'R3-A2', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R3-L3'],
    description: 'L3: collapsible Senior age profile on Squad: retirements within 1, 3 and 5 senior seasons from the engine rules, certain (announced / last age) separated from expected. Display only.',
  }),
  // --- 2.0.1 (owner order 17.12.2026) --------------------------------------------------------------
  'review.prompt': def({
    owner: 'R4-201', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R4-201-1'],
    description: "Apple's own StoreKit rating prompt (expo-store-review requestReview), iOS only, never a custom dialog. Asked only at a positive moment: while the Promoted or Champions season banner is showing during live play (never at app start: the banner skips the initial load). At most once per app version and only from the 3rd session on (components/reviewPrompt.ts). iOS itself may still show nothing (max 3 per year; never in TestFlight). No effect on ads, purchases or gameplay.",
  }),
  'settings.rateApp': def({
    owner: 'R4-201', serverMayDisable: true, enableInTF: 'TF2', requiresFlags: ['settings.support'],
    reqIds: ['R4-201-2'],
    description: 'Settings support card shows "Rate Football Club Inc", which opens the App Store review page for app id 6840331126 (action=write-review). Opens a link only; nothing stored.',
  }),
  // --- 2.0.2 (owner decisions 30.12.2026) ---------------------------------------------------------
  'ads.everyMatch': def({
    owner: 'R4-202', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R4-202-1'],
    description: 'Interstitial after every senior match instead of every 2nd, but at least 5 min after the previous one and never in the first 3 min after app start. All other rules unchanged (natural pause, never during a purchase, rewarded ad or banner, ad-free owners never). OFF = 2.0.0 pacing.',
  }),
  'economy.wageCurveV2': def({
    owner: 'R4-202', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R4-202-2'],
    description: 'Senior wage = 0.0015 x level² (x the existing 5 % raise per senior season and office discounts) instead of 0.02 x level, phased in over 3 senior seasons from the season the curve is first seen (Game.wageCurveFrom). Changes the economy (not display only); offline time still never pushes cash below zero. Squad shows the wage at the next level. OFF = 2.0.0 wage.',
  }),
  'sponsor.incomeReward': def({
    owner: 'R4-202', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R4-202-3'],
    description: 'The optional sponsor message (rewarded ad, or the ad-free daily claim) gives 10 minutes of the club income (cash-shop reference rate, floored; never below $20) instead of a flat $20. The server still verifies the ad and keeps its cooldown and reported amount; the conversion happens when the verified credit is applied (game/sponsorReward.ts). OFF = $20.',
  }),
  'daily.reward': def({
    owner: 'R4-202', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R4-202-4'],
    description: 'Daily reward on the Club screen: one claim per local calendar day in a 7-day streak (5, 10, 15, 20, 30, 45, 60 min of income; never below $20); a missed day restarts at day 1. In-game cash only, no ad or purchase. Stored as the optional Game.daily (game/dailyReward.ts). OFF = no card, nothing stored.',
  }),
  'manager.prototype': def({
    owner: 'R4-301', serverMayDisable: true, enableInTF: 'TF2',
    reqIds: ['R4-301-1'],
    description: '3.0 prototype of the manager model (files 53/54): a manager figure walks on the Club map; Children train at the training ground (coach or manager, talent stars) instead of for cash; the three merchandise stalls sell only with a seller (20 % commission) or the manager there. Optional save field Game.mgr. Not in any 2.0.x launch profile.',
  }),
} satisfies Record<string, FlagDef>);

export type FlagName = keyof typeof FLAG_REGISTRY;
export const FLAG_NAMES = Object.freeze(Object.keys(FLAG_REGISTRY) as FlagName[]);

export function isFlagName(name: unknown): name is FlagName {
  return typeof name === 'string' && Object.prototype.hasOwnProperty.call(FLAG_REGISTRY, name);
}
