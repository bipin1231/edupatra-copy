const EMBED_SELECTOR = '[data-type="juxtapose"], [data-type="carousel-timeline"]'

export function articleHasEmbeds(root: ParentNode): boolean {
  return !!root.querySelector(EMBED_SELECTOR)
}

function initJuxtaposeSliders(
  root: ParentNode,
  buildJuxtaposeSlider: typeof import('./juxtapose').buildJuxtaposeSlider,
) {
  root.querySelectorAll<HTMLElement>('div[data-type="juxtapose"]:not([data-jx-ready])').forEach((el) => {
    const beforeImg = el.querySelector<HTMLImageElement>('img[data-slot="before"]')
    const afterImg = el.querySelector<HTMLImageElement>('img[data-slot="after"]')
    if (!beforeImg?.src || !afterImg?.src)
      return

    el.setAttribute('data-jx-ready', '')
    const { el: slider } = buildJuxtaposeSlider(
      beforeImg.src,
      afterImg.src,
      beforeImg.alt || '',
      afterImg.alt || '',
    )
    slider.style.borderRadius = '6px'
    el.replaceChildren(slider)
  })
}

function initCarouselTimelines(
  root: ParentNode,
  buildCarouselTimeline: typeof import('./carouselTimeline').buildCarouselTimeline,
  parseCarouselTimelineEvents: typeof import('./carouselTimeline').parseCarouselTimelineEvents,
) {
  root.querySelectorAll<HTMLElement>('div[data-type="carousel-timeline"]:not([data-ct-ready])').forEach((el) => {
    const events = parseCarouselTimelineEvents(el.getAttribute('data-events'))
    if (!events.length)
      return

    el.setAttribute('data-ct-ready', '')
    const { el: carousel } = buildCarouselTimeline(events)
    el.replaceChildren(carousel)
  })
}

export async function initArticleEmbeds(root: ParentNode): Promise<void> {
  const needsJx = root.querySelector('div[data-type="juxtapose"]:not([data-jx-ready])')
  const needsCt = root.querySelector('div[data-type="carousel-timeline"]:not([data-ct-ready])')
  if (!needsJx && !needsCt)
    return

  const tasks: Promise<void>[] = []

  if (needsJx) {
    tasks.push(import('./juxtapose').then(({ buildJuxtaposeSlider }) => {
      initJuxtaposeSliders(root, buildJuxtaposeSlider)
    }))
  }

  if (needsCt) {
    tasks.push(import('./carouselTimeline').then(({ buildCarouselTimeline, parseCarouselTimelineEvents }) => {
      initCarouselTimelines(root, buildCarouselTimeline, parseCarouselTimelineEvents)
    }))
  }

  await Promise.all(tasks)
}
