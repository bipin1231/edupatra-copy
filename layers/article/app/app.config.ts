export default defineAppConfig({
  navigation: {
    menuItems: [
    ],
    footerLinks: {
      content: {
        label: 'सामग्री',
        links: [
          { label: 'सबै लेख', to: '/article' },
          { label: 'क्याटेगरी', to: '/category' },
          { label: 'ट्याग', to: '/tag' },
          { label: 'लेखक', to: '/author' },
        ],
      },
    },
  },
})
