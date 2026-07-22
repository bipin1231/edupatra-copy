<script setup lang="ts">
import { z } from 'zod'

const props = defineProps<{
  modelKey: string
  mode: 'create' | 'update'
}>()

const emit = defineEmits<{
  save: [data: Record<string, unknown>]
}>()

useHead({
  title: props.mode === 'create'
    ? `Article - Create`
    : `Article - Update ${useRoute().params.lookupValue}`,
})

const {
  spec,
  state,
  form,
  loading,
  listPath,
  performSave,
  getField,
} = await useAdminForm(props.modelKey, props.mode, false)

const featureImageUploader = useTemplateRef('featureImageUploader')

// Computed values for available images
const headerImage = computed(() => extractImageUrl(state.headerImage))
const contentImage = computed(() => extractFirstImageUrlFromContent(state.content))

// Keep featureImageFromContent in sync
watch(contentImage, (url) => {
  state.featureImageFromContent = url
}, { immediate: true })

// Track if we're programmatically setting featureImage (to avoid treating our own changes as manual uploads)
const isSettingFeatureImageProgrammatically = ref(false)

// When user manually uploads an image directly to featureImage, set source to Upload
// When uploaded file is cleared and source is Upload, fallback to Header/Content or None
watch(() => state.featureImage, (newValue, oldValue) => {
  // Skip if we're setting it programmatically
  if (isSettingFeatureImageProgrammatically.value) {
    return
  }

  const source = state.featureImageSource as string | undefined

  // If featureImage was cleared and source is Upload, fallback to Header/Content or None
  if (!newValue && source === 'Upload' && oldValue) {
    isSettingFeatureImageProgrammatically.value = true
    if (headerImage.value) {
      state.featureImageSource = 'Header'
      state.featureImage = headerImage.value
    }
    else if (contentImage.value) {
      state.featureImageSource = 'Content'
      state.featureImage = contentImage.value
    }
    else {
      state.featureImageSource = 'None'
      state.featureImage = undefined
    }
    isSettingFeatureImageProgrammatically.value = false
    // Clear the file input path memory to allow reuploading last file
    const uploader = featureImageUploader.value
    // Using any as the component type structure is complex to type accurately
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const uploaderInstance = uploader as any
    if (uploaderInstance && uploaderInstance.fileInput?.inputRef) {
      uploaderInstance.fileInput.inputRef.value = ''
    }
    return
  }

  // If featureImage was set to a new value and doesn't match header/content images, it's a manual upload
  if (newValue && newValue !== oldValue) {
    const matchesHeader = newValue === headerImage.value
    const matchesContent = newValue === contentImage.value

    // If it doesn't match header or content, treat as manual upload
    if (!matchesHeader && !matchesContent) {
      state.featureImageSource = 'Upload'
    }
  }
})

// Auto-detect feature image source with priority: Upload > Header > Content
watchEffect(() => {
  const source = state.featureImageSource as string | undefined
  const hasFeatureImage = Boolean(state.featureImage)
  const hasHeader = Boolean(headerImage.value)
  const hasContent = Boolean(contentImage.value)

  // Don't change if source is Upload - it's user-managed
  if (source === 'Upload' && hasFeatureImage) {
    return
  }

  // Priority: Header > Content
  // If header becomes available and source is Content or None, switch to Header
  if (hasHeader && (source === 'Content' || !source || source === 'None')) {
    isSettingFeatureImageProgrammatically.value = true
    state.featureImageSource = 'Header'
    state.featureImage = headerImage.value
    isSettingFeatureImageProgrammatically.value = false
    return
  }

  // If current source is valid, update featureImage accordingly
  if (source === 'Header' && hasHeader) {
    isSettingFeatureImageProgrammatically.value = true
    state.featureImage = headerImage.value
    isSettingFeatureImageProgrammatically.value = false
    return
  }
  if (source === 'Content' && hasContent) {
    isSettingFeatureImageProgrammatically.value = true
    state.featureImage = contentImage.value
    isSettingFeatureImageProgrammatically.value = false
    return
  }

  // Auto-detect when source is None or invalid (priority: Header > Content)
  if (!source || source === 'None' || (source === 'Header' && !hasHeader) || (source === 'Content' && !hasContent)) {
    isSettingFeatureImageProgrammatically.value = true
    if (hasHeader) {
      state.featureImageSource = 'Header'
      state.featureImage = headerImage.value
    }
    else if (hasContent) {
      state.featureImageSource = 'Content'
      state.featureImage = contentImage.value
    }
    else {
      state.featureImageSource = 'None'
      state.featureImage = undefined
    }
    isSettingFeatureImageProgrammatically.value = false
  }
})

// Auto-generate excerpt when generateExcerpt is enabled
watch([() => state.generateExcerpt, () => state.content], ([generateExcerpt, content]) => {
  if (!generateExcerpt) return

  const generatedExcerpt = generateExcerptFromContent(content)
  if (generatedExcerpt !== undefined) {
    state.excerpt = generatedExcerpt
  }
}, { immediate: true })

// Manually handled fields
const hideField = (field: { name: string, type: string }) => {
  if (['excerpt', 'featureImage', 'generateExcerpt', 'featureImageSource', 'slug'].includes(field.name)) {
    return true
  }
  return false
}

// Simple Zod schema for article form
const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  slug: z.string().min(1, 'Slug is required'),
  content: z.string().min(1, 'Content is required'),
  featureImageSource: z.enum(['None', 'Header', 'Content', 'Upload']),
  generateExcerpt: z.boolean().optional(),
  published: z.boolean().optional(),
  publishedAt: z.union([z.string(), z.date(), z.number(), z.null()]).optional(),
})

const handleSave = () => {
  if (state.published && !state.publishedAt) {
    state.publishedAt = new Date()
  }
  performSave((data) => {
    emit('save', data)
  })
}

const excerptField = getField('excerpt')
const featureImageField = getField('featureImage')
const generateExcerptField = getField('generateExcerpt')
const slugField = getField('slug')
</script>

<template>
  <AutoAdmin>
    <div class="flex items-center mb-6">
      <UTooltip text="Back to Articles">
        <UButton
          class="mr-1"
          color="neutral"
          variant="ghost"
          :to="listPath"
        >
          <UIcon name="i-lucide-chevron-left" />
        </UButton>
      </UTooltip>
      <h1
        v-if="props.mode === 'create'"
        class="text-3xl font-bold"
      >
        New Article
      </h1>
      <h1
        v-else
        class="text-3xl font-bold"
      >
        Update Article
      </h1>
    </div>

    <UForm
      ref="form"
      :schema="schema"
      :state="state"
      @submit="handleSave()"
    >
      <div class="flex flex-wrap">
        <template
          v-for="field in spec.fields"
          :key="field.name"
        >
          <template v-if="hideField(field)" />
          <AutoFormField
            v-else
            v-model="state[field.name]"
            :field="field"
            :form="form"
          />
        </template>
        <div class="w-full pt-6 mt-4">
          <h2 class="text-xl font-semibold mb-4 text-neutral-800 dark:text-neutral-200">
            Advanced Settings
          </h2>

          <div class="mb-6">
            <AutoFormField
              v-model="state.slug"
              :field="slugField"
              :form="form"
            />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Excerpt Section -->
            <div class="space-y-4 p-5 rounded-lg border border-neutral-200 dark:border-neutral-700 shadow-sm dark:shadow-none">
              <div>
                <h3 class="text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  Excerpt
                </h3>
                <p class="text-sm text-neutral-600 dark:text-neutral-400">
                  A short summary of the article used in lists and search results.
                </p>
              </div>

              <AutoFormField
                v-model="state.generateExcerpt"
                class="flex flex-row-reverse items-center justify-end gap-2 pb-0 mb-0"
                :field="generateExcerptField"
                :form="form"
              />

              <div v-if="state.generateExcerpt">
                <div class="text-sm text-neutral-700 dark:text-neutral-300 italic p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-600 rounded">
                  {{ state.excerpt || 'Excerpt will be generated from content...' }}
                </div>
              </div>
              <div v-else>
                <AutoFormField
                  v-model="state.excerpt"
                  :field="excerptField"
                  :form="form"
                />
              </div>
            </div>

            <!-- Feature Image Section -->
            <div class="space-y-4 p-5 rounded-lg border border-neutral-200 dark:border-neutral-700 shadow-sm dark:shadow-none">
              <div class="flex items-center justify-between">
                <div>
                  <h3 class="text-lg font-medium text-neutral-700 dark:text-neutral-300">
                    Feature Image
                  </h3>
                  <p class="text-sm text-neutral-600 dark:text-neutral-400">
                    The image displayed in article list and social media sharing cards.
                  </p>
                </div>
              </div>

              <UBadge
                v-if="state.featureImageSource !== 'None'"
                color="neutral"
                variant="subtle"
              >
                Source: {{ state.featureImageSource }}
              </UBadge>

              <div class="relative">
                <Uploader
                  ref="featureImageUploader"
                  v-model="state.featureImage as string | undefined"
                  :enable-clear="state.featureImageSource === 'Upload'"
                  type="image"
                  :attrs="featureImageField.inputAttrs"
                  :config="featureImageField.fileConfig"
                  :label="featureImageField.label ?? 'Feature Image'"
                  :name="featureImageField.name"
                />

                <div class="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <p v-if="state.featureImageSource === 'Content'">
                    <UIcon
                      name="i-lucide-info"
                      class="align-text-bottom mr-1"
                    />
                    Auto-selected from your article content.
                  </p>
                  <p v-else-if="state.featureImageSource === 'Header'">
                    <UIcon
                      name="i-lucide-info"
                      class="align-text-bottom mr-1"
                    />
                    Using the image uploaded to the Header Image field.
                  </p>
                  <p v-else-if="state.featureImageSource === 'Upload'">
                    <UIcon
                      name="i-lucide-info"
                      class="align-text-bottom mr-1"
                    />
                    Using the manually uploaded image above.
                  </p>
                  <p v-else>
                    <UIcon
                      name="i-lucide-info"
                      class="align-text-bottom mr-1"
                    />
                    No feature image available from content, header image, or upload.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="flex items-center justify-between mt-8">
        <UButton
          color="neutral"
          type="submit"
          variant="solid"
          :class="{ 'cursor-not-allowed': loading || form?.errors?.length }"
          :disabled="loading || !!form?.errors?.length"
        >
          {{ loading ? props.mode === 'create' ? 'Creating...' : 'Updating...' : props.mode === 'create' ? 'Create' : 'Update' }}
        </UButton>
        <UButton
          color="neutral"
          variant="soft"
          :to="listPath"
        >
          Cancel
        </UButton>
      </div>
    </UForm>
  </AutoAdmin>
</template>
