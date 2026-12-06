// Headless harness for components/CashShop.tsx (round 3 F5, flag shop.cardsV2; game/shop-cards.check.ts).
//
// The real CashShop component is bundled with esbuild and run in Node with:
//  - a minimal React runtime (useState/useEffect/useCallback/useMemo/useRef; function components are
//    expanded into a plain host tree; effects run after each render);
//  - recording mocks for every store / server boundary: shopApi, react-native-purchases,
//    @workspace/apple-store-environment, adState, GameContext's applyVerifiedShopCredit;
//  - host stand-ins for react-native, ui (Btn/Card/Muted), SponsorMessage and icons.
// Everything else (revenueCatProducts, engine, incomeEstimate, shopErrorText, bestValue, ShopCards)
// is the real code. A scenario presses buttons by testID/label and returns the ordered call log plus
// hashes of the rendered tree, so two builds (flag OFF / ON, or RC / current) can be compared exactly.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

type Props = Record<string, unknown> & { children?: unknown };
type Element = { $el: true; type: unknown; key: string | null; props: Props };
export type HostNode = { type: string; props: Record<string, unknown>; children: TreeNode[] };
export type TreeNode = HostNode | string;
type Hook = { v?: unknown; deps?: readonly unknown[]; cleanup?: (() => void) | void };

const FRAGMENT = Symbol.for('mini.fragment');

class MiniReact {
  private instances = new Map<string, Hook[]>();
  private cur: { hooks: Hook[]; idx: number } | null = null;
  private effects: (() => void)[] = [];
  dirty = false;
  readonly Fragment = FRAGMENT;

  createElement = (type: unknown, config: Props | null, ...children: unknown[]): Element => {
    const { key, ...rest } = config ?? {};
    const props: Props = { ...rest };
    if (children.length === 1) props.children = children[0];
    else if (children.length > 1) props.children = children;
    return { $el: true, type, key: key === undefined || key === null ? null : String(key), props };
  };
  jsx = (type: unknown, props: Props, key?: unknown): Element =>
    ({ $el: true, type, key: key === undefined || key === null ? null : String(key), props: { ...props } });

  private hook(): [Hook[], number] {
    if (!this.cur) throw new Error('hook outside a component');
    return [this.cur.hooks, this.cur.idx++];
  }
  useState = <T,>(init: T | (() => T)): [T, (u: T | ((p: T) => T)) => void] => {
    const [hooks, i] = this.hook();
    if (!hooks[i]) hooks[i] = { v: typeof init === 'function' ? (init as () => T)() : init };
    const h = hooks[i];
    return [h.v as T, (u) => {
      const next = typeof u === 'function' ? (u as (p: T) => T)(h.v as T) : u;
      if (!Object.is(next, h.v)) { h.v = next; this.dirty = true; }
    }];
  };
  private changed = (h: Hook | undefined, deps: readonly unknown[] | undefined) =>
    !h || !deps || !h.deps || deps.length !== h.deps.length || deps.some((d, j) => !Object.is(d, h.deps![j]));
  useEffect = (fn: () => (() => void) | void, deps?: readonly unknown[]) => {
    const [hooks, i] = this.hook();
    const prev = hooks[i];
    if (!this.changed(prev, deps)) return;
    const h: Hook = { deps, cleanup: prev?.cleanup };
    hooks[i] = h;
    this.effects.push(() => { if (typeof h.cleanup === 'function') h.cleanup(); h.cleanup = fn(); });
  };
  useMemo = <T,>(fn: () => T, deps: readonly unknown[]): T => {
    const [hooks, i] = this.hook();
    if (this.changed(hooks[i], deps)) hooks[i] = { v: fn(), deps };
    return hooks[i].v as T;
  };
  useCallback = <T,>(fn: T, deps: readonly unknown[]): T => this.useMemo(() => fn, deps);
  useRef = <T,>(v: T) => { const [hooks, i] = this.hook(); if (!hooks[i]) hooks[i] = { v: { current: v } }; return hooks[i].v as { current: T }; };

  private expand(node: unknown, path: string): TreeNode[] {
    if (node === null || node === undefined || typeof node === 'boolean') return [];
    if (typeof node === 'string' || typeof node === 'number') return [String(node)];
    if (Array.isArray(node)) return node.flatMap((n, i) => this.expand(n, `${path}[${(n as Element)?.key ?? i}]`));
    const el = node as Element;
    if (!el.$el) throw new Error(`not renderable: ${String(node)}`);
    if (el.type === FRAGMENT) return this.expand(el.props.children, `${path}/#`);
    if (typeof el.type === 'function') {
      const id = `${path}/${(el.type as { name?: string }).name ?? 'fn'}`;
      const hooks = this.instances.get(id) ?? [];
      this.instances.set(id, hooks);
      const saved = this.cur;
      this.cur = { hooks, idx: 0 };
      try {
        return this.expand((el.type as (p: Props) => unknown)(el.props), id);
      } finally { this.cur = saved; }
    }
    const { children, ...props } = el.props;
    return [{ type: String(el.type), props, children: this.expand(children, `${path}/${String(el.type)}`) }];
  }
  render(root: Element): TreeNode[] { return this.expand(root, ''); }
  runEffects(): number { const e = this.effects; this.effects = []; for (const f of e) f(); return e.length; }
}

// ---------------------------------------------------------------------------------------------
// Module mocks (virtual). Every boundary call goes through globalThis.__shopHarness.call(name, args).
const MOCKS: Record<string, string> = {
  react: `const R = globalThis.__miniReact; export default R;
    export const useState = R.useState, useEffect = R.useEffect, useCallback = R.useCallback, useMemo = R.useMemo, useRef = R.useRef, Fragment = R.Fragment, createElement = R.createElement;`,
  'react/jsx-runtime': `const R = globalThis.__miniReact; export const jsx = R.jsx, jsxs = R.jsx, Fragment = R.Fragment;`,
  'react-native': `export const View = 'View', Text = 'Text', Modal = 'Modal', ActivityIndicator = 'ActivityIndicator', Pressable = 'Pressable';
    export const Platform = { OS: 'ios', select: (o) => o.ios ?? o.default };`,
  'expo-constants': `export default { appOwnership: 'standalone', expoConfig: { version: '2.0.0' } };`,
  '@expo/vector-icons': `export const Feather = 'Feather';`,
  'react-native-purchases': `const h = globalThis.__shopHarness, H = () => h;
    export default {
      configure: (o) => H().call('Purchases.configure', [o]),
      logIn: (id) => H().call('Purchases.logIn', [id]),
      getOfferings: () => H().call('Purchases.getOfferings', []),
      getCustomerInfo: () => H().call('Purchases.getCustomerInfo', []),
      purchasePackage: (p) => H().call('Purchases.purchasePackage', [{ identifier: p.identifier, product: p.product.identifier, priceString: p.product.priceString }]),
      restorePurchases: () => H().call('Purchases.restorePurchases', []),
    };`,
  '@workspace/apple-store-environment': `const h = globalThis.__shopHarness; export const getAppleStoreEnvironment = () => h.call('getAppleStoreEnvironment', []);`,
  '@/components/shopApi': ['getVerifiedShopSession', 'createCashShopQuote', 'cancelCashShopQuote', 'getPendingCashShopAttempts',
    'getShopPurchaseStatus', 'resetCashShopQuoteAttempt', 'verifyCashShopQuote', 'syncShopAdjustments', 'syncVerifiedCredits']
    .map(n => `export const ${n} = (...a) => h.call('${n}', a);`).join('\n').replace(/^/, 'const h = globalThis.__shopHarness;\n'),
  '@/components/adState': `const h = globalThis.__shopHarness; export const rememberAdFree = (v) => h.call('rememberAdFree', [v]);
    export const setAdState = (s) => { h.call('setAdState', [s]); };`,
  '@/context/GameContext': `const h = globalThis.__shopHarness; export const useGame = () => h.ctx;`,
  '@/hooks/useColors': `const C = new Proxy({ radius: 14 }, { get: (t, k) => (k in t ? t[k] : '#' + String(k)) }); export const useColors = () => C;`,
  '@/hooks/useFeatureFlag': `const h = globalThis.__shopHarness; export const useFeatureFlag = (n) => !!h.flags[n];`,
  '@/components/ui': `export const Btn = 'Btn', Card = 'Card', Muted = 'Muted'; export const F = { r: 'r', m: 'm', s: 's', b: 'b' };`,
  '@/components/SponsorMessage': `export const SponsorMessage = 'SponsorMessage';`,
  // Round 3 A1 (ui.statusBarLight): a status-bar side effect only, nothing visible in the shop tree.
  '@/components/SurfaceStatusBar': `export const SurfaceStatusBar = () => null;`,
};

// Checks run with cwd = artifacts/club-empire (scripts/run-checks.mjs); import.meta.url is the bundle's.
const appDir = process.cwd();
const esbuild = createRequire(join(appDir, '../api-server/package.json'))('esbuild') as {
  build(o: Record<string, unknown>): Promise<unknown>;
};

/** Bundles a CashShop source file (any path inside artifacts/club-empire/components) with the mocks. */
export async function bundleCashShop(sourcePath: string): Promise<{ url: string; dispose(): void }> {
  const dir = mkdtempSync(join(tmpdir(), 'fci-shop-cards-'));
  const outfile = join(dir, 'cashshop.mjs');
  const filter = new RegExp(`^(${Object.keys(MOCKS).map(k => k.replace(/[/@.-]/g, m => `\\${m}`)).join('|')})$`);
  await esbuild.build({
    entryPoints: [sourcePath], outfile, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
    jsx: 'automatic', jsxImportSource: 'react', define: { __DEV__: 'false' },
    absWorkingDir: appDir,
    plugins: [{
      name: 'shop-harness-mocks',
      setup(b: { onResolve: Function; onLoad: Function }) {
        b.onResolve({ filter }, (a: { path: string }) => ({ path: a.path, namespace: 'mock' }));
        b.onLoad({ filter: /.*/, namespace: 'mock' }, (a: { path: string }) => ({ contents: MOCKS[a.path], loader: 'js' }));
      },
    }],
  });
  return { url: pathToFileURL(outfile).href, dispose: () => rmSync(dir, { recursive: true, force: true }) };
}

// ---------------------------------------------------------------------------------------------
export type StoreProduct = { identifier: string; priceString: string; currencyCode: string; price: number };
export type ScenarioSetup = {
  flags: Record<string, boolean>;
  game: unknown;
  /** Store products by package id (small_investment … ad_free). */
  products: Record<string, StoreProduct>;
  /** Overrides of boundary behaviour; return a value or throw. */
  behave?: Record<string, (args: unknown[], h: Harness) => unknown>;
  adFreeAtStart?: boolean;
};
export type LogEntry = [string, unknown];

const serial = (v: unknown): unknown => JSON.parse(JSON.stringify(v, (_k, x) =>
  typeof x === 'function' ? '[fn]' : x instanceof Error ? { error: x.message } : x === undefined ? '[undefined]' : x));

const APPLE_IDS: Record<string, string> = {
  small_investment: 'club_empire_cash_small_v1', club_investment: 'club_empire_cash_club_v1', major_investment: 'club_empire_cash_major_v1',
  elite_investment: 'club_empire_cash_elite_v1', empire_investment: 'club_empire_cash_empire_v1', ad_free: 'dk.asstudio.footballclubinc.remove_ads',
};

export class Harness {
  readonly log: LogEntry[] = [];
  readonly flags: Record<string, boolean>;
  readonly ctx: { game: unknown; applyVerifiedShopCredit: (...a: unknown[]) => unknown };
  adFree: boolean;
  private quoteN = 0;
  credited: string[] = [];
  constructor(private setup: ScenarioSetup) {
    this.flags = setup.flags;
    this.adFree = !!setup.adFreeAtStart;
    this.ctx = { game: setup.game, applyVerifiedShopCredit: (...a) => this.call('applyVerifiedShopCredit', a) };
  }
  private customerInfo() { return { entitlements: { active: this.adFree ? { ad_free: { identifier: 'ad_free' } } : {} } }; }
  private defaults: Record<string, (args: unknown[]) => unknown> = {
    getAppleStoreEnvironment: () => 'sandbox',
    getShopPurchaseStatus: () => ({ schemaReady: true, webhookConfigured: true, appleProductionPurchasesEnabled: false, sandboxTestEconomy: true }),
    getVerifiedShopSession: (a) => ({ appUserId: 'ce_00000000-0000-4000-8000-000000000001', token: 't', environment: a[0] }),
    'Purchases.configure': () => undefined,
    'Purchases.logIn': () => undefined,
    'Purchases.getOfferings': () => ({ current: { identifier: 'club_empire_cash', availablePackages: Object.entries(this.setup.products)
      .map(([pkg, p]) => ({ identifier: pkg, product: { ...p, identifier: APPLE_IDS[pkg] } })) } }),
    'Purchases.getCustomerInfo': () => this.customerInfo(),
    'Purchases.purchasePackage': (a) => {
      const pkg = (a[0] as { identifier: string }).identifier;
      if (pkg === 'ad_free') this.adFree = true; else this.credited.push(APPLE_IDS[pkg]);
      return { customerInfo: this.customerInfo() };
    },
    'Purchases.restorePurchases': () => this.customerInfo(),
    syncVerifiedCredits: () => [...this.credited],
    syncShopAdjustments: () => undefined,
    getPendingCashShopAttempts: () => ({ cashPurchasesReady: true, quotes: [] }),
    createCashShopQuote: (a) => ({ quoteId: `q${++this.quoteN}`, cashAmount: 1000 + this.quoteN, attemptedAt: null, productId: a[1] }),
    verifyCashShopQuote: () => ({ cashAmount: 1000 + this.quoteN }),
    cancelCashShopQuote: () => undefined,
    resetCashShopQuoteAttempt: () => true,
    rememberAdFree: () => undefined,
    setAdState: () => undefined,
    applyVerifiedShopCredit: () => undefined,
  };
  call(name: string, args: unknown[]): unknown {
    this.log.push([name, serial(args)]);
    const f = this.setup.behave?.[name];
    try {
      const out = f ? f(args, this) : this.defaults[name]?.(args);
      return name === 'setAdState' ? out : Promise.resolve(out);
    } catch (e) {
      return Promise.reject(e);
    }
  }
}

export const hashTree = (t: TreeNode[]) => createHash('sha256').update(JSON.stringify(serial(t))).digest('hex').slice(0, 16);

export function findAll(t: TreeNode[], pred: (n: HostNode) => boolean, out: HostNode[] = []): HostNode[] {
  for (const n of t) if (typeof n !== 'string') { if (pred(n)) out.push(n); findAll(n.children, pred, out); }
  return out;
}
export const textOf = (t: TreeNode[]): string => t.map(n => (typeof n === 'string' ? n : textOf(n.children))).join('');
/** Every string in the tree, including Btn labels/reasons and accessibility labels. */
export function allStrings(t: TreeNode[], out: string[] = []): string[] {
  for (const n of t) {
    if (typeof n === 'string') out.push(n);
    else { for (const v of Object.values(n.props)) if (typeof v === 'string') out.push(v); allStrings(n.children, out); }
  }
  return out;
}

export type Step = (s: Session) => Promise<void> | void;
export class Session {
  tree: TreeNode[] = [];
  readonly checkpoints: Record<string, string> = {};
  readonly trees: Record<string, TreeNode[]> = {};
  constructor(private R: MiniReact, private root: Element, readonly h: Harness) {}
  async settle() {
    for (let i = 0, quiet = 0; i < 500 && quiet < 4; i++) {
      this.R.dirty = false;
      this.tree = this.R.render(this.root);
      const ran = this.R.runEffects();
      await new Promise(r => setImmediate(r));
      quiet = !this.R.dirty && ran === 0 ? quiet + 1 : 0;
    }
    this.tree = this.R.render(this.root);
  }
  checkpoint(name: string) { this.checkpoints[name] = hashTree(this.tree); this.trees[name] = this.tree; }
  find(pred: (n: HostNode) => boolean) { return findAll(this.tree, pred); }
  /** Press like the real Btn: disabled -> the reason is shown (logged as notify), otherwise onPress. */
  async press(by: { testID?: string; label?: string }) {
    const hits = this.find(n => (n.type === 'Btn' || n.type === 'Pressable') &&
      (by.testID ? n.props.testID === by.testID : n.props.label === by.label));
    if (hits.length !== 1) throw new Error(`press ${JSON.stringify(by)}: ${hits.length} matches`);
    const p = hits[0].props;
    this.h.log.push(['press', by.testID ?? by.label]);
    if (p.disabled) {
      const r = typeof p.reason === 'function' ? (p.reason as () => string)() : p.reason;
      this.h.log.push(['notify', r ?? null]);
    } else (p.onPress as () => void)();
    await this.settle();
  }
}

/** Runs one scenario on a fresh module instance of the bundle. */
export async function runScenario(bundleUrl: string, setup: ScenarioSetup, steps: Step[], instance: string): Promise<Session> {
  const R = new MiniReact();
  const h = new Harness(setup);
  const g = globalThis as unknown as Record<string, unknown>;
  g.__miniReact = R;
  g.__shopHarness = h;
  process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY = 'appl_harness';
  const mod = await import(`${bundleUrl}?i=${instance}`) as { CashShop: () => unknown };
  const s = new Session(R, R.createElement(mod.CashShop, null), h);
  await s.settle();
  s.checkpoint('init');
  for (const step of steps) await step(s);
  return s;
}
