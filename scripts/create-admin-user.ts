/**
 * Create or update an admin user for magic-link login.
 *
 * Usage:
 *   ADMIN_EMAIL=admin@example.com ADMIN_NAME=Admin pnpm db:create-admin
 *
 * Required env:
 *   NUXT_DATABASE_URL
 *   ADMIN_EMAIL
 *   ADMIN_NAME
 */
import process from 'node:process'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { users } from '../server/db/auth_schema'
import 'dotenv/config'

const { Pool } = pg

function requireEnv(name: string) {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`${name} is required`)
  }
  return value
}

async function upsertAdminUser(email: string, name: string) {
  const databaseUrl = requireEnv('NUXT_DATABASE_URL')
  const pool = new Pool({ connectionString: databaseUrl })
  const db = drizzle(pool, { casing: 'snake_case' })

  try {
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1)

    if (existingUser) {
      await db
        .update(users)
        .set({
          name,
          role: 'admin',
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existingUser.id))

      console.log(`Updated admin user: ${email}`)
      return
    }

    await db.insert(users).values({
      id: randomUUID(),
      name,
      email,
      emailVerified: true,
      role: 'admin',
    })

    console.log(`Created admin user: ${email}`)
  }
  finally {
    await pool.end()
  }
}

// Password-based admin bootstrap is disabled while email/password login is off.
// async function upsertAdminUserWithPassword(
//   email: string,
//   password: string,
//   name: string,
// ) {
//   const databaseUrl = requireEnv('NUXT_DATABASE_URL')
//   const pool = new Pool({ connectionString: databaseUrl })
//   const db = drizzle(pool, { casing: 'snake_case' })
//   const hashedPassword = await hashPassword(password)
//   ...
// }

async function main() {
  const email = requireEnv('ADMIN_EMAIL').toLowerCase()
  const name = requireEnv('ADMIN_NAME')

  await upsertAdminUser(email, name)

  const adminEmails = process.env.NUXT_AUTH_ADMIN_EMAILS
    ?.split(',')
    .map(value => value.trim().toLowerCase())
    .filter(Boolean) ?? []

  if (adminEmails.length > 0 && !adminEmails.includes(email)) {
    console.warn(`Warning: add ${email} to NUXT_AUTH_ADMIN_EMAILS to allow magic-link login when email allowlisting is enabled.`)
  }
  else {
    console.log('Admin can sign in via magic link at /login')
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
