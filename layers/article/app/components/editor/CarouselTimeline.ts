import { Node } from '@tiptap/core'
import { buildCarouselTimeline } from '../../utils/carouselTimeline'
import {
  createTimelineNodeView,
  type TimelineEvent,
} from './timelineShared'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    carouselTimeline: {
      setCarouselTimeline: (attrs?: { events?: TimelineEvent[] }) => ReturnType
    }
  }
}

export type { TimelineEvent }

export const CarouselTimeline = Node.create({
  name: 'carouselTimeline',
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
      events: {
        default: [],
        parseHTML: el => JSON.parse(el.getAttribute('data-events') ?? '[]'),
        renderHTML: (attrs) => {
          return { 'data-events': JSON.stringify(attrs.events ?? []) }
        },
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="carousel-timeline"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', {
      'data-type': 'carousel-timeline',
      'data-events': HTMLAttributes['data-events'],
      'class': 'not-prose carousel-timeline-shell my-8',
    }]
  },

  addNodeView() {
    return createTimelineNodeView({
      nodeTypeName: 'carouselTimeline',
      dataType: 'carousel-timeline',
      formHeading: 'Carousel Timeline',
      mountPreview: (events, mount) => {
        const { el, destroy } = buildCarouselTimeline(events)
        mount.appendChild(el)
        return destroy
      },
    })
  },

  addCommands() {
    return {
      setCarouselTimeline:
        attrs =>
          ({ chain }) =>
            chain().insertContent({
              type: this.name,
              attrs: {
                events: [],
                ...attrs,
              },
            }).run(),
    }
  },

  onCreate() {
    const handler = () => {
      this.editor.commands.setCarouselTimeline()
    }
    this.storage.insertHandler = handler
    window.addEventListener('insert-carousel-timeline', handler)
  },

  onDestroy() {
    if (this.storage.insertHandler) {
      window.removeEventListener('insert-carousel-timeline', this.storage.insertHandler)
      this.storage.insertHandler = null
    }
  },
})
