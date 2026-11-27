import { execSync } from 'node:child_process';
import path from 'node:path';
import { Client } from 'pg';
import { loadTestEnv } from './test-env';

/** Recrea la BD de pruebas y aplica las migraciones antes de la suite de integración. */
export default async function globalSetup(): Promise<void> {
  const testUrl = new URL(loadTestEnv());
  const dbName = testUrl.pathname.slice(1);
  const adminUrl = new URL(testUrl);
  adminUrl.pathname = '/postgres';

  const client = new Client({ connectionString: adminUrl.toString() });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  await client.query(`CREATE DATABASE "${dbName}"`);
  await client.end();

  execSync('npx prisma migrate deploy', {
    cwd: path.resolve(__dirname, '../..'),
    env: { ...process.env, DATABASE_URL: testUrl.toString() },
    stdio: 'ignore',
  });
}
