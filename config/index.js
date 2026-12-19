import 'server-only';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema'

// Server-only: never prefix this with NEXT_PUBLIC_, or the credentials ship to the browser.
const databaseUrl = process.env.DRIZZLE_DATABASE_URL;
export const db = databaseUrl
  ? drizzle(neon(databaseUrl), { schema })
  : new Proxy({}, {
      get() {
        throw new Error("Database is not configured. Set DRIZZLE_DATABASE_URL to enable database features.");
      },
    });
