/**
 * Builds an interactive before/after image comparison slider from plain DOM.
 * Used by both the Tiptap editor NodeView and the public article page initializer.
 */
export function buildJuxtaposeSlider(
  beforeSrc: string,
  afterSrc: string,
  beforeLabel = '',
  afterLabel = '',
): { el: HTMLElement, destroy: () => void } {
  const wrapper = document.createElement('div')
  wrapper.style.cssText = 'position:relative;overflow:hidden;user-select:none;line-height:0;'

  const imgCss = 'display:block;width:100%;height:auto;max-width:none;max-height:none;margin:0;pointer-events:none;'

  const afterImg = document.createElement('img')
  afterImg.src = afterSrc
  afterImg.alt = afterLabel
  afterImg.style.cssText = imgCss
  afterImg.draggable = false
  wrapper.appendChild(afterImg)

  const beforeClip = document.createElement('div')
  beforeClip.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;clip-path:inset(0 50% 0 0);pointer-events:none;background:#fff;'
  const beforeImg = document.createElement('img')
  beforeImg.src = beforeSrc
  beforeImg.alt = beforeLabel
  beforeImg.style.cssText = imgCss
  beforeImg.draggable = false
  beforeClip.appendChild(beforeImg)
  wrapper.appendChild(beforeClip)

  const handle = document.createElement('div')
  handle.style.cssText = 'position:absolute;top:0;left:50%;transform:translateX(-50%);width:3px;height:100%;background:white;box-shadow:0 0 6px rgba(0,0,0,.5);cursor:col-resize;z-index:2;pointer-events:none;'
  const knob = document.createElement('div')
  knob.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:36px;height:36px;border-radius:50%;background:white;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:16px;color:#555;'
  knob.textContent = '⇔'
  handle.appendChild(knob)
  wrapper.appendChild(handle)

  if (beforeLabel || afterLabel) {
    const labels = document.createElement('div')
    labels.style.cssText = 'position:absolute;bottom:8px;left:0;right:0;display:flex;justify-content:space-between;padding:0 12px;pointer-events:none;z-index:1;'
    const badgeCss = 'background:rgba(0,0,0,.55);color:white;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:500;line-height:1.4;'
    if (beforeLabel) {
      const bLabel = document.createElement('span')
      bLabel.textContent = beforeLabel
      bLabel.style.cssText = badgeCss
      labels.appendChild(bLabel)
    }
    if (afterLabel) {
      const aLabel = document.createElement('span')
      aLabel.textContent = afterLabel
      aLabel.style.cssText = badgeCss
      labels.appendChild(aLabel)
    }
    wrapper.appendChild(labels)
  }

  const transition = 'clip-path .3s cubic-bezier(.25,.8,.25,1)'
  const handleTransition = 'left .3s cubic-bezier(.25,.8,.25,1)'
  beforeClip.style.transition = transition
  handle.style.transition = handleTransition

  let dragging = false

  function disableTransition() {
    beforeClip.style.transition = 'none'
    handle.style.transition = 'none'
  }

  function enableTransition() {
    beforeClip.style.transition = transition
    handle.style.transition = handleTransition
  }

  function setPosition(pct: number) {
    const clamped = Math.max(0, Math.min(100, pct))
    beforeClip.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`
    handle.style.left = `${clamped}%`
  }

  function pctFromPointer(e: MouseEvent | Touch) {
    const rect = wrapper.getBoundingClientRect()
    return ((e.clientX - rect.left) / rect.width) * 100
  }

  const onMouseDown = (e: MouseEvent) => {
    dragging = true
    enableTransition()
    setPosition(pctFromPointer(e))
    e.preventDefault()
  }
  const onMouseMove = (e: MouseEvent) => {
    if (!dragging) return
    disableTransition()
    setPosition(pctFromPointer(e))
  }
  const onMouseUp = () => {
    dragging = false
    enableTransition()
  }
  const onTouchStart = (e: TouchEvent) => {
    dragging = true
    enableTransition()
    if (e.touches[0]) setPosition(pctFromPointer(e.touches[0]))
  }
  const onTouchMove = (e: TouchEvent) => {
    if (!dragging || !e.touches[0]) return
    disableTransition()
    setPosition(pctFromPointer(e.touches[0]))
    e.preventDefault()
  }
  const onTouchEnd = () => {
    dragging = false
    enableTransition()
  }

  wrapper.style.cursor = 'col-resize'
  wrapper.addEventListener('mousedown', onMouseDown)
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
  wrapper.addEventListener('touchstart', onTouchStart, { passive: true })
  document.addEventListener('touchmove', onTouchMove, { passive: false })
  document.addEventListener('touchend', onTouchEnd)

  function destroy() {
    wrapper.removeEventListener('mousedown', onMouseDown)
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
    wrapper.removeEventListener('touchstart', onTouchStart)
    document.removeEventListener('touchmove', onTouchMove)
    document.removeEventListener('touchend', onTouchEnd)
  }

  return { el: wrapper, destroy }
}
