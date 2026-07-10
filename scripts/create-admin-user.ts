/**
 * Create or update an admin user with email/password credentials.
 *
 * Usage:
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=secret ADMIN_NAME=Admin pnpm db:create-admin
 *
 * Required env:
 *   NUXT_DATABASE_URL
 *   ADMIN_EMAIL
 *   ADMIN_PASSWORD
 *   ADMIN_NAME
 */
import process from 'node:process'
import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { hashPassword } from 'better-auth/crypto'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { accounts, users } from '../server/db/auth_schema'
import 'dotenv/config'

const { Pool } = pg

function requireEnv(name: string) {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`${name} is required`)
  }
  return value
}

async function upsertAdminUser(
  email: string,
  password: string,
  name: string,
) {
  const databaseUrl = requireEnv('NUXT_DATABASE_URL')
  const pool = new Pool({ connectionString: databaseUrl })
  const db = drizzle(pool, { casing: 'snake_case' })
  const hashedPassword = await hashPassword(password)

  try {
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1)

    if (existingUser) {
      const [credentialAccount] = await db
        .select()
        .from(accounts)
        .where(and(eq(accounts.userId, existingUser.id), eq(accounts.providerId, 'credential')))
        .limit(1)

      if (credentialAccount) {
        await db
          .update(accounts)
          .set({
            password: hashedPassword,
            updatedAt: new Date(),
          })
          .where(eq(accounts.id, credentialAccount.id))
      }
      else {
        await db.insert(accounts).values({
          id: randomUUID(),
          accountId: existingUser.id,
          providerId: 'credential',
          userId: existingUser.id,
          password: hashedPassword,
        })
      }

      await db
        .update(users)
        .set({
          name,
          role: 'admin',
          updatedAt: new Date(),
        })
        .where(eq(users.id, existingUser.id))

      console.log(`Updated admin user: ${email}`)
      return
    }

    const userId = randomUUID()

    await db.insert(users).values({
      id: userId,
      name,
      email,
      emailVerified: true,
      role: 'admin',
    })

    await db.insert(accounts).values({
      id: randomUUID(),
      accountId: userId,
      providerId: 'credential',
      userId,
      password: hashedPassword,
    })

    console.log(`Created admin user: ${email}`)
  }
  finally {
    await pool.end()
  }
}

async function main() {
  const email = requireEnv('ADMIN_EMAIL').toLowerCase()
  const password = requireEnv('ADMIN_PASSWORD')
  const name = requireEnv('ADMIN_NAME')

  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters')
  }

  await upsertAdminUser(email, password, name)

  const adminEmails = process.env.NUXT_AUTH_ADMIN_EMAILS
    ?.split(',')
    .map(value => value.trim().toLowerCase())
    .filter(Boolean) ?? []

  if (adminEmails.length > 0 && !adminEmails.includes(email)) {
    console.warn(`Warning: add ${email} to NUXT_AUTH_ADMIN_EMAILS to allow login when email allowlisting is enabled.`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
