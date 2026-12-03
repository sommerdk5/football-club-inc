/**
 * Arkitektur-review: lib/db opretter pg.Pool uden pool.on('error'). Når en IDLE forbindelse i puljen
 * afbrydes af serveren (DB-genstart, failover, idle-timeout i proxy, pg_terminate_backend), udsender
 * Pool et 'error'-event. Uden lytter bliver det en uncaught exception, og hele API-processen dør.
 *
 * Kræver en lokal, isoleret Postgres (aldrig produktion). Eksempel (som root, i en sandkasse):
 *   mkdir -p /var/tmp/arch-pg && chown postgres /var/tmp/arch-pg
 *   su postgres -c "/usr/lib/postgresql/16/bin/initdb -D /var/tmp/arch-pg/data -A trust -U postgres && \
 *     /usr/lib/postgresql/16/bin/pg_ctl -D /var/tmp/arch-pg/data -o '-p 5499 -k /var/tmp/arch-pg' -l /var/tmp/arch-pg/log start"
 * Kør fra repo-roden:
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/arch-pg-pool-crash.ts --bundle \
 *     --platform=node --external:pg-native --outfile=/tmp/arch-pg.cjs && \
 *   DATABASE_URL='postgresql://postgres@localhost/postgres?host=/var/tmp/arch-pg&port=5499' node /tmp/arch-pg.cjs; echo "exit=$?"
 */
import { pool } from '../../lib/db/src/index';
import pg from 'pg';

async function main() {
  const { rows } = await pool.query('select pg_backend_pid() as pid');
  const pid = rows[0].pid as number;
  console.log(`pool-forbindelse pid=${pid} er nu idle i puljen; listeners på 'error': ${pool.listenerCount('error')}`);
  const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await admin.connect();
  await admin.query('select pg_terminate_backend($1)', [pid]);
  await admin.end();
  console.log('backend termineret (simulerer DB-genstart/failover). Venter 1 s ...');
  setTimeout(() => { console.log('PROCESSEN OVERLEVEDE (forventet hvis pool.on("error") findes)'); process.exit(0); }, 1000);
}
main();
