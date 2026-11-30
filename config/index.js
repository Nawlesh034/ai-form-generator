import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema'

// console.log('Database URL:', process.env.NEXT_DRIZZLE_DATABASE_URL);
const databaseUrl= process.env.NEXT_PUBLIC_DRIZZLE_DATABASE_URL;
export const db = databaseUrl
  ? drizzle(neon(databaseUrl), { schema })
  : new Proxy({}, {
      get() {
        throw new Error("Database is not configured. Set NEXT_PUBLIC_DRIZZLE_DATABASE_URL to enable database features.");
      },
    });


