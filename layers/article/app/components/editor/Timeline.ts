import { Node } from '@tiptap/core'
import {
  createTimelineNodeView,
  type TimelineEvent,
} from './timelineShared'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    timeline: {
      setTimeline: (attrs?: { events?: TimelineEvent[] }) => ReturnType
    }
  }
}

export type { TimelineEvent }

const TL = {
  wrap: 'not-prose relative pl-7 my-6',
  line: 'absolute top-1 bottom-1 left-[7px] w-px bg-neutral-200 dark:bg-neutral-700',
  item: 'relative pb-6 last:pb-0',
  dot: 'absolute -left-7 top-1.5 w-[15px] h-[15px] rounded-full border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900',
  date: 'text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-3',
  card: 'pl-1',
  title: 'text-[15px] font-semibold text-neutral-900 dark:text-neutral-100 leading-snug',
  desc: 'text-[13px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed',
  image: 'mt-2 max-w-full h-auto rounded-md',
} as const

function mountVerticalTimelinePreview(events: TimelineEvent[], mount: HTMLElement) {
  const container = document.createElement('div')
  container.className = TL.wrap

  const line = document.createElement('div')
  line.className = TL.line
  container.appendChild(line)

  for (const ev of events) {
    const item = document.createElement('div')
    item.className = TL.item

    const dot = document.createElement('div')
    dot.className = TL.dot
    item.appendChild(dot)

    const card = document.createElement('div')
    card.className = TL.card

    if (ev.date) {
      const date = document.createElement('div')
      date.className = TL.date
      date.textContent = ev.date
      card.appendChild(date)
    }

    const title = document.createElement('div')
    title.className = TL.title
    title.textContent = ev.title || 'Untitled event'
    card.appendChild(title)

    if (ev.description) {
      const desc = document.createElement('div')
      desc.className = TL.desc
      desc.textContent = ev.description
      card.appendChild(desc)
    }

    if (ev.imageSrc) {
      const img = document.createElement('img')
      img.src = ev.imageSrc
      img.alt = ev.title || ''
      img.className = TL.image
      img.loading = 'lazy'
      card.appendChild(img)
    }

    item.appendChild(card)
    container.appendChild(item)
  }

  mount.appendChild(container)
}

function buildEventChildren(events: TimelineEvent[]) {
  const children: unknown[] = []
  for (const ev of events) {
    const itemChildren: unknown[] = []
    itemChildren.push(['div', { class: TL.dot }])

    const inner: unknown[] = []
    if (ev.date)
      inner.push(['div', { class: TL.date }, ev.date])
    inner.push(['div', { class: TL.title }, ev.title || 'Untitled event'])
    if (ev.description)
      inner.push(['div', { class: TL.desc }, ev.description])
    if (ev.imageSrc) {
      inner.push(['img', {
        src: ev.imageSrc,
        alt: ev.title || '',
        class: TL.image,
        loading: 'lazy',
      }])
    }
    itemChildren.push(['div', { class: TL.card }, ...inner])
    children.push(['div', { class: TL.item }, ...itemChildren])
  }
  return children
}

export const Timeline = Node.create({
  name: 'timeline',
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
    return [{ tag: 'div[data-type="timeline"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    const events: TimelineEvent[] = JSON.parse(HTMLAttributes['data-events'] ?? '[]')
    return ['div', {
      'data-type': 'timeline',
      'data-events': HTMLAttributes['data-events'],
      'class': TL.wrap,
    },
    ['div', { class: TL.line }],
    ...buildEventChildren(events),
    ]
  },

  addNodeView() {
    return createTimelineNodeView({
      nodeTypeName: 'timeline',
      dataType: 'timeline',
      formHeading: 'Timeline',
      mountPreview: mountVerticalTimelinePreview,
    })
  },

  addCommands() {
    return {
      setTimeline:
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
      this.editor.commands.setTimeline()
    }
    this.storage.insertHandler = handler
    window.addEventListener('insert-timeline', handler)
  },

  onDestroy() {
    if (this.storage.insertHandler) {
      window.removeEventListener('insert-timeline', this.storage.insertHandler)
      this.storage.insertHandler = null
    }
  },
})
