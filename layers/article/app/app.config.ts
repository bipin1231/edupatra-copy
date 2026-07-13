export default defineAppConfig({
  navigation: {
    menuItems: [
    ],
    footerLinks: {
      sitemap: {
        label: 'Sitemap',
        links: [
          { label: 'Categories', to: '/category' },
          { label: 'Tags', to: '/tag' },
          { label: 'Authors', to: '/author' },
          { label: 'Notices', to: '/category/notices' },
          { label: 'Cartoons', to: '/category/cartoon' },
        ],
      },
      archive: {
        label: 'Archive',
        links: [
          { label: 'All Articles', to: '/article' },
          { label: 'Archive', to: '/archive' },
          { label: 'Search', to: '/search' },
        ],
      },
    },
  },
})
