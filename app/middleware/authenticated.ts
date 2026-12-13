export default defineNuxtRouteMiddleware(async to => {
  if (import.meta.server) return
  const auth = useAuth()
  if (auth.status === 'authenticated' && auth.user) return
  const user = await auth.refresh()
  if (!user) return navigateTo({ path: '/login', query: { next: to.fullPath } })
})
