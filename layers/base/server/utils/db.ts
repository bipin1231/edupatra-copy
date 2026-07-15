import process from 'node:process'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from '~~/server/db/schema'
import 'dotenv/config'

let _db: ReturnType<typeof drizzle<typeof schema>> | undefined

function getConnectionString(): string {
  // @ts-expect-error globalThis.__env__ is not defined
  const hyperdriveBinding = process.env.HYPERDRIVE || globalThis.__env__?.HYPERDRIVE || globalThis.HYPERDRIVE
  const connectionString = hyperdriveBinding?.connectionString
    ?? process.env.NUXT_DATABASE_URL
    ?? process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error('No database connection configured. Set NUXT_DATABASE_URL in .env or HYPERDRIVE for production.')
  }

  return connectionString
}

export function useDb() {
  if (import.meta.dev) {
    if (!_db) {
      _db = drizzle({
        connection: {
          connectionString: getConnectionString(),
        },
        schema,
        casing: 'snake_case',
      })
    }
    return _db
  }

  return drizzle({
    connection: {
      connectionString: getConnectionString(),
    },
    schema,
    casing: 'snake_case',
  })
}

export type DbType = ReturnType<typeof useDb>
