export default defineAppConfig({
  navigation: {
    menuItems: [],
    footerLinks: {},
  },
  sidebar: {
    topItems: [
      {
        label: 'Dashboard',
        icon: 'i-lucide-home',
        to: { name: 'autoadmin-index' },
        type: 'link',
      },
      {
        label: 'Ads',
        icon: 'i-lucide-megaphone',
        to: { name: 'jsonadmin-array-list', params: { modelKey: 'ads' } },
        type: 'link',
      },
    ],
    // Replaces autoadmin GitHub/Help defaults (`[]` falls back to them).
    additionalItems: [
      {
        label: 'View site',
        icon: 'i-lucide-globe',
        to: '/',
        target: '_blank',
      },
    ],
  },
})
