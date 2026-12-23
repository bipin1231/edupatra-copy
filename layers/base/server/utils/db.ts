import type { H3Event } from 'h3'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from '~~/server/db/schema'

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

/** A new client. Scripts outside Nitro, such as the better-auth CLI, pass `url`. */
export function createDbClient(options: { url?: string } = {}) {
  return drizzle({
    connection: {
      connectionString: options.url || getConnectionString(),
    },
    schema,
    casing: 'snake_case',
  })
}

/** Takes the event only so call sites match the auth layer. */
export function useDb(_event?: H3Event) {
  return createDbClient()
}

export type DbType = ReturnType<typeof useDb>
/** The type the auth layer expects. */
export type Db = DbType
