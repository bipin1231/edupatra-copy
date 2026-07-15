import ads from '../../../config/ads.json'

interface MenuItemChild {
  label: string
  to: string
  icon?: string
}

interface MenuItem {
  label: string
  to?: string
  children?: MenuItemChild[]
  order?: number
}

interface FooterLink {
  label: string
  to?: string
  href?: string
  icon?: string
}

interface FooterSection {
  label?: string
  links?: FooterLink[]
  order?: number
}

interface BottomLink {
  label: string
  to: string
  order?: number
}

interface AdSlotConfig {
  _id?: string
  slot: string
  desktopImage?: string
  mobileImage?: string
  description?: string
  /** Internal path (e.g. `/page`) or external URL (`https://…`). When set, the creative is clickable. */
  href?: string
}

export default defineAppConfig({
  siteName: 'Edupatra',
  logoPath: '/edupatra-logo.svg',
  adSlots: ads as AdSlotConfig[],
  navigation: {
    menuItems: [
      { label: 'गृहपृष्ठ', to: '/', order: 0 },
      { label: 'विद्यालय', to: '/category/school', order: 1 },
      { label: 'उच्च शिक्षा', to: '/category/higher-education', order: 2 },
      { label: 'शिक्षक', to: '/category/teacher', order: 3 },
      { label: 'अन्य', order: 4, children: [
        { label: 'विविध', to: '/category/miscellaneous', order: 1 },
        { label: 'अभिलेख', to: '/archive', order: 2 },
      ] },
    ] as MenuItem[],
    footerLinks: {
      archive: {
        label: 'अभिलेख',
        links: [
          { label: 'कार्टून', to: '/cartoon' },
          { label: 'फिचर', to: '/category/feature' },
          { label: 'सूचना', to: '/notice' },
          { label: 'अन्तर्वार्ता', to: '/inerview' },
        ],
      },
      connect: {
        label: 'सोसल मीडिया',
        links: [
          { icon: 'i-lucide-facebook', label: 'फेसबुक', to: 'https://www.facebook.com/educationpatra/' },
          { icon: 'i-lucide-twitter', label: 'ट्विट्टर (एक्स)', to: 'https://twitter.com/edu_patra/' },
        ],
      },
      apps: {
        label: 'मोबाइल एप',
        links: [
          {
            icon: 'i-simple-icons-googleplay',
            label: 'Google Play',
            href: 'https://play.google.com/store/apps/details?id=com.edusanjal.edupatra',
          },
          {
            icon: 'i-simple-icons-apple',
            label: 'App Store',
            href: 'https://apps.apple.com/us/app/edupatra/id1532241231',
          },
        ],
      },
    } as Record<string, FooterSection>,
    bottomLinks: [
      { label: 'Advertise with us', to: '/advertise-with-us' },
      { label: 'Privacy Policy', to: '/privacy' },
    ] as BottomLink[],
  },
  ui: {
    colors: {
      neutral: 'neutral',
    },
  },
})
