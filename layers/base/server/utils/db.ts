import { drizzle as drizzleD1 } from 'drizzle-orm/d1'
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres'
import * as schema from '~~/server/db/schema'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

function isPostgresUrl(databaseUrl: string) {
  return databaseUrl.startsWith('postgres://') || databaseUrl.startsWith('postgresql://')
}

let _db: NodePgDatabase<typeof schema>

export function useDb() {
  if (!_db) {
    // const dbBinding = useEvent().context.cloudflare?.env?.DB
    // @ts-expect-error globalThis.__env__ is not defined
    const dbBinding = process.env.DB || globalThis.__env__?.DB || globalThis.DB
    if (dbBinding) {
      _db = drizzleD1(dbBinding, {
        casing: 'snake_case',
        schema,
        // logger: true,
      }) as unknown as NodePgDatabase<typeof schema>
    }
    else {
      const databaseUrl = process.env.NUXT_DATABASE_URL
      if (databaseUrl) {
        if (isPostgresUrl(databaseUrl)) {
          _db = drizzlePg({
            connection: {
              connectionString: databaseUrl,
            },
            casing: 'snake_case',
            schema,
            // logger: true,
          })
        }
        else {
          throw new Error(
            `Unsupported database URL for useDb(). Expected PostgreSQL, got: ${databaseUrl.split(':')[0]}:`,
          )
        }
      }
      else {
        console.error('No db binding or configuration found.')
      }
    }
  }
  return _db
}

export type DbType = ReturnType<typeof useDb>
