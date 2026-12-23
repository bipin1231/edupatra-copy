export default defineNuxtRouteMiddleware(async (to) => {
  const { loggedIn, user, fetchSession, options } = useAuth()

  if (!loggedIn.value) {
    await fetchSession()
  }

  if (!loggedIn.value) {
    const loginPath = typeof options.redirectGuestTo === 'string'
      ? options.redirectGuestTo
      : '/login'

    if (to.path === loginPath) {
      return
    }

    return navigateTo({
      path: loginPath,
      query: { redirect: to.fullPath },
    })
  }

  if (user.value?.role !== 'admin') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
    })
  }
})
