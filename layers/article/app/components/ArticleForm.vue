<script setup lang="ts">
import { useAdminClient } from '#layers/autoadmin/composables/adminClient'
import { z } from 'zod'

const props = defineProps<{
  modelKey: string
  /** List to return to after save / cancel (defaults to `modelKey`). */
  listModelKey?: string
  mode: 'create' | 'update'
}>()

const emit = defineEmits<{
  save: [data: Record<string, unknown>]
}>()

useHead({
  title:
    props.mode === 'create'
      ? `Article - Create`
      : `Article - Update ${useRoute().params.lookupValue}`,
})

const {
  spec,
  state,
  form,
  loading,
  pendingUploads,
  listPath,
  performSave,
  getField,
} = await useAdminForm(props.modelKey, props.mode, false, {
  listModelKey: props.listModelKey,
})

const listLabel = computed(() =>
  (props.listModelKey ?? props.modelKey) === 'article-drafts'
    ? 'Drafts'
    : 'Articles',
)

// AutoFormField resolves modelKey from route params, which custom article pages
// don't have. Merge client-side rich-text config (extensions, toolbar items)
// into each rich-text field's inputAttrs so they reach the editor directly.
if (import.meta.client) {
  const { getRichTextConfig } = useAdminClient()
  for (const field of spec.fields) {
    if (field.type !== 'rich-text') continue
    const cfg = getRichTextConfig(props.modelKey, field.name)
    if (!cfg) continue
    const existing = field.inputAttrs ?? {}
    field.inputAttrs = {
      ...existing,
      ...cfg,
      extensions: [...(existing.extensions ?? []), ...(cfg.extensions ?? [])],
      extraFixedToolbarItems: [
        ...(existing.extraFixedToolbarItems ?? []),
        ...(cfg.extraFixedToolbarItems ?? []),
      ],
      extraBubbleToolbarItems: [
        ...(existing.extraBubbleToolbarItems ?? []),
        ...(cfg.extraBubbleToolbarItems ?? []),
      ],
    }
  }
}

const featureImageUploader = useTemplateRef('featureImageUploader')

// Computed values for available images
const headerImage = computed(() => extractImageUrl(state.headerImage))
const contentImage = computed(() =>
  extractFirstImageUrlFromContent(state.content),
)

/** Preview-only SVG from title — never written to storage. */
const generatedThumb = computed(() => {
  const title = typeof state.title === 'string' ? state.title.trim() : ''
  return title ? articleThumb(title) : ''
})

// Keep featureImageFromContent in sync
watch(
  contentImage,
  (url) => {
    state.featureImageFromContent = url
  },
  { immediate: true },
)

// Track if we're programmatically setting featureImage (to avoid treating our own changes as manual uploads)
const isSettingFeatureImageProgrammatically = ref(false)

// When user manually uploads an image directly to featureImage, set source to Upload
// When uploaded file is cleared and source is Upload, fallback to Header/Content or None
watch(
  () => state.featureImage,
  (newValue, oldValue) => {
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
      } else if (contentImage.value) {
        state.featureImageSource = 'Content'
        state.featureImage = contentImage.value
      } else {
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
  },
)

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
  if (
    !source ||
    source === 'None' ||
    (source === 'Header' && !hasHeader) ||
    (source === 'Content' && !hasContent)
  ) {
    isSettingFeatureImageProgrammatically.value = true
    if (hasHeader) {
      state.featureImageSource = 'Header'
      state.featureImage = headerImage.value
    } else if (hasContent) {
      state.featureImageSource = 'Content'
      state.featureImage = contentImage.value
    } else {
      state.featureImageSource = 'None'
      state.featureImage = undefined
    }
    isSettingFeatureImageProgrammatically.value = false
  }
})

// Auto-generate excerpt when generateExcerpt is enabled
watch(
  [() => state.generateExcerpt, () => state.subtitle, () => state.content],
  ([generateExcerpt, subtitle, content]) => {
    if (!generateExcerpt) return

    const subtitleText = typeof subtitle === 'string' ? subtitle.trim() : ''
    const generatedExcerpt = subtitleText || generateExcerptFromContent(content)
    if (generatedExcerpt !== undefined) {
      state.excerpt = generatedExcerpt
    }
  },
  { immediate: true },
)

// Manually handled fields
const hideField = (field: { name: string; type: string }) => {
  if (
    [
      'excerpt',
      'featureImage',
      'featureContent',
      'generateExcerpt',
      'featureImageSource',
      'slug',
      'published',
    ].includes(field.name)
  ) {
    return true
  }
  return false
}

// Optional text from DB can be null — use nullish(), not optional(), or Zod rejects null.
const optionalString = z.string().nullish()

// Simple Zod schema for article form
const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  subtitle: optionalString,
  byline: optionalString,
  headerImageCaption: optionalString,
  featureContent: optionalString,
  slug: z.string().min(1, 'Slug is required'),
  content: z.string().min(1, 'Content is required'),
  featureImageSource: z.enum(['None', 'Header', 'Content', 'Upload']),
  generateExcerpt: z.boolean().optional(),
  published: z.boolean().optional(),
  publishedAt: z.union([z.string(), z.date(), z.number(), z.null()]).optional(),
})

/** Snapshot after formspec load — drives draft vs published button pair on update. */
const wasPublishedOnLoad = props.mode === 'update' && Boolean(state.published)

/** Create, or update of a draft: “Save as Draft”. Update of a live article: “Unpublish to Draft”. */
const usesSaveAsDraftLabel = props.mode === 'create' || !wasPublishedOnLoad

/** Update of a live article: primary action is “Update” (outline), not “Publish” (solid). */
const usesUpdateLabel = props.mode === 'update' && wasPublishedOnLoad

const saveIntent = ref<'publish' | 'draft' | null>(null)
const savingAction = ref<'publish' | 'draft' | null>(null)

const saveButtonsBusy = computed(
  () => loading.value || pendingUploads.value > 0 || savingAction.value != null,
)

async function queueSave(intent: 'publish' | 'draft') {
  savingAction.value = intent
  saveIntent.value = intent
  try {
    const api = form.value as
      | { submit?: () => Promise<void> }
      | null
      | undefined
    await api?.submit?.()
  } finally {
    savingAction.value = null
    saveIntent.value = null
  }
}

async function handleFormSubmit() {
  const intent = saveIntent.value ?? 'publish'
  if (intent === 'publish') {
    state.published = true
    if (!state.publishedAt) state.publishedAt = new Date()
  } else {
    state.published = false
    state.publishedAt = undefined
  }

  await performSave((data) => {
    emit('save', data)
  })
}

const excerptField = getField('excerpt')
const featureImageField = getField('featureImage')
const featureContentField = getField('featureContent')
const generateExcerptField = getField('generateExcerpt')
const slugField = getField('slug')
const headerImageField = getField('headerImage')
</script>

<template>
  <AutoAdmin>
    <div class="flex flex-wrap items-center mb-6 gap-2">
      <UTooltip :text="`Back to ${listLabel}`">
        <UButton
          class="mr-1 shrink-0"
          color="neutral"
          variant="ghost"
          :to="listPath"
        >
          <UIcon name="i-lucide-chevron-left" />
        </UButton>
      </UTooltip>
      <h1
        v-if="props.mode === 'create'"
        class="min-w-0 flex-1 truncate text-3xl font-bold"
      >
        New Article
      </h1>
      <h1 v-else class="min-w-0 truncate text-3xl font-bold">Update Article</h1>

      <div v-if="props.mode === 'update'" class="flex-1" />

      <UButton
        v-if="props.mode === 'update' && spec.viewOnSiteUrl"
        color="neutral"
        variant="outline"
        icon="i-lucide-external-link"
        label="View on site"
        :to="spec.viewOnSiteUrl"
        target="_blank"
        external
      />
      <UButton
        v-if="props.mode === 'update' && spec.historyPath"
        color="neutral"
        variant="outline"
        icon="i-lucide-history"
        label="History"
        :to="spec.historyPath"
      />
    </div>

    <UForm
      ref="form"
      :schema="schema"
      :state="state"
      @submit="handleFormSubmit"
    >
      <div class="flex flex-wrap">
        <template v-for="field in spec.fields" :key="field.name">
          <template v-if="hideField(field)" />
          <div
            v-else-if="field.name === 'headerImage' && headerImageField"
            :key="field.name"
            class="md:w-1/2"
          >
            <template v-if="!headerImage && generatedThumb">
              <img
                :src="generatedThumb"
                :alt="String(state.title || 'Header preview')"
                class="mb-1 aspect-[1200/628] w-full border border-dashed border-neutral-300 object-cover dark:border-neutral-600"
              >
              <p class="mb-2 text-xs text-neutral-500 dark:text-neutral-400">
                Upload an image below to replace this preview.
              </p>
            </template>
            <AutoFormField
              v-model="state.headerImage"
              :field="headerImageField"
              :form="form"
            />
          </div>
          <AutoFormField
            v-else
            v-model="state[field.name]"
            :field="field"
            :form="form"
          />
        </template>
        <details class="w-full pt-6 mt-4 advanced-details">
          <summary
            class="cursor-pointer select-none flex items-center justify-between gap-3 text-xl font-semibold mb-4 text-neutral-800 dark:text-neutral-200"
          >
            <span>Advanced Settings</span>
            <UIcon
              name="i-lucide-chevron-down"
              class="chev size-5 transition-transform"
            />
          </summary>

          <div>
            <div class="mb-6">
              <AutoFormField
                v-model="state.slug"
                :field="slugField"
                :form="form"
              />
            </div>

            <!-- Feature content: replaces header image on public article when set -->
            <div class="mb-6">
              <AutoFormField
                v-model="state.featureContent"
                :field="featureContentField"
                :form="form"
                help="Optional rich content (like video) shown in place of the header image on the article page."
              />
              <p class="text-xs text-neutral-600 dark:text-neutral-400 -mt-3">
                Optional rich content (like video) shown in place of the header
                image on the article page.
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <!-- Excerpt Section -->
              <div
                class="space-y-4 p-5 border border-neutral-200 dark:border-neutral-700 shadow-sm dark:shadow-none"
              >
                <div>
                  <h3
                    class="text-lg font-medium text-neutral-900 dark:text-neutral-100"
                  >
                    Excerpt
                  </h3>
                  <p class="text-xs text-neutral-600 dark:text-neutral-400">
                    A short summary of the article used in lists and search
                    results.
                  </p>
                </div>

                <AutoFormField
                  v-model="state.generateExcerpt"
                  class="flex flex-row-reverse items-center justify-end gap-2 pb-0 mb-0"
                  :field="generateExcerptField"
                  :form="form"
                />

                <div v-if="state.generateExcerpt">
                  <div
                    class="text-sm text-neutral-700 dark:text-neutral-300 italic p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-600"
                  >
                    {{
                      state.excerpt ||
                      'Excerpt will be generated from content...'
                    }}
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

              <!-- Thumbnail (featureImage) Section -->
              <div
                class="space-y-4 p-5 border border-neutral-200 dark:border-neutral-700 shadow-sm dark:shadow-none"
              >
                <div class="flex items-center justify-between">
                  <div>
                    <h3
                      class="text-lg font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Thumbnail
                    </h3>
                    <p class="text-xs text-neutral-600 dark:text-neutral-400">
                      The image displayed in article list and social media
                      sharing cards.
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
                  <template v-if="!state.featureImage && generatedThumb">
                    <img
                      :src="generatedThumb"
                      :alt="String(state.title || 'Thumbnail preview')"
                      class="mb-1 aspect-[1200/628] w-full border border-dashed border-neutral-300 object-cover dark:border-neutral-600"
                    >
                    <p class="mb-2 text-xs text-neutral-500 dark:text-neutral-400">
                      Upload an image below to replace this preview.
                    </p>
                  </template>
                  <Uploader
                    ref="featureImageUploader"
                    v-model="state.featureImage as string | undefined"
                    :enable-clear="state.featureImageSource === 'Upload'"
                    type="image"
                    :attrs="featureImageField.inputAttrs"
                    :config="featureImageField.fileConfig"
                    :label="featureImageField.label ?? 'Thumbnail'"
                    :name="featureImageField.name"
                  />

                  <div
                    class="mt-2 text-xs text-neutral-500 dark:text-neutral-400"
                  >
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
                    <p v-else-if="!generatedThumb">
                      <UIcon
                        name="i-lucide-info"
                        class="align-text-bottom mr-1"
                      />
                      No thumbnail available from content, header image, or
                      upload.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </details>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3 mt-8">
        <div class="flex flex-wrap items-center gap-3">
          <UButton
            color="primary"
            type="button"
            :variant="usesUpdateLabel ? 'outline' : 'solid'"
            :class="{
              'cursor-not-allowed': saveButtonsBusy || form?.errors?.length,
            }"
            :disabled="saveButtonsBusy || !!form?.errors?.length"
            :loading="pendingUploads > 0"
            @click="queueSave('publish')"
          >
            {{
              pendingUploads > 0
                ? 'Uploading files...'
                : savingAction === 'publish'
                  ? usesUpdateLabel
                    ? 'Updating...'
                    : 'Publishing...'
                  : usesUpdateLabel
                    ? 'Update'
                    : 'Publish'
            }}
          </UButton>
          <UButton
            color="neutral"
            type="button"
            :variant="usesSaveAsDraftLabel ? 'solid' : 'outline'"
            :class="{
              'cursor-not-allowed': saveButtonsBusy || form?.errors?.length,
            }"
            :disabled="saveButtonsBusy || !!form?.errors?.length"
            :loading="pendingUploads > 0"
            @click="queueSave('draft')"
          >
            <template v-if="pendingUploads > 0"> Uploading files... </template>
            <template v-else-if="savingAction === 'draft'">
              {{ usesSaveAsDraftLabel ? 'Saving draft...' : 'Unpublishing...' }}
            </template>
            <template v-else>
              {{
                usesSaveAsDraftLabel ? 'Save as Draft' : 'Unpublish to Draft'
              }}
            </template>
          </UButton>
        </div>
        <UButton color="neutral" variant="soft" :to="listPath">
          Cancel
        </UButton>
      </div>
    </UForm>
  </AutoAdmin>
</template>

<style scoped>
.advanced-details:not([open]) .chev {
  transform: rotate(0deg);
}

.advanced-details[open] .chev {
  transform: rotate(180deg);
}
</style>
