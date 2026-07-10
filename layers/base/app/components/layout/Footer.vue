<template>
  <footer class="bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <!-- Footer Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
        <template
          v-for="section in footerSections"
          :key="section.label"
        >
          <div v-if="section.links">
            <h3
              v-if="section.label"
              class="text-sm font-semibold text-black dark:text-white uppercase tracking-wider mb-4"
            >
              {{ section.label }}
            </h3>
            <ul class="space-y-3">
              <li
                v-for="link in section.links"
                :key="link.label"
              >
                <!-- External Link -->
                <a
                  v-if="link.href"
                  :href="link.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-neutral-600 dark:text-neutral-400 hover:text-accent text-sm transition-colors flex items-center gap-2 pb-[5px]"
                >
                  <UIcon
                    v-if="link.icon"
                    :name="link.icon"
                    class="w-4 h-4"
                  />
                  {{ link.label }}
                </a>
                <!-- Internal Link -->
                <NuxtLink
                  v-else-if="link.to"
                  :to="link.to"
                  class="text-neutral-600 dark:text-neutral-400 hover:text-accent text-sm transition-colors"
                >
                  {{ link.label }}
                </NuxtLink>
              </li>
            </ul>
          </div>
        </template>
      </div>

      <!-- Bottom Bar -->
      <div class="mt-12 pt-8 border-t border-neutral-200 dark:border-neutral-800">
        <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
          <p class="text-sm text-neutral-500 dark:text-neutral-400">
            &copy; {{ currentYear }} {{ siteName }}. All rights reserved.
          </p>
          <div class="flex items-center gap-6">
            <NuxtLink
              v-for="link in bottomLinks"
              :key="link.to"
              :to="link.to"
              class="text-sm text-neutral-500 dark:text-neutral-400 hover:text-accent transition-colors"
            >
              {{ link.label }}
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
interface FooterLink {
  label: string
  to?: string
  href?: string
  icon?: string
}

interface FooterSection {
  label?: string
  links?: FooterLink[]
  order?: number
}

interface BottomLink {
  label: string
  to: string
  order?: number
}

const currentYear = new Date().getFullYear()
const appConfig = useAppConfig()
const siteName = appConfig.siteName

const footerSections = (Object.values(appConfig.navigation.footerLinks) as FooterSection[]).sort((a, b) => (a.order ?? 1) - (b.order ?? 1))
const bottomLinks = (appConfig.navigation.bottomLinks as BottomLink[]).sort((a, b) => (a.order ?? 1) - (b.order ?? 1))
</script>
