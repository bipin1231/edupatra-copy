import { useJsonResourceRegistry } from '#layers/autoadmin/server/utils/jsonResourceRegistry'
import { z } from 'zod'

const adHrefSchema = z.union([
  z.literal(''),
  z.url(),
  z.string().regex(/^\/(?!\/)/, 'Use an internal path or full URL.'),
]).optional()

const adSlots = [
  'Home Top',
  'Home Mid 1',
  'Home Mid 2',
  'Home Mid 3',
  'Home Mid 4',
  'Home Bottom',
  'Article Pre',
  'Article Top',
] as const

export default defineNitroPlugin(() => {
  const { register } = useJsonResourceRegistry()

  register({
    kind: 'array',
    key: 'ads',
    label: 'Ads',
    path: 'config/ads.json',
    icon: 'lucide:megaphone',
    storage: { kind: 'github' },
    commitMessagePrefix: ADS_SAVE_COMMIT_PREFIX,
    elementSchema: z.object({
      slot: z.enum(adSlots),
      published: z.boolean().default(true),
      description: z.string().optional(),
      desktopImage: z.string().optional(),
      mobileImage: z.string().optional(),
      href: adHrefSchema,
    }),
    labelField: 'slot',
    list: {
      fields: [
        'slot',
        'published',
        'description',
        'href',
      ],
      searchFields: ['slot', 'description', 'href'],
    },
    fields: [
      {
        name: 'slot',
        type: 'select',
        label: 'Slot',
        help: 'Each section can contain only one ad.',
      },
      {
        name: 'published',
        type: 'boolean',
        label: 'Published',
        help: 'Unpublished ads stay in this list and are hidden on the site. Saving does not update the live site until you deploy.',
      },
      {
        name: 'description',
        type: 'textarea',
        label: 'Description',
        required: true,
      },
      {
        name: 'desktopImage',
        type: 'image',
        label: 'Desktop image',
        help: 'Recommended size: 1140x100. Compress the image before uploading.',
        fileConfig: {
          prefix: 'ad/',
          accept: ['.jpeg', '.png', '.jpg', '.webp', '.gif', '.svg'],
          maxSize: 5 * 1024 * 1024,
        },
        fieldAttrs: {
          class: 'md:w-1/2',
        },
      },
      {
        name: 'mobileImage',
        type: 'image',
        label: 'Mobile image',
        help: 'Recommended size: 300x100. Compress the image before uploading.',
        fileConfig: {
          prefix: 'ad/',
          accept: ['.jpeg', '.png', '.jpg', '.webp', '.gif', '.svg'],
          maxSize: 5 * 1024 * 1024,
        },
        fieldAttrs: {
          class: 'md:w-1/2',
        },
      },
      {
        name: 'href',
        type: 'text',
        label: 'Click-through URL',
        help: 'Use a full URL like https://example.com or an internal path like /about',
        fieldAttrs: {
          class: 'w-full',
        },
      },
    ],
    roles: ['admin', 'staff'],
  })
})
