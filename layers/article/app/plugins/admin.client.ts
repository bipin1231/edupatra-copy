import { useAdminClient } from '#layers/autoadmin/composables/adminClient'
import { Juxtapose } from '../components/editor/Juxtapose'
import { Timeline } from '../components/editor/Timeline'
import { CarouselTimeline } from '../components/editor/CarouselTimeline'
import { ImageCollage } from '../components/editor/ImageCollage'

const articleContentRichText = {
  extensions: [Juxtapose, Timeline, CarouselTimeline, ImageCollage],
  extraFixedToolbarItems: [[{
    icon: 'i-lucide-blocks',
    tooltip: { text: 'Tools' },
    content: { align: 'start' },
    items: [
      {
        icon: 'i-lucide-columns-2',
        label: 'Juxtapose',
        onClick: () => {
          window.dispatchEvent(new CustomEvent('insert-juxtapose'))
        },
      },
      {
        icon: 'i-lucide-git-branch',
        label: 'Timeline',
        onClick: () => {
          window.dispatchEvent(new CustomEvent('insert-timeline'))
        },
      },
      {
        icon: 'i-lucide-gallery-horizontal-end',
        label: 'Carousel Timeline',
        onClick: () => {
          window.dispatchEvent(new CustomEvent('insert-carousel-timeline'))
        },
      },
      {
        icon: 'i-lucide-layout-grid',
        label: 'Image Collage',
        onClick: () => {
          window.dispatchEvent(new CustomEvent('insert-image-collage'))
        },
      },
    ],
  }]],
}

export default defineNuxtPlugin(() => {
  const { register } = useAdminClient()

  for (const modelKey of ['articles', 'article', 'article-drafts'] as const) {
    register(modelKey, {
      richText: {
        content: articleContentRichText,
      },
    })
  }
})
