import { assertRoleAccessAllowed } from '#layers/autoadmin/server/utils/roleHelpers'
import { useJsonResourceRegistry } from '#layers/autoadmin/server/utils/jsonResourceRegistry'

export default defineEventHandler(async (event) => {
  const ads = useJsonResourceRegistry().get('ads')
  if (!ads)
    throw createError({ statusCode: 404, statusMessage: 'Ads are not configured.' })

  assertRoleAccessAllowed(event, { roles: ads.roles }, 'update')
  const { branch } = await deployAds()
  return { ok: true, branch }
})
