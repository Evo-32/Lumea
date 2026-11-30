import { mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import type { DataSourceOptions } from 'typeorm';
import { ENTITIES } from './entities';

/**
 * One place that decides which database to use.
 *  - DB_TYPE=sqlite (default): a file at DB_PATH, created automatically. Uses sql.js (pure JavaScript,
 *    nothing to compile or install), so it works the same on Windows, macOS and Linux.
 *  - DB_TYPE=postgres: uses DATABASE_URL. Recommended for production.
 */
export function databaseOptions(env: Record<string, string | undefined> = process.env): DataSourceOptions {
  const synchronize = (env.DB_SYNCHRONIZE ?? 'true') === 'true';

  if (env.DB_TYPE === 'postgres') {
    return {
      type: 'postgres',
      url: env.DATABASE_URL,
      entities: ENTITIES,
      synchronize,
    };
  }

  const location = resolve(process.cwd(), env.DB_PATH ?? 'data/lumea.sqlite');
  mkdirSync(dirname(location), { recursive: true });
  return {
    type: 'sqljs',
    location,
    autoSave: true,
    entities: ENTITIES,
    synchronize,
  };
}
