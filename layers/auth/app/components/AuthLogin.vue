<template>
  <div
    class="w-full max-w-md border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
  >
    <!-- Password login disabled for now -->
    <!--
    <div class="mb-4 flex gap-2 border-b border-neutral-200 pb-4 dark:border-neutral-800">
      <button
        type="button"
        class="flex-1 rounded-md px-3 py-2 text-sm font-medium transition"
        :class="activeTab === 'password'
          ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'"
        @click="activeTab = 'password'"
      >
        Password
      </button>
      <button
        type="button"
        class="flex-1 rounded-md px-3 py-2 text-sm font-medium transition"
        :class="activeTab === 'magic-link'
          ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'"
        @click="activeTab = 'magic-link'"
      >
        Magic link
      </button>
    </div>

    <EmailPasswordLogin v-if="activeTab === 'password'" />
    <MagicLinkLogin v-else />
    -->

    <MagicLinkLogin />
  </div>
</template>

<script setup lang="ts">
// const activeTab = ref<'password' | 'magic-link'>('password')
</script>
