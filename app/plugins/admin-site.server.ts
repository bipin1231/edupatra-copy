import { siteSettings } from '~~/server/db/schema'
import { useAdminRegistry } from '#layers/autoadmin/server/utils/registry'

export default defineNuxtPlugin(() => {
  const registry = useAdminRegistry()

  registry.register(siteSettings, {
    list: { fields: ['id', 'currentColumnTagId', 'updatedAt'] },
    formFields: ['currentColumnTagId'],
    fields: [
      { name: 'currentColumnTagId', label: 'Current column tag' },
    ],
  })
})
