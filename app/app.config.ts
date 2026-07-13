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
    ],
  },
})
