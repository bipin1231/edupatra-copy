import { SignJWT, importPKCS8 } from 'jose'

const GA_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const RUN_REPORT_URL = 'https://analyticsdata.googleapis.com/v1beta'

type ServiceAccountCredentials = {
  client_email: string
  private_key: string
}

type RunReportResponse = {
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>
    metricValues?: Array<{ value?: string }>
  }>
}

/** Accepts JSON string or object (Nuxt may parse NUXT_* env vars). */
export function parseGoogleAnalyticsCredentials(value: unknown): ServiceAccountCredentials | null {
  if (value == null || value === '')
    return null

  let parsed: Partial<ServiceAccountCredentials>
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed)
      return null
    try {
      parsed = JSON.parse(trimmed) as Partial<ServiceAccountCredentials>
    }
    catch {
      return null
    }
  }
  else if (typeof value === 'object') {
    parsed = value as Partial<ServiceAccountCredentials>
  }
  else {
    return null
  }

  if (typeof parsed.client_email !== 'string' || typeof parsed.private_key !== 'string')
    return null

  return {
    client_email: parsed.client_email,
    private_key: parsed.private_key.replace(/\\n/g, '\n'),
  }
}

async function getAccessToken(credentials: ServiceAccountCredentials): Promise<string> {
  const key = await importPKCS8(credentials.private_key, 'RS256')
  const now = Math.floor(Date.now() / 1000)
  const assertion = await new SignJWT({ scope: GA_SCOPE })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(credentials.client_email)
    .setSubject(credentials.client_email)
    .setAudience(TOKEN_URL)
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key)

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw createError({
      statusCode: 502,
      statusMessage: `Google OAuth token request failed: ${body}`,
    })
  }

  const data = await response.json() as { access_token?: string }
  if (!data.access_token) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Google OAuth token response missing access_token',
    })
  }

  return data.access_token
}

/** Root article slug from GA pagePath (`/my-article` → `my-article`). */
export function pagePathToSlug(pagePath: string): string | null {
  const path = pagePath.split('?')[0]?.split('#')[0]?.replace(/^\/+|\/+$/g, '') ?? ''
  if (!path || path.includes('/'))
    return null
  return path
}

/** Page views by slug for the date range, sorted most-viewed first. */
export async function fetchPageViewsByPath(opts: {
  propertyId: string
  credentials: unknown
  startDate?: string
  endDate?: string
  limit?: number
}): Promise<Array<{ slug: string, views: number }>> {
  const credentials = parseGoogleAnalyticsCredentials(opts.credentials)
  if (!credentials) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Invalid Google Analytics service account credentials JSON',
    })
  }

  const accessToken = await getAccessToken(credentials)
  const limit = opts.limit ?? 500

  const response = await fetch(
    `${RUN_REPORT_URL}/properties/${encodeURIComponent(opts.propertyId)}:runReport`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dateRanges: [{
          startDate: opts.startDate ?? '15daysAgo',
          endDate: opts.endDate ?? 'today',
        }],
        dimensions: [{ name: 'pagePath' }],
        metrics: [{ name: 'screenPageViews' }],
        orderBys: [{
          desc: true,
          metric: { metricName: 'screenPageViews' },
        }],
        limit: String(limit),
      }),
    },
  )

  if (!response.ok) {
    const body = await response.text()
    throw createError({
      statusCode: 502,
      statusMessage: `Google Analytics runReport failed: ${body}`,
    })
  }

  const data = await response.json() as RunReportResponse
  const totals = new Map<string, number>()

  for (const row of data.rows ?? []) {
    const pagePath = row.dimensionValues?.[0]?.value ?? ''
    const slug = pagePathToSlug(pagePath)
    if (!slug)
      continue
    const views = Number.parseInt(row.metricValues?.[0]?.value ?? '0', 10)
    if (!Number.isFinite(views) || views <= 0)
      continue
    totals.set(slug, (totals.get(slug) ?? 0) + views)
  }

  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([slug, views]) => ({ slug, views }))
}
