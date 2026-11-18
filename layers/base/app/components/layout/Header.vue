<template>
  <header class="sticky top-0 z-50 bg-neutral-50 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <!-- Logo -->
        <div class="shrink-0">
          <NuxtLink
            to="/"
            class="flex items-center gap-2"
          >
            <img
              v-if="logoPath"
              :src="logoPath"
              :alt="siteName"
              class="h-5 w-auto dark:brightness-0 dark:invert"
            >
            <div
              class="text-xs font-semibold text-black dark:text-white"
            >by Edusanjal</div>
          </NuxtLink>
        </div>

        <!-- Desktop Navigation -->
        <nav class="hidden lg:flex items-center gap-1">
          <template
            v-for="item in menuItems"
            :key="item.label"
          >
            <!-- Simple Link -->
            <NuxtLink
              v-if="item.to && !item.children"
              :to="item.to"
              class="px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-accent transition-colors"
            >
              {{ item.label }}
            </NuxtLink>

            <!-- Dropdown -->
            <div
              v-else-if="item.children"
              class="relative group"
            >
              <NuxtLink
                v-if="item.to"
                :to="item.to"
                class="px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-accent transition-colors flex items-center gap-1"
              >
                {{ item.label }}
                <UIcon
                  name="lucide:chevron-down"
                  class="w-4 h-4"
                />
              </NuxtLink>
              <button
                v-else
                class="px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-accent transition-colors flex items-center gap-1"
              >
                {{ item.label }}
                <UIcon
                  name="lucide:chevron-down"
                  class="w-4 h-4"
                />
              </button>
              <div class="absolute left-0 mt-0 w-56 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pt-2">
                <div class="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-lg py-2">
                  <NuxtLink
                    v-for="child in item.children"
                    :key="child.to"
                    :to="child.to"
                    class="px-4 py-2 text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-2"
                  >
                    <UIcon
                      :name="child.icon"
                      class="w-4 h-4"
                    />
                    {{ child.label }}
                  </NuxtLink>
                </div>
              </div>
            </div>
          </template>
        </nav>

        <!-- Right section: Search, Dark mode toggle and Mobile menu -->
        <div class="flex items-center gap-2">
          <!-- Search Input -->
          <form
            class="hidden md:flex items-center"
            @submit.prevent="handleSearch"
          >
            <div class="relative">
              <input
                v-model="searchQuery"
                type="text"
                placeholder="खोज्नुहोस्..."
                class="pl-10 pr-4 py-2 w-48 text-sm bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
              >
              <UIcon
                name="lucide:search"
                class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"
              />
            </div>
          </form>
          <!-- Dark Mode Toggle -->
          <button
            class="p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Toggle dark mode"
            @click="isDark = !isDark"
          >
            <UIcon
              :name="isDark ? 'lucide:sun' : 'lucide:moon'"
              class="w-5 h-5"
            />
          </button>
          <!-- Mobile Menu Button -->
          <button
            class="lg:hidden p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Toggle menu"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <UIcon
              :name="mobileMenuOpen ? 'lucide:x' : 'lucide:menu'"
              class="w-5 h-5"
            />
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Menu -->
    <div
      v-if="mobileMenuOpen"
      class="lg:hidden border-t border-neutral-200 dark:border-neutral-800"
    >
      <div class="px-4 py-4 space-y-1 bg-white dark:bg-neutral-900">
        <template
          v-for="(item, index) in menuItems"
          :key="item.label"
        >
          <!-- Simple Link -->
          <NuxtLink
            v-if="item.to && !item.children"
            :to="item.to"
            :class="[
              'block px-3 py-2 text-base font-medium text-neutral-700 dark:text-neutral-300 hover:text-accent',
              index > 0 ? 'border-t border-neutral-100 dark:border-neutral-800 pt-3 mt-2' : '',
            ]"
            @click="closeMobileMenu"
          >
            {{ item.label }}
          </NuxtLink>

          <!-- Dropdown as Section -->
          <div
            v-else-if="item.children"
            :class="[
              'border-t border-neutral-100 dark:border-neutral-800 pt-2 mt-2',
              index === 0 ? 'border-t-0 pt-0 mt-0' : '',
            ]"
          >
            <NuxtLink
              v-if="item.to"
              :to="item.to"
              class="block px-3 py-1 text-xs font-semibold text-neutral-500 uppercase tracking-wider hover:text-accent"
              @click="closeMobileMenu"
            >
              {{ item.label }}
            </NuxtLink>
            <span
              v-else
              class="block px-3 py-1 text-xs font-semibold text-neutral-500 uppercase tracking-wider"
            >{{ item.label }}</span>
            <NuxtLink
              v-for="child in item.children"
              :key="child.to"
              :to="child.to"
              class="block px-3 py-2 text-base text-neutral-700 dark:text-neutral-300 hover:text-accent"
              @click="closeMobileMenu"
            >
              {{ child.label }}
            </NuxtLink>
          </div>
        </template>

        <!-- Mobile Search -->
        <form
          class="md:hidden w-full"
          @submit.prevent="handleSearch"
        >
          <div class="relative px-3 py-2">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="लेख खोज्नुहोस्..."
              class="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
            >
            <UIcon
              name="lucide:search"
              class="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"
            />
          </div>
        </form>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
interface MenuItem {
  label: string
  to?: string
  order?: number
  children?: Array<{ label: string, to: string, icon?: string }>
}

const colorMode = useColorMode()

const isDark = computed({
  get() {
    return colorMode.value === 'dark'
  },
  set(_isDark) {
    colorMode.preference = _isDark ? 'dark' : 'light'
  },
})

const route = useRoute()

const mobileMenuOpen = ref(false)
const searchQuery = ref(route.query.q as string || '')
const router = useRouter()

// Close mobile menu on route change
watch(() => route.path, () => {
  mobileMenuOpen.value = false
})

const appConfig = useAppConfig()
const siteName = appConfig.siteName
const logoPath = appConfig.logoPath
const menuItems = (appConfig.navigation.menuItems as MenuItem[]).sort((a, b) => (a.order ?? 1) - (b.order ?? 1))

const closeMobileMenu = () => {
  mobileMenuOpen.value = false
}

const handleSearch = () => {
  const trimmedQuery = searchQuery.value.trim()
  if (trimmedQuery) {
    router.push({
      path: '/search',
      query: { q: trimmedQuery },
    })
    closeMobileMenu()
  }
}
</script>
