import { ReplitConnectors } from '@replit/connectors-sdk';

type ListResponse<T> = { items: T[]; next_page?: string | null };

const projectId = process.env.REVENUECAT_PROJECT_ID;
const appleAppId = process.env.REVENUECAT_APPLE_APP_STORE_APP_ID;
const testStoreAppId = process.env.REVENUECAT_TEST_STORE_APP_ID;

if (!projectId) {
  throw new Error('REVENUECAT_PROJECT_ID is missing; no RevenueCat settings were changed.');
}

const connectors = new ReplitConnectors();

async function readList<T>(path: string, label: string): Promise<ListResponse<T>> {
  const response = await connectors.proxy('revenuecat', path, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`RevenueCat ${label} read failed (${response.status}); no settings were changed.`);
  }
  const body: unknown = await response.json();
  if (
    !body ||
    typeof body !== 'object' ||
    !('items' in body) ||
    !Array.isArray(body.items)
  ) {
    throw new Error(`RevenueCat ${label} returned an unexpected list response; no settings were changed.`);
  }
  return body as ListResponse<T>;
}

async function readObject<T>(path: string, label: string): Promise<T> {
  const response = await connectors.proxy('revenuecat', path, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`RevenueCat ${label} read failed (${response.status}); no settings were changed.`);
  }
  return await response.json() as T;
}

function idOf(value: unknown): string | undefined {
  if (!value || typeof value !== 'object' || !('id' in value)) return undefined;
  return typeof value.id === 'string' ? value.id : undefined;
}

function labelOf(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  for (const key of ['lookup_key', 'identifier', 'name', 'display_name']) {
    if (key in record && typeof record[key] === 'string') return record[key] as string;
  }
  return undefined;
}

async function main() {
  const root = `/v2/projects/${encodeURIComponent(projectId!)}`;
  const [apps, products, entitlements, offerings, webhooks] = await Promise.all([
    readList<Record<string, unknown>>(`${root}/apps?limit=100`, 'apps'),
    readList<Record<string, unknown>>(`${root}/products?limit=100`, 'products'),
    readList<Record<string, unknown>>(`${root}/entitlements?limit=100`, 'entitlements'),
    readList<Record<string, unknown>>(`${root}/offerings?limit=100`, 'offerings'),
    readList<Record<string, unknown>>(`${root}/integrations/webhooks?limit=100`, 'webhooks'),
  ]);

  const selectedApps = apps.items
    .map((app) => {
      const store = app.app_store;
      const appStore = store && typeof store === 'object' ? store as Record<string, unknown> : {};
      return {
        id: idOf(app),
        name: labelOf(app),
        type: app.type,
        bundleId: appStore.bundle_id,
        appleAppId: appStore.app_store_app_id,
      };
    });

  const selectedProducts = products.items.map((product) => ({
    id: idOf(product),
    appId: product.app_id,
    storeIdentifier: product.store_identifier,
    type: product.type,
    displayName: product.display_name,
  }));

  const selectedEntitlements = entitlements.items.map((entitlement) => ({
    id: idOf(entitlement),
    key: labelOf(entitlement),
  }));

  const selectedOfferings = await Promise.all(offerings.items.map(async (offering) => {
    const offeringId = idOf(offering);
    const packageList = offeringId
      ? await readList<Record<string, unknown>>(
          `${root}/offerings/${encodeURIComponent(offeringId)}/packages?limit=100`,
          'offering packages',
        )
      : { items: [] as Record<string, unknown>[] };
    const packages: Array<Record<string, unknown>> = [];
    for (const packageValue of packageList.items) {
      if (!packageValue || typeof packageValue !== 'object') continue;
      const pack = packageValue as Record<string, unknown>;
      const packageId = idOf(pack);
      let detail: Record<string, unknown> = {};
      let detailStatus: number | 'not_requested' = 'not_requested';
      if (packageId) {
        try {
          detail = await readObject<Record<string, unknown>>(
            `${root}/packages/${encodeURIComponent(packageId)}?expand=product`,
            'package details',
          );
          detailStatus = 200;
        } catch (error) {
          const status = error instanceof Error
            ? Number(/\((\d+)\)/.exec(error.message)?.[1])
            : Number.NaN;
          detailStatus = Number.isInteger(status) ? status : 0;
        }
      }
      packages.push({
        id: packageId,
        identifier: pack.lookup_key ?? pack.identifier,
        detailStatus,
        productLinks: detail.products,
      });
    }
    return {
      id: offeringId,
      identifier: offering.lookup_key ?? offering.identifier,
      isCurrent: offering.is_current,
      keys: Object.keys(offering),
      packages,
    };
  }));

  // Deliberately omit authorization_header and every other credential field.
  const selectedWebhooks = webhooks.items.map((webhook) => ({
    id: idOf(webhook),
    name: webhook.name,
    url: webhook.url,
    environment: webhook.environment,
    eventTypes: webhook.event_types,
    appId: webhook.app_id,
  }));

  console.log(JSON.stringify({
    readOnly: true,
    projectIdConfigured: true,
    configuredAppleAppIdConfigured: Boolean(appleAppId),
    configuredAppleAppIdMatched: selectedApps.some((app) => app.id === appleAppId),
    configuredTestStoreAppIdMatched: selectedApps.some((app) => app.id === testStoreAppId),
    apps: selectedApps,
    products: selectedProducts,
    entitlements: selectedEntitlements,
    offerings: selectedOfferings,
    webhooks: selectedWebhooks,
    pagination: {
      apps: Boolean(apps.next_page),
      products: Boolean(products.next_page),
      entitlements: Boolean(entitlements.next_page),
      offerings: Boolean(offerings.next_page),
      webhooks: Boolean(webhooks.next_page),
    },
  }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Read-only RevenueCat audit failed.');
  process.exitCode = 1;
});
