export default defineAppConfig({
  navigation: {
    menuItems: [
    ],
    footerLinks: {
    },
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
        label: 'Top News',
        icon: 'i-lucide-newspaper',
        to: '/admin/article/top-news',
        type: 'link',
      },
      {
        label: 'Ads',
        icon: 'i-lucide-megaphone',
        to: { name: 'jsonadmin-array-list', params: { modelKey: 'ads' } },
        type: 'link',
      },
    ],
  },
})
