import type { RouteLocationRaw } from 'vue-router'

import { useEditorPendingUploads } from '#layers/autoadmin/components/editor/FileUpload'

function toTitleCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

function slugify(str: string): string {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/[^\w-]+/g, '') // Remove all non-word chars except hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-+/, '') // Trim hyphens from start
    .replace(/-+$/, '') // Trim hyphens from end
}

export async function useAdminForm(
  modelKey: string,
  mode: 'create' | 'update',
  setTitle: boolean = true,
  options?: { listModelKey?: string },
) {
  const config = useRuntimeConfig()
  const apiPrefix = config.public.autoadmin.apiPrefix
  const route = useRoute()
  const router = useRouter()
  const toast = useToast()
  const form = useTemplateRef<{
    setErrors: (errors: Array<{ name: string, message: string }>) => void
    errors?: Array<unknown>
    validate: (options?: { name?: string, silent?: boolean }) => Promise<void>
  }>('form')
  const loading = ref(false)
  const pendingUploads = useEditorPendingUploads()

  const listModelKey = options?.listModelKey ?? modelKey
  const returnTo = route.query.returnTo
  const hasSafeReturnTo = typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')
  const listPath: RouteLocationRaw = hasSafeReturnTo
    ? returnTo
    : { name: 'autoadmin-list', params: { modelKey: listModelKey } }

  // Get lookupValue for update mode
  const lookupValue = mode === 'update'
    ? (route.params.lookupValue as string).replace(/\/$/, '')
    : undefined

  // Fetch formspec based on mode
  const formspecUrl = mode === 'create'
    ? `${apiPrefix}/formspec/${modelKey}`
    : `${apiPrefix}/formspec/${modelKey}/update/${lookupValue}`

  const formspecKey = mode === 'create'
    ? `formspec-${modelKey}`
    : `formspec-update-${modelKey}-${lookupValue}`

  // Set page title (safe before any await)
  if (setTitle) {
    useHead({
      title: mode === 'create'
        ? `${toTitleCase(modelKey)} > Create`
        : `${toTitleCase(modelKey)} > Update ${lookupValue}`,
    })
  }

  // IMPORTANT:
  // We `await useFetch` so SSR renders with populated `spec` + `state`,
  // preventing “empty first render” + hydration mismatches.
  const { data, error, pending } = await useFetch<{ spec: FormSpec, values?: Record<string, unknown> }>(formspecUrl, {
    key: formspecKey,
  })

  if (error.value) {
    throw createError({
      statusCode: error.value.statusCode,
      statusMessage: error.value.statusMessage,
    })
  }

  const spec = data.value!.spec

  const endpoint = spec.endpoint
  if (!endpoint) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Endpoint must be provided.',
    })
  }

  // Initialize state (SSR-safe: this runs after `await useFetch`)
  const initialState: Record<string, unknown> = {}

  if (mode === 'update' && data.value?.values) {
    Object.assign(initialState, data.value.values)
  }
  else if (spec.values) {
    Object.assign(initialState, spec.values)
  }
  else if (spec.fields) {
    for (const field of spec.fields) {
      if (field.defaultValue !== undefined) {
        initialState[field.name] = field.defaultValue
      }
    }
  }

  const state = reactive(initialState) as Record<string, unknown>

  // Auto-generate slugs based on slugFields configuration
  if (mode === 'create' && spec.slugFields) {
    for (const [slugField, sourceFields] of Object.entries(spec.slugFields)) {
      // Watch the source fields and update the slug field when they change
      watch(
        () => sourceFields?.map(field => state[field]).filter(Boolean),
        async (values) => {
          if (values && values.length > 0) {
            // If any value is a Date, use toISOString and extract date part, else .toString()
            const slugSource = values.map((v) => {
              if (v instanceof Date && typeof v.toISOString === 'function') {
                return v.toISOString().split('T')[0]
              }
              return String(v)
            }).join(' ')
            const nextSlug = slugify(slugSource)
            if (state[slugField] !== nextSlug) {
              state[slugField] = nextSlug
            }
          }
          else if (state[slugField]) {
            state[slugField] = ''
          }
          // Re-validate the slug field if there is an error
          await form.value?.validate({ name: slugField, silent: true })
        },
        { immediate: true },
      )
    }
  }

  interface ApiErrorResponse {
    statusCode: number
    statusMessage: string
    stack: string[]
    data?: {
      message?: string
      errors?: {
        name: string
        message: string
      }[]
    }
  }

  const handleError = (error: Error) => {
    if (error instanceof Error) {
      if ('data' in error) {
        const errorData = error.data as ApiErrorResponse
        if (errorData.data?.errors) {
          form.value?.setErrors(errorData.data.errors)
          // Return not to show toast
          // Return only if all values for name key on errors match the name of a field in the form
          // Because the error may not bind to a field in the form and user may not see it
          if (errorData.data.errors.every(err => spec.fields?.some(field => field.name === err.name))) {
            return
          }
        }
      }
      toast.add({ title: 'Error', description: `Failed to save: ${getErrorMessageFromError(error)}`, color: 'error' })
    }
  }

  const performSave = async (onSave?: (data: Record<string, unknown>) => void) => {
    if (pendingUploads.value > 0) {
      toast.add({ title: 'Please wait', description: 'File uploads are still in progress.', color: 'warning' })
      return
    }
    loading.value = true
    try {
      const response = await $fetch<{ success: boolean, data: Record<string, unknown> }>(endpoint, {
        method: mode === 'create' ? 'POST' : 'PUT',
        body: state,
      })

      if (response.success) {
        const description = mode === 'create' ? 'Created successfully.' : 'Updated successfully.'
        toast.add({ title: 'Success', description, color: 'success' })
        await router.push(listPath)
        if (onSave) {
          onSave(response.data)
        }
      }
    }
    catch (error) {
      handleError(error as Error)
    }
    finally {
      loading.value = false
    }
  }

  const getField = (name: string) => {
    return spec.fields.find(field => field.name === name) as FieldSpec
  }

  return {
    spec,
    state,
    form,
    loading,
    pendingUploads,
    listPath,
    lookupValue,
    performSave,
    mode,
    pending,
    getField,
  }
}
