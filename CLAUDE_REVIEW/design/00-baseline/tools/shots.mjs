// Shot list for the design baseline (capture.mjs). Each shot = a fresh browser tab with one game
// state from saves.ts in localStorage, a route and optional actions (testID clicks, CSS clicks,
// taps at CSS coordinates on the grounds map, scrolls). `modal: true` measures the topmost
// scroll view (sheet/modal) instead of the screen behind it. `mockShop` = labelled
// reconstruction of the iOS sandbox shop (see mocks/).
//
// Grounds tap coordinates were found by tapping a grid on the mid-10h state (390x844 CSS px);
// they depend on the state's layout, which is why each is listed per state.
const S = (id, area, state, route, title, extra = {}) => ({ id, area, state, route, title, ...extra });
const firstPlayer = { css: '[data-testid^="player-"]:not([data-testid="player-career"])' };

export const SHOTS = [
  // ---------- onboarding / first-time experience ----------
  S('ob-01-found-your-club', 'onboarding', 'fresh', '/', 'Found your club (ClubForm, first launch)', { modal: true }),
  S('ob-02-found-your-club-edited', 'onboarding', 'fresh', '/', 'ClubForm after typing a name and picking crest + colours', { modal: true,
    actions: [{ fill: ['club-name', 'Harbourside FC'] }, { fill: ['club-short', 'HAR'] }, { css: '[data-testid^="crest-"]', nth: 1 }, { css: '[data-testid^="primary-"]', nth: 4 }] }),
  S('ob-03-new-club-grounds', 'onboarding', 'fresh', '/', 'Brand-new club after "Skip": Club tab, first view', { actions: [{ click: 'club-skip', wait: 1500 }] }),
  S('ob-04-new-club-first-steps', 'onboarding', 'fresh', '/', 'Brand-new club: FirstSteps checklist (scrolled)', { actions: [{ click: 'club-skip', wait: 1500 }, { scrollTo: 'toggle-details', block: 'end' }] }),
  S('ob-05-early-first-steps', 'onboarding', 'early-10min', '/', '~10 min: FirstSteps (scrolled)', { actions: [{ scrollTo: 'toggle-details', block: 'end' }] }),
  S('ob-06-welcome-back', 'onboarding', 'h1', '/', 'Welcome back (offline summary after 3 h away)', { offlineSeconds: 3 * 3600, wait: 3500 }),
  S('ob-07-new-club-squad', 'onboarding', 'fresh', '/', 'Brand-new club: Squad (Children)', { actions: [{ click: 'club-skip', wait: 1200 }, { goto: '/squad', wait: 2500 }] }),
  S('ob-08-new-club-league', 'onboarding', 'fresh', '/', 'Brand-new club: League (early hub)', { actions: [{ click: 'club-skip', wait: 1200 }, { goto: '/league', wait: 2500 }] }),

  // ---------- navigation / home (Club tab, More) ----------
  S('nav-01-club-10min', 'nav', 'early-10min', '/', 'Club tab, ~10 min'),
  S('nav-02-club-1h', 'nav', 'h1', '/', 'Club tab, ~1 h'),
  S('nav-03-club-10h', 'nav', 'mid-10h', '/', 'Club tab, ~10 h'),
  S('nav-04-club-100h', 'nav', 'h100', '/', 'Club tab, ~100 h'),
  S('nav-05-club-1000h', 'nav', 'late-1000h', '/', 'Club tab, ~1000 h'),
  S('nav-06-club-details-10h', 'nav', 'mid-10h', '/', 'Club tab: "Finances and matchday" expanded', { actions: [{ click: 'toggle-details' }, { scrollTo: 'go-league', block: 'end' }] }),
  S('nav-07-club-details-10min', 'nav', 'early-10min', '/', 'Club tab: details expanded before Senior league (No fixtures yet)', { actions: [{ click: 'toggle-details' }, { scrollTo: 'go-league', block: 'end' }] }),
  S('nav-08-matchday-banner', 'nav', 'mid-10h-matchday', '/', 'Matchday banner over the Club tab', { wait: 7000 }),
  S('nav-09-matchday-banner-early', 'nav', 'early-10min-matchday', '/', 'Matchday banner, early club (youth only)', { wait: 7000 }),
  S('nav-10-more-10h', 'nav', 'mid-10h', '/more', 'More: club identity, milestones, danger zone'),
  S('nav-11-more-1000h', 'nav', 'late-1000h', '/more', 'More, late game (milestones claimed state)'),
  S('nav-12-more-edit-club', 'nav', 'mid-10h', '/more', 'More: Club identity in edit mode (ClubForm)', { actions: [{ click: 'edit-club' }] }),
  S('nav-13-reset-confirm', 'nav', 'mid-10h', '/more', 'Reset club -> confirmation (web: window.confirm, text recorded)', { actions: [{ click: 'reset' }] }),
  S('nav-14-not-found', 'nav', 'mid-10h', '/does-not-exist', '+not-found route'),

  // ---------- squad & youth ----------
  S('sq-01-children-10min', 'squad', 'early-10min', '/squad', 'Squad › Children, ~10 min'),
  S('sq-02-children-10h', 'squad', 'mid-10h', '/squad?department=0', 'Squad › Children, ~10 h'),
  S('sq-03-youth-10h', 'squad', 'mid-10h', '/squad?department=1', 'Squad › Youth (DepartmentLeague card), ~10 h'),
  S('sq-04-talent-10h', 'squad', 'mid-10h', '/squad?department=2', 'Squad › Talent, ~10 h'),
  S('sq-05-academy-10h', 'squad', 'mid-10h', '/squad?department=3', 'Squad › Academy, ~10 h'),
  S('sq-06-senior-10h', 'squad', 'mid-10h', '/squad?department=4', 'Squad › Senior team, ~10 h'),
  S('sq-07-player-card-10h', 'squad', 'mid-10h', '/squad?department=1', 'Player card opened (tap on a player row)', { actions: [firstPlayer, { scrollTo: 'promote-player', block: 'center' }] }),
  S('sq-08-sell-confirm', 'squad', 'mid-10h', '/squad?department=1', 'Sell player -> confirmation (web: window.confirm, text recorded)', { actions: [firstPlayer, { click: 'sell-player' }] }),
  S('sq-09-team-view-10h', 'squad', 'mid-10h', '/squad?department=1&view=team', 'Squad › Team view (TeamOverview)'),
  S('sq-10-team-view-open-10h', 'squad', 'mid-10h', '/squad?department=1&view=team', 'Team view: department and a team opened', { actions: [{ css: '[data-testid^="overview-team-"]' }] }),
  S('sq-11-locked-dept-10min', 'squad', 'early-10min', '/squad?department=2', 'Locked department (unlock card), ~10 min'),
  S('sq-12-senior-10min', 'squad', 'early-10min', '/squad?department=4', 'Senior department before it exists, ~10 min'),
  S('sq-13-children-1000h', 'squad', 'late-1000h', '/squad?department=0', 'Squad › Children, ~1000 h'),
  S('sq-14-senior-1000h', 'squad', 'late-1000h', '/squad?department=4', 'Squad › Senior, ~1000 h'),
  S('sq-15-academy-60teams', 'squad', 'teams-60', '/squad?department=3', 'Squad › Academy with 15 teams (60-team club)'),
  S('sq-16-team-view-60teams', 'squad', 'teams-60', '/squad?department=1&view=team', 'Team view, 60-team club'),
  S('sq-17-youth-1h', 'squad', 'h1', '/squad?department=1', 'Squad › Youth, ~1 h'),

  // ---------- league & match ----------
  S('lg-01-hub-10min', 'league', 'early-10min', '/league', 'League › Matchday hub, ~10 min (early layout)'),
  S('lg-02-hub-1h', 'league', 'h1', '/league', 'League › Matchday hub, ~1 h'),
  S('lg-03-hub-10h', 'league', 'mid-10h', '/league', 'League › Matchday hub, ~10 h'),
  S('lg-04-hub-100h', 'league', 'h100', '/league', 'League › Matchday hub, ~100 h'),
  S('lg-05-hub-1000h', 'league', 'late-1000h', '/league', 'League › Matchday hub, ~1000 h'),
  S('lg-06-hub-60teams', 'league', 'teams-60', '/league', 'League › Matchday hub, 60-team club'),
  S('lg-07-hub-60teams-expanded', 'league', 'teams-60', '/league', 'Hub: Academy summary expanded', { actions: [{ scrollTo: 'summary-3', block: 'center' }, { click: 'summary-3' }] }),
  S('lg-08-trophies-10h', 'league', 'mid-10h', '/league?view=trophies', 'League › Trophies (cabinet + record book), ~10 h'),
  S('lg-09-trophies-1000h', 'league', 'late-1000h', '/league?view=trophies', 'League › Trophies, ~1000 h'),
  S('lg-10-senior-table-10h', 'league', 'mid-10h', '/league', 'Team page: Senior (table)', { actions: [{ click: 'hub-senior', wait: 1500 }] }),
  S('lg-11-senior-results-10h', 'league', 'mid-10h', '/league', 'Team page: Senior › Results', { actions: [{ click: 'hub-senior', wait: 1500 }, { click: 'team-tab-results' }] }),
  S('lg-12-senior-history-1000h', 'league', 'late-1000h', '/league', 'Team page: Senior › History, ~1000 h', { actions: [{ click: 'hub-senior', wait: 1500 }, { click: 'team-tab-history' }] }),
  S('lg-13-youth-team-10h', 'league', 'mid-10h', '/squad?department=1', 'Team page: a Youth team (from department league card)', { actions: [{ css: '[data-testid^="dept-team-"]', wait: 1500 }] }),
  S('lg-14-dept-full-table-60teams', 'league', 'teams-60', '/squad?department=1', 'Department league: "Full table"', { actions: [{ click: 'dept-full-table', wait: 1500 }] }),
  S('lg-15-dev-league-60teams', 'league', 'teams-60', '/squad?department=3', 'Department card: Development League section opened', { actions: [{ css: '[data-testid^="dept-dev-"]:not([data-testid^="dept-dev-team"])' }] }),
  S('lg-16-children-team-10min', 'league', 'early-10min', '/squad', 'Team page: Children A, ~10 min', { actions: [{ css: '[data-testid^="dept-team-"]', wait: 1500 }] }),

  // ---------- stadium, grounds & business ----------
  S('bz-01-stadium-10min', 'business', 'early-10min', '/business', 'Business › Stadium, ~10 min (not built)'),
  S('bz-02-stadium-10h', 'business', 'mid-10h', '/business', 'Business › Stadium, ~10 h'),
  S('bz-03-stadium-1000h', 'business', 'late-1000h', '/business', 'Business › Stadium, ~1000 h'),
  S('bz-04-training-10min', 'business', 'early-10min', '/business?tab=club', 'Business › Training ground, ~10 min'),
  S('bz-05-training-10h', 'business', 'mid-10h', '/business?tab=club', 'Business › Training ground (facilities + offices), ~10 h'),
  S('bz-06-training-1000h', 'business', 'late-1000h', '/business?tab=club', 'Business › Training ground, ~1000 h'),
  S('bz-07-offices-10h', 'business', 'mid-10h', '/business?tab=club', 'Business › Training ground: offices list (scrolled)', { actions: [{ css: '[data-testid^="office-row-"]', wait: 300 }, { scrollTo: 'recruitment-toggle', block: 'center' }] }),
  S('bz-08-grounds-ticket-office', 'business', 'mid-10h', '/', 'Grounds tap: office not yet bought (Ticket Office sheet)', { modal: true, actions: [{ xy: [195, 420], wait: 1200 }] }),
  S('bz-09-grounds-stand', 'business', 'mid-10h', '/', 'Grounds tap: stadium stand (North End) GroundUpgrade', { modal: true, actions: [{ xy: [80, 500], wait: 1200 }] }),
  S('bz-10-grounds-clubhouse', 'business', 'mid-10h', '/', 'Grounds tap: Clubhouse GroundUpgrade', { modal: true, actions: [{ xy: [195, 500], wait: 1200 }] }),
  S('bz-11-grounds-logistics', 'business', 'mid-10h', '/', 'Grounds tap: Logistics Office (preview table)', { modal: true, actions: [{ xy: [310, 500], wait: 1200 }] }),
  S('bz-12-grounds-recruitment', 'business', 'mid-10h', '/', 'Grounds tap: Recruitment Office (owned, running)', { modal: true, actions: [{ xy: [310, 560], wait: 1200 }] }),
  S('bz-13-grounds-pitch', 'business', 'mid-10h', '/', 'Grounds tap: Training pitch', { modal: true, actions: [{ xy: [195, 620], wait: 1200 }] }),
  S('bz-15-grounds-zoomed-out-1000h', 'business', 'late-1000h', '/', 'Grounds "show whole club", ~1000 h', { actions: [{ role: 'Show whole club', wait: 1500 }] }),
  S('bz-16-grounds-zoomed-out-60teams', 'business', 'teams-60', '/', 'Grounds "show whole club", 60-team club', { actions: [{ role: 'Show whole club', wait: 1500 }] }),

  // ---------- shop & monetisation ----------
  S('sh-01-shop-web-real', 'shop', 'mid-10h', '/business?tab=shop', 'Club shop as the web build renders it (non-iOS branch)'),
  S('sh-02-shop-ios-sandbox', 'shop', 'mid-10h', '/business?tab=shop', 'RECONSTRUCTED: iOS sandbox shop (cash packs, Remove ads, sponsor)', { mockShop: true, wait: 4000 }),
  S('sh-03-shop-ios-confirm-cash', 'shop', 'mid-10h', '/business?tab=shop', 'RECONSTRUCTED: Confirm sandbox purchase (cash pack)', { mockShop: true, wait: 4000, modal: true, actions: [{ click: 'buy-cash-club_investment', wait: 1200 }] }),
  S('sh-04-shop-ios-confirm-remove-ads', 'shop', 'mid-10h', '/business?tab=shop', 'RECONSTRUCTED: Confirm sandbox purchase (Remove ads)', { mockShop: true, wait: 4000, modal: true, actions: [{ click: 'review-ad-removal', wait: 1200 }] }),
  S('sh-05-shop-ios-ad-free', 'shop', 'mid-10h', '/business?tab=shop', 'RECONSTRUCTED: shop with ad removal owned', { mockShop: true, adFree: true, wait: 4000 }),
  S('sh-06-shop-ios-10min', 'shop', 'early-10min', '/business?tab=shop', 'RECONSTRUCTED: iOS sandbox shop, ~10 min', { mockShop: true, wait: 4000 }),
];
