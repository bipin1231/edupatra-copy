<template>
  <footer
    class="bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div
        class="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10 items-start lg:flex lg:flex-row lg:justify-between lg:gap-x-12 xl:gap-x-16"
      >
        <!-- About -->
        <div class="space-y-5 sm:col-span-2 lg:w-80 lg:shrink-0">
          <NuxtLink to="/" class="inline-block">
            <img
              v-if="logoPath"
              :src="logoPath"
              :alt="siteName"
              class="h-8 w-auto dark:brightness-0 dark:invert"
            />
          </NuxtLink>
          <div
            class="space-y-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400"
          >
            <p>
              Edupatra is a web portal for latest news and stories on education
              in Nepal.
            </p>
            <p>
              शिक्षा क्षेत्रमा देखिएका र नदेखिएका सत्य तथ्य घटनाहरूको खोजमूलक
              प्रस्तुति र निष्पक्ष विश्लेषणका साथमा सदैव पाठकलाई सुसूचित गराउने
              शैक्षिक खबरहरूको पोर्टल
            </p>
          </div>
          <NuxtLink
            to="/about-us"
            class="inline-block text-sm text-accent hover:underline"
          >
            Learn more about us
          </NuxtLink>
        </div>

        <!-- Contact -->
        <div class="lg:w-56 lg:shrink-0">
          <h3
            class="text-sm font-semibold text-black dark:text-white uppercase tracking-wider mb-4"
          >
            Contact
          </h3>
          <div
            class="space-y-1.5 text-sm leading-6 text-neutral-600 dark:text-neutral-400"
          >
            <p class="font-semibold text-neutral-800 dark:text-neutral-200">
              Edu Sanjal Pvt Ltd
            </p>
            <p>Sahayoginagar, Koteshwar-32, Kathmandu, Nepal</p>
            <p>सञ्चालक: टंकेश्वर आचार्य</p>
            <p>सम्पादक: राजन कोइराला</p>
          </div>
          <div
            class="mt-4 space-y-1.5 text-sm leading-6 text-neutral-600 dark:text-neutral-400"
          >
            <p>
              Tel:
              <a href="tel:+97714155052" class="text-accent hover:underline"
                >977-1-4155052</a
              >
            </p>
            <p>
              Email:
              <a
                href="mailto:contact@edupatra.com"
                class="text-accent hover:underline"
                >contact@edupatra.com</a
              >
            </p>
          </div>
        </div>

        <!-- Link sections -->
        <div
          v-for="section in footerSections"
          :key="section.label"
          class="lg:shrink-0"
        >
          <template v-if="section.links">
            <h3
              v-if="section.label"
              class="text-sm font-semibold text-black dark:text-white uppercase tracking-wider mb-4"
            >
              {{ section.label }}
            </h3>
            <ul class="space-y-3">
              <li v-for="link in section.links" :key="link.label">
                <a
                  v-if="link.href"
                  :href="link.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-neutral-600 dark:text-neutral-400 hover:text-accent text-sm transition-colors flex items-center gap-2"
                >
                  <UIcon v-if="link.icon" :name="link.icon" class="w-4 h-4" />
                  {{ link.label }}
                </a>
                <NuxtLink
                  v-else-if="link.to"
                  :to="link.to"
                  class="text-neutral-600 dark:text-neutral-400 hover:text-accent text-sm transition-colors"
                >
                  {{ link.label }}
                </NuxtLink>
              </li>
            </ul>
          </template>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div
        class="mt-12 pt-8 border-t border-neutral-200 dark:border-neutral-800"
      >
        <div
          class="flex flex-col sm:flex-row justify-between items-center gap-4"
        >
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
const currentYear = new Date().getFullYear()
const appConfig = useAppConfig()
const siteName = appConfig.siteName
const logoPath = appConfig.logoPath

const footerSections = Object.values(appConfig.navigation.footerLinks)
const bottomLinks = appConfig.navigation.bottomLinks
</script>
