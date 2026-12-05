// esbuild plugin for the WP03 save checks: `import * as api from 'optional:./save/index'`
// resolves to the real module when it exists in this build and to an empty stub otherwise.
// The checks use it to run contract-based cases (CLAUDE_REVIEW/impl/kontrakter/wp02-save-api.md)
// as ACTIVE tests once the WP02 framework is in the build, and to report them as PENDING before.
import { existsSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const CANDIDATES = ['', '.ts', '.tsx', '/index.ts'];

export function optionalModulePlugin() {
  return {
    name: 'optional-module',
    setup(build) {
      build.onResolve({ filter: /^optional:/ }, args => {
        const base = resolve(dirname(args.importer), args.path.slice('optional:'.length));
        for (const ext of CANDIDATES) {
          const p = base + ext;
          if (existsSync(p) && statSync(p).isFile()) return { path: p };
        }
        return { path: base, namespace: 'optional-missing' };
      });
      build.onLoad({ filter: /.*/, namespace: 'optional-missing' }, () => ({ contents: 'export const __optionalModuleMissing = true;', loader: 'js' }));
    },
  };
}
