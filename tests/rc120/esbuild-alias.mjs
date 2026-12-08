// esbuild plugin: inside the frozen RC 1.2.0 oracle (game/fixtures/rc120/), the workspace import
// '@workspace/api-zod' resolves to the vendored copy of RC lib/api-zod/src/shop.ts, so the oracle
// never runs current library code. Imports from anywhere else are left alone.
import { join, sep } from 'node:path';

export function rc120AliasPlugin(appDir) {
  const oracleDir = join(appDir, 'game/fixtures/rc120') + sep;
  return {
    name: 'rc120-oracle-alias',
    setup(build) {
      build.onResolve({ filter: /^@workspace\/api-zod$/ }, args =>
        args.importer.startsWith(oracleDir) ? { path: join(oracleDir, 'lib/api-zod/src/shop.ts') } : undefined);
    },
  };
}
