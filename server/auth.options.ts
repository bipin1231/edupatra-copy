import type { BetterAuthOptions } from 'better-auth'

export default {
  advanced: {
    // Cloudflare sets this to the client IP, so rate limits are per client.
    ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
  },
} satisfies BetterAuthOptions
