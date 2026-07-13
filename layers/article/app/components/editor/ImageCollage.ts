import { Node } from '@tiptap/core'
import {
  createImageCollageNodeView,
  type CollageImage,
  type CollageHeightMode,
  filterCollageImages,
  parseCollageHeightMode,
} from './imageCollageShared'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    imageCollage: {
      setImageCollage: (attrs?: { images?: CollageImage[], wrapMobile?: boolean, heightMode?: CollageHeightMode }) => ReturnType
    }
  }
}

export type { CollageImage, CollageHeightMode }

function parseImagesFromElement(el: HTMLElement): CollageImage[] {
  const imgs = el.querySelectorAll('img[data-slot]')
  if (imgs.length) {
    return Array.from(imgs).map(img => ({
      src: img.getAttribute('src') ?? '',
      alt: img.getAttribute('alt') ?? '',
    }))
  }
  try {
    return JSON.parse(el.getAttribute('data-images') ?? '[]')
  }
  catch {
    return []
  }
}

export const ImageCollage = Node.create({
  name: 'imageCollage',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addStorage() {
    return {
      insertHandler: null as (() => void) | null,
    }
  },

  addAttributes() {
    return {
      images: {
        default: [],
        parseHTML: el => parseImagesFromElement(el as HTMLElement),
        renderHTML: (attrs) => {
          return { 'data-images': JSON.stringify(attrs.images ?? []) }
        },
      },
      wrapMobile: {
        default: false,
        parseHTML: el => (el as HTMLElement).getAttribute('data-wrap-mobile') === 'true',
        renderHTML: (attrs) => {
          return { 'data-wrap-mobile': attrs.wrapMobile ? 'true' : 'false' }
        },
      },
      heightMode: {
        default: 'natural' as CollageHeightMode,
        parseHTML: el => parseCollageHeightMode(el as HTMLElement),
        renderHTML: (attrs) => {
          return { 'data-height-mode': attrs.heightMode ?? 'natural' }
        },
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="image-collage"]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    const images = filterCollageImages(node.attrs.images ?? [])
    const wrapMobile = node.attrs.wrapMobile ?? false
    const heightMode: CollageHeightMode = node.attrs.heightMode ?? 'natural'
    const children = images.map((img: CollageImage, i: number) => [
      'img',
      {
        'data-slot': String(i),
        'src': img.src,
        'alt': img.alt || '',
        'loading': 'lazy',
      },
    ])

    return [
      'div',
      {
        'data-type': 'image-collage',
        'data-wrap-mobile': wrapMobile ? 'true' : 'false',
        'data-height-mode': heightMode,
        'data-images': HTMLAttributes['data-images'],
        'class': 'image-collage not-prose',
        'style': `--collage-cols: ${Math.max(images.length, 2)}`,
      },
      ...children,
    ]
  },

  addNodeView() {
    return createImageCollageNodeView()
  },

  addCommands() {
    return {
      setImageCollage:
        attrs =>
          ({ chain }) =>
            chain().insertContent({
              type: this.name,
              attrs: {
                images: [],
                wrapMobile: false,
                heightMode: 'natural',
                ...attrs,
              },
            }).run(),
    }
  },

  onCreate() {
    const handler = () => {
      this.editor.commands.setImageCollage()
    }
    this.storage.insertHandler = handler
    window.addEventListener('insert-image-collage', handler)
  },

  onDestroy() {
    if (this.storage.insertHandler) {
      window.removeEventListener('insert-image-collage', this.storage.insertHandler)
      this.storage.insertHandler = null
    }
  },
})
