import type { TimelineEvent } from '../components/editor/timelineShared'

const markerBase = 'relative z-10 flex shrink-0 flex-col items-center gap-2 px-2 text-center transition'
const markerIdle = 'opacity-60'
const markerActive = 'opacity-100'
const dotBase = 'size-3 rounded-full border-2 transition'
const dotIdle = 'border-neutral-400 bg-white dark:border-neutral-500 dark:bg-neutral-900'
const dotActive = 'scale-125 border-neutral-900 bg-neutral-900 dark:border-neutral-100 dark:bg-neutral-100'
const labelBase = 'carousel-timeline__label whitespace-nowrap text-[11px] font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-300'
const labelHidden = 'sr-only'

function markerLabel(ev: TimelineEvent, index: number) {
  return ev.date?.trim() || `Event ${index + 1}`
}

export function buildCarouselTimeline(events: TimelineEvent[]): { el: HTMLElement, destroy: () => void } {
  const wrap = document.createElement('div')
  wrap.className = 'not-prose carousel-timeline relative my-8 select-none'

  if (!events.length) {
    wrap.textContent = 'No timeline events'
    return { el: wrap, destroy: () => {} }
  }

  let index = 0
  const cleanups: Array<() => void> = []
  const compactAxis = events.length > 8

  const axis = document.createElement('div')
  axis.className = 'relative mb-5 px-8'

  const axisScroll = document.createElement('div')
  axisScroll.className = 'carousel-timeline__axis overflow-x-auto overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
  axis.appendChild(axisScroll)

  const nav = document.createElement('div')
  nav.className = 'relative inline-flex min-w-full w-max items-start justify-center gap-1 px-1'
  axisScroll.appendChild(nav)

  const axisLine = document.createElement('div')
  axisLine.className = 'pointer-events-none absolute inset-x-1 top-[11px] h-px bg-neutral-300 dark:bg-neutral-600'
  nav.appendChild(axisLine)

  const markers: HTMLButtonElement[] = []
  const markerLabels: HTMLSpanElement[] = []
  events.forEach((ev, i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = `${markerBase} ${markerIdle}`
    btn.style.minWidth = compactAxis ? '2rem' : '3.5rem'
    btn.setAttribute('aria-label', `Go to ${markerLabel(ev, i)}`)

    const dot = document.createElement('span')
    dot.className = `${dotBase} ${dotIdle} carousel-timeline__dot`
    btn.appendChild(dot)

    const label = document.createElement('span')
    label.className = labelBase
    label.textContent = markerLabel(ev, i)
    btn.appendChild(label)
    markerLabels.push(label)

    const onClick = () => goTo(i)
    btn.addEventListener('click', onClick)
    cleanups.push(() => btn.removeEventListener('click', onClick))
    markers.push(btn)
    nav.appendChild(btn)
  })

  wrap.appendChild(axis)

  const viewport = document.createElement('div')
  viewport.className = 'carousel-timeline__viewport relative overflow-hidden px-8 touch-pan-y'
  const track = document.createElement('div')
  track.className = 'flex transition-transform duration-300 ease-out'
  viewport.appendChild(track)

  const slides: HTMLElement[] = []
  events.forEach((ev, i) => {
    const slide = document.createElement('article')
    slide.className = 'w-full shrink-0 px-1'
    slide.setAttribute('data-slide-index', String(i))

    const card = document.createElement('div')
    card.className = 'overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900/40'

    if (ev.imageSrc) {
      const imgWrap = document.createElement('div')
      imgWrap.className = 'bg-neutral-100 dark:bg-neutral-800/60'
      const img = document.createElement('img')
      img.src = ev.imageSrc
      img.alt = ev.title || markerLabel(ev, i)
      img.loading = i === 0 ? 'eager' : 'lazy'
      img.className = 'block w-full h-auto max-w-full'
      imgWrap.appendChild(img)
      card.appendChild(imgWrap)
    }

    const body = document.createElement('div')
    body.className = 'space-y-2 p-5'

    if (ev.date?.trim()) {
      const date = document.createElement('p')
      date.className = 'text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400'
      date.textContent = ev.date.trim()
      body.appendChild(date)
    }

    const title = document.createElement('h3')
    title.className = 'text-lg font-semibold leading-snug text-neutral-950 dark:text-neutral-50'
    title.textContent = ev.title?.trim() || 'Untitled event'
    body.appendChild(title)

    if (ev.description?.trim()) {
      const desc = document.createElement('p')
      desc.className = 'text-sm leading-relaxed text-neutral-600 dark:text-neutral-300'
      desc.textContent = ev.description.trim()
      body.appendChild(desc)
    }

    card.appendChild(body)
    slide.appendChild(card)
    track.appendChild(slide)
    slides.push(slide)
  })

  wrap.appendChild(viewport)

  const controls = document.createElement('div')
  controls.className = 'mt-4 flex items-center justify-between px-8'

  const counter = document.createElement('span')
  counter.className = 'text-xs font-medium text-neutral-500 dark:text-neutral-400'
  controls.appendChild(counter)

  const btnRow = document.createElement('div')
  btnRow.className = 'flex items-center gap-2'

  const prev = document.createElement('button')
  prev.type = 'button'
  prev.className = 'inline-flex size-9 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800'
  prev.setAttribute('aria-label', 'Previous event')
  prev.textContent = '‹'

  const next = document.createElement('button')
  next.type = 'button'
  next.className = prev.className
  next.setAttribute('aria-label', 'Next event')
  next.textContent = '›'

  btnRow.appendChild(prev)
  btnRow.appendChild(next)
  controls.appendChild(btnRow)
  wrap.appendChild(controls)

  function syncMarkerLabels() {
    markerLabels.forEach((label, i) => {
      if (compactAxis && i !== index)
        label.className = `${labelBase} ${labelHidden}`
      else
        label.className = labelBase
    })
  }

  function scrollActiveMarkerIntoView() {
    markers[index]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }

  function goTo(nextIndex: number) {
    index = Math.max(0, Math.min(events.length - 1, nextIndex))
    track.style.transform = `translateX(-${index * 100}%)`
    counter.textContent = `${index + 1} / ${events.length}`
    prev.disabled = index === 0
    next.disabled = index === events.length - 1
    prev.style.opacity = index === 0 ? '0.4' : '1'
    next.style.opacity = index === events.length - 1 ? '0.4' : '1'

    markers.forEach((marker, i) => {
      const active = i === index
      marker.className = `${markerBase} ${active ? markerActive : markerIdle}`
      if (compactAxis)
        marker.style.minWidth = active ? 'auto' : '2rem'
      const dot = marker.querySelector('.carousel-timeline__dot')
      if (dot)
        dot.className = `${dotBase} ${active ? dotActive : dotIdle} carousel-timeline__dot`
    })

    syncMarkerLabels()
    scrollActiveMarkerIntoView()
  }

  const onPrev = () => goTo(index - 1)
  const onNext = () => goTo(index + 1)
  prev.addEventListener('click', onPrev)
  next.addEventListener('click', onNext)
  cleanups.push(() => prev.removeEventListener('click', onPrev))
  cleanups.push(() => next.removeEventListener('click', onNext))

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goTo(index - 1)
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goTo(index + 1)
    }
  }
  wrap.tabIndex = 0
  wrap.addEventListener('keydown', onKeyDown)
  cleanups.push(() => wrap.removeEventListener('keydown', onKeyDown))

  let touchStartX = 0
  let touchStartY = 0
  let touchTracking = false

  const onTouchStart = (e: TouchEvent) => {
    const touch = e.touches[0]
    if (!touch)
      return
    touchStartX = touch.clientX
    touchStartY = touch.clientY
    touchTracking = true
  }

  const onTouchEnd = (e: TouchEvent) => {
    if (!touchTracking)
      return
    touchTracking = false
    const touch = e.changedTouches[0]
    if (!touch)
      return
    const dx = touch.clientX - touchStartX
    const dy = touch.clientY - touchStartY
    const threshold = 48
    if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy))
      return
    if (dx < 0)
      goTo(index + 1)
    else
      goTo(index - 1)
  }

  viewport.addEventListener('touchstart', onTouchStart, { passive: true })
  viewport.addEventListener('touchend', onTouchEnd, { passive: true })
  viewport.addEventListener('touchcancel', onTouchEnd, { passive: true })
  cleanups.push(() => viewport.removeEventListener('touchstart', onTouchStart))
  cleanups.push(() => viewport.removeEventListener('touchend', onTouchEnd))
  cleanups.push(() => viewport.removeEventListener('touchcancel', onTouchEnd))

  goTo(0)

  return {
    el: wrap,
    destroy: () => {
      for (const cleanup of cleanups)
        cleanup()
    },
  }
}

export function parseCarouselTimelineEvents(raw: string | null | undefined): TimelineEvent[] {
  if (!raw)
    return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed as TimelineEvent[] : []
  }
  catch {
    return []
  }
}
