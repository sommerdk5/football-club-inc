import { ReplitConnectors } from '@replit/connectors-sdk';

// Read-only audit. Never creates apps, keys, products or Apple records.
const connectors = new ReplitConnectors();
type Project = { id: string; name: string };
type StoreApp = { id: string; name: string; type: string; app_store?: { bundle_id?: string; app_store_app_id?: string } };
type Product = { id: string; app_id: string; store_identifier: string; type: string; display_name: string };
type Entitlement = { lookup_key: string; display_name: string };
async function read<T>(path: string): Promise<{ items: T[]; next_page?: string | null }> {
  const response = await connectors.proxy('revenuecat', path, { method: 'GET' });
  if (!response.ok) throw new Error(`RevenueCat read failed (${response.status}); no configuration was changed.`);
  const body = await response.json();
  if (!body || typeof body !== 'object' || !('items' in body) || !Array.isArray(body.items)) throw new Error('Unexpected RevenueCat list response; no configuration was changed.');
  return {
    items: body.items as T[],
    next_page: 'next_page' in body && typeof body.next_page === 'string' ? body.next_page : null,
  };
}
async function main() {
  const projects = await read<Project>('/v2/projects?limit=100');
  const matches = projects.items.filter((p: { name: string }) => /club.?empire|football.?club/i.test(p.name));
  if (matches.length !== 1) {
    console.log(JSON.stringify({ status: 'owner_selection_needed', matchingProjectCount: matches.length, changed: false }));
    return;
  }
  const project = matches[0];
  const root = `/v2/projects/${encodeURIComponent(project.id)}`;
  const [apps, products, entitlements] = await Promise.all([
    read<StoreApp>(`${root}/apps?limit=100`),
    read<Product>(`${root}/products?limit=100`),
    read<Entitlement>(`${root}/entitlements?limit=100`),
  ]);
  console.log(JSON.stringify({
    changed: false,
    project: project.name,
    apps: apps.items.map(a => ({
      id: a.id, name: a.name, type: a.type, bundleId: a.app_store?.bundle_id, appleAppId: a.app_store?.app_store_app_id,
    })),
    products: products.items.map(p => ({
      id: p.id, appId: p.app_id, storeIdentifier: p.store_identifier, type: p.type, name: p.display_name,
    })),
    entitlements: entitlements.items.map(e => ({ key: e.lookup_key, name: e.display_name })),
    truncated: Boolean(apps.next_page || products.next_page || entitlements.next_page),
  }, null, 2));
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Read-only store audit failed.');
  process.exitCode = 1;
});
