// Round 3 TF-A-03 (flag ui.statusBarLight): status bar style per background. Pure, no React Native,
// so game/hud-unified.check.ts can test it headlessly. With the flag OFF no StatusBar is rendered
// anywhere (RC: iOS picks the default, dark text in light mode, about 1.3:1 on the navy header).
//
// 'light' = white clock, battery and icons; 'dark' = black ones. The style follows what lies under
// the status bar, not the screen's body colour.

export type StatusSurface =
  /** Navy HUD header (Screen) or navy stack header (Settings, Grounds full screen, team pages). */
  | 'navyHeader'
  /** Full navy page: Gate (loading, recovery, unreadable save), NewerSaveScreen, MobileLanding (web). */
  | 'navyPage'
  /** Transparent modal with a dark scrim over a navy header (purchase review, ground upgrade). */
  | 'dimmedModal'
  /** iOS pageSheet: the status bar sits over the dimmed, scaled-back screen behind the sheet. */
  | 'pageSheet'
  /** Full cream page that reaches the top edge (ErrorFallback). */
  | 'creamPage'
  /** Default (light) system stack header: the /history route (only with nav.tabsV2 OFF and history.hub ON,
   *  e.g. after a server kill of nav.tabsV2) and +not-found. The navy HUD sits below that header. */
  | 'lightHeader';

export type StatusBarStyle = 'light' | 'dark';

export const STATUS_BAR_STYLE: Readonly<Record<StatusSurface, StatusBarStyle>> = Object.freeze({
  navyHeader: 'light',
  navyPage: 'light',
  dimmedModal: 'light',
  pageSheet: 'light',
  creamPage: 'dark',
  lightHeader: 'dark',
});

export const statusBarStyleFor = (surface: StatusSurface): StatusBarStyle => STATUS_BAR_STYLE[surface];

/** What lies under the status bar on each route (and modal), for the headless check and the report. */
export const SCREEN_SURFACES: Readonly<Record<string, StatusSurface>> = Object.freeze({
  'Club (/)': 'navyHeader',
  'Squad (/squad)': 'navyHeader',
  'League (/league)': 'navyHeader',
  'Business (/business)': 'navyHeader',
  'History / More (/more)': 'navyHeader',
  'History route (/history, light stack header)': 'lightHeader',
  'Not found (+not-found, light stack header)': 'lightHeader',
  'Settings (/settings)': 'navyHeader',
  'Grounds full screen (/stadium)': 'navyHeader',
  'Team page (/team/[id])': 'navyHeader',
  'Gate (loading / recovery / save error)': 'navyPage',
  'NewerSaveScreen': 'navyPage',
  'MobileLanding (web only, no status bar)': 'navyPage',
  'Purchase review modal (CashShop)': 'dimmedModal',
  'Ground upgrade / office modal (GroundUpgrade)': 'dimmedModal',
  'Onboarding sheet (Club)': 'pageSheet',
  'Stage sheet (StageSheet)': 'pageSheet',
  'ErrorFallback': 'creamPage',
});
