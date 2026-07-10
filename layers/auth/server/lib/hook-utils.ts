import { APIError } from 'better-auth/api'
import type { MiddlewareContext, MiddlewareOptions, User } from 'better-auth'

type Ctx = MiddlewareContext<MiddlewareOptions>

function getAllowedEmails() {
  const config = useRuntimeConfig()
  return config.auth.allowedEmails
    ?.split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean) ?? []
}

function getAllowedDomains() {
  const config = useRuntimeConfig()
  return config.auth.allowedDomains
    ?.split(',')
    .map(domain => domain.trim())
    .filter(Boolean) ?? []
}

export const allowDomains = (ctx: Ctx) => {
  const signupPaths = [
    // '/sign-up/email',
    // '/sign-in/email',
    '/sign-in/magic-link',
  ]
  if (!signupPaths.includes(ctx.path)) {
    return
  }

  const allowedDomains = getAllowedDomains()
  if (allowedDomains.length === 0 || allowedDomains.includes('*')) {
    return
  }

  const email = ctx.body?.email?.trim().toLowerCase()
  if (!email || !allowedDomains.some(domain => email.endsWith(`@${domain.toLowerCase()}`))) {
    throw new APIError('BAD_REQUEST', {
      message: 'You are not authorized to log in with this email.',
    })
  }
}

export const allowEmails = (ctx: Ctx) => {
  const signupPaths = [
    // '/sign-up/email',
    // '/sign-in/email',
    '/sign-in/magic-link',
  ]
  if (!signupPaths.includes(ctx.path)) {
    return
  }

  const allowedEmails = getAllowedEmails()
  if (allowedEmails.length === 0 || allowedEmails.includes('*')) {
    return
  }

  const email = ctx.body?.email?.trim().toLowerCase()
  if (!email || !allowedEmails.includes(email)) {
    throw new APIError('BAD_REQUEST', {
      message: 'You are not authorized to log in with this email.',
    })
  }
}

/**
 * Set admin role for email if email is in NUXT_AUTH_ADMIN_EMAILS environment variable
 * This only works for user create databaseHooks
 * @param user - User object
 * @returns User object with admin role set if email is in NUXT_AUTH_ADMIN_EMAILS environment variable
 */
export const setAdminForEmail = (user: User) => {
  const config = useRuntimeConfig()
  const adminEmails = config.auth.adminEmails?.split(',') || []
  if (adminEmails.includes(user.email)) {
    return {
      data: {
        ...user,
        role: 'admin',
      },
    }
  }
  return {
    data: user,
  }
}
