import { useJsonResourceRegistry } from '#layers/autoadmin/server/utils/jsonResourceRegistry'
import { createJsonStorageRepository } from '#layers/autoadmin/server/utils/jsonStorage/factory'
import { useServerAuth } from '#layers/auth/server/utils/auth'

export default defineEventHandler(async (event) => {
  if (event.method !== 'POST' && event.method !== 'PUT')
    return

  const match = getRequestURL(event).pathname.match(/\/api\/autoadmin\/json\/ads(?:\/([^/]+))?\/?$/)
  if (!match)
    return

  const session = event.context.auth ?? await useServerAuth(event).api.getSession({
    headers: event.headers,
  })
  if (!session?.user)
    return

  const body = await readBody(event)
  const slot = typeof body?.slot === 'string' ? body.slot : ''
  if (!slot)
    return

  const cfg = useJsonResourceRegistry().get('ads')
  if (!cfg || cfg.kind !== 'array')
    return

  const { parsed } = await createJsonStorageRepository(cfg.storage, 'array').read()
  const currentId = match[1] ? decodeURIComponent(match[1]) : undefined
  if (!otherAdUsesSlot(parsed, slot, currentId))
    return

  const message = `${slot} already has an ad. Each section can contain only one image.`
  throw createError({
    statusCode: 422,
    statusMessage: message,
    data: {
      message,
      errors: [{ name: 'slot', message }],
    },
  })
})
