<template>
  <form
    class="space-y-4"
    @submit.prevent="signInWithPassword"
  >
    <h1 class="text-lg font-semibold">
      Log in with password
    </h1>

    <div class="space-y-2">
      <input
        id="email"
        v-model="email"
        type="email"
        placeholder="your@email.com"
        autocomplete="email"
        class="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-neutral-900 placeholder:text-neutral-400 shadow-sm outline-none transition focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:focus:border-neutral-600 dark:focus:ring-neutral-700"
      >
      <input
        id="password"
        v-model="password"
        type="password"
        placeholder="Password"
        autocomplete="current-password"
        class="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-neutral-900 placeholder:text-neutral-400 shadow-sm outline-none transition focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:focus:border-neutral-600 dark:focus:ring-neutral-700"
      >
    </div>

    <button
      class="w-full rounded-md bg-neutral-900 px-4 py-2 text-white transition disabled:cursor-not-allowed disabled:opacity-60 dark:bg-neutral-100 dark:text-neutral-900"
      :disabled="isLoading || !canSubmit"
      type="submit"
    >
      {{ isLoading ? 'Signing in…' : 'Sign in' }}
    </button>

    <p
      v-if="errorMessage"
      class="text-sm text-red-600 dark:text-red-400"
    >
      {{ errorMessage }}
    </p>
  </form>
</template>

<script setup lang="ts">
const { client, fetchSession } = useAuth()
const route = useRoute()

const email = ref('')
const password = ref('')
const isLoading = ref(false)
const errorMessage = ref('')
const { public: { auth } } = useRuntimeConfig()

const redirectTo = route.query.redirect as string

function isValidEmail(value: string) {
  const trimmedValue = value.trim()
  if (!trimmedValue) return false
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return pattern.test(trimmedValue)
}

const canSubmit = ref(false)

watch([email, password], () => {
  canSubmit.value = isValidEmail(email.value) && password.value.length >= 8
}, { immediate: true })

const signInWithPassword = async () => {
  if (!isValidEmail(email.value)) {
    errorMessage.value = 'Enter a valid email address.'
    return
  }
  if (password.value.length < 8) {
    errorMessage.value = 'Password must be at least 8 characters.'
    return
  }

  isLoading.value = true
  errorMessage.value = ''

  const { error } = await client.signIn.email({
    email: email.value.trim(),
    password: password.value,
    callbackURL: redirectTo || auth.redirectUserTo,
  })

  if (error) {
    errorMessage.value = error.message || 'Invalid email or password'
    isLoading.value = false
    return
  }

  await fetchSession()
  await navigateTo(redirectTo || auth.redirectUserTo)
  isLoading.value = false
}
</script>
