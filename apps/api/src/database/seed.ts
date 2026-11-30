/**
 * npm run seed -w apps/api
 * Re-applies catalog.json (adds new products, updates changed ones). Safe to run any time.
 */
import 'reflect-metadata';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { DataSource } from 'typeorm';
import { seedCatalog } from './seed-catalog';
import { databaseOptions } from './data-source';

function loadEnv() {
  const file = resolve(process.cwd(), '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"#]*)"?\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim();
  }
}

async function main() {
  loadEnv();
  const ds = await new DataSource(databaseOptions()).initialize();
  const result = await seedCatalog(ds);
  console.log(`Seeded ${result.categories} categories and ${result.products} products.`);
  await ds.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
