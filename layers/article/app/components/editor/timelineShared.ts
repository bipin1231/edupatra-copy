import { uploadFile } from '#layers/autoadmin/components/editor/FileUpload'
import { NodeSelection } from '@tiptap/pm/state'

export interface TimelineEvent {
  date: string
  title: string
  description: string
  imageSrc?: string
}

const inputCss = 'width:100%;padding:6px 8px;border:1px solid #ddd;border-radius:4px;font-size:13px;box-sizing:border-box;background:transparent;color:inherit;'
const btnCss = 'padding:5px 10px;background:rgba(128,128,128,.15);color:inherit;border:none;border-radius:4px;cursor:pointer;font-size:12px;white-space:nowrap;'
const smallBtnCss = 'padding:3px 8px;background:rgba(128,128,128,.15);color:inherit;border:none;border-radius:4px;cursor:pointer;font-size:11px;'

export function safePos(getPos: (() => number) | boolean): number | null {
  if (typeof getPos !== 'function') return null
  const pos = getPos()
  return pos >= 0 ? pos : null
}

export function stopEditorEventPropagation(el: HTMLElement) {
  for (const type of ['mousedown', 'mouseup', 'click', 'focusin'] as const) {
    el.addEventListener(type, (e) => {
      e.stopPropagation()
    })
  }
}

function makeInput(value: string, placeholder: string) {
  const input = document.createElement('input')
  input.type = 'text'
  input.value = value
  input.placeholder = placeholder
  input.style.cssText = inputCss
  stopEditorEventPropagation(input)
  return input
}

function makeTextarea(value: string, placeholder: string) {
  const ta = document.createElement('textarea')
  ta.value = value
  ta.placeholder = placeholder
  ta.rows = 2
  ta.style.cssText = `${inputCss}resize:vertical;font-family:inherit;`
  stopEditorEventPropagation(ta)
  return ta
}

function makeImageField(label: string, value: string) {
  const wrap = document.createElement('div')
  wrap.style.cssText = 'margin-top:8px;'

  const lbl = document.createElement('label')
  lbl.textContent = label
  lbl.style.cssText = 'display:block;font-size:11px;opacity:.6;margin-bottom:3px;'
  wrap.appendChild(lbl)

  const row = document.createElement('div')
  row.style.cssText = 'display:flex;gap:6px;align-items:center;'

  const input = document.createElement('input')
  input.type = 'text'
  input.value = value
  input.placeholder = 'https://… or upload'
  input.style.cssText = `${inputCss}flex:1;`
  stopEditorEventPropagation(input)
  row.appendChild(input)

  const fileInput = document.createElement('input')
  fileInput.type = 'file'
  fileInput.accept = 'image/*'
  fileInput.style.cssText = 'display:none;'

  const uploadBtn = document.createElement('button')
  uploadBtn.type = 'button'
  uploadBtn.textContent = 'Upload'
  uploadBtn.style.cssText = btnCss
  stopEditorEventPropagation(uploadBtn)
  uploadBtn.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    fileInput.click()
  })
  row.appendChild(uploadBtn)
  row.appendChild(fileInput)

  const status = document.createElement('span')
  status.style.cssText = 'font-size:11px;opacity:.6;display:none;'
  row.appendChild(status)

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0]
    if (!file) return
    uploadBtn.disabled = true
    uploadBtn.style.opacity = '.5'
    input.disabled = true
    status.textContent = 'Uploading…'
    status.style.display = ''
    try {
      const url = await uploadFile(file, 'content/')
      input.value = url
    }
    catch (err) {
      status.textContent = 'Failed'
      console.error('Timeline upload error:', err)
    }
    finally {
      uploadBtn.disabled = false
      uploadBtn.style.opacity = ''
      input.disabled = false
      fileInput.value = ''
      setTimeout(() => {
        status.style.display = 'none'
      }, 2000)
    }
  })

  wrap.appendChild(row)
  return { wrap, input }
}

interface EventRow {
  el: HTMLElement
  getEvent: () => TimelineEvent
}

function makeEventRow(
  ev: TimelineEvent,
  index: number,
  total: number,
  onRemove: () => void,
  onMoveUp: () => void,
  onMoveDown: () => void,
): EventRow {
  const row = document.createElement('div')
  row.style.cssText = 'padding:10px 12px;border:1px solid var(--ui-border,#e5e7eb);border-radius:6px;background:var(--ui-bg-elevated,#f8f9fa);'

  const header = document.createElement('div')
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;'

  const label = document.createElement('span')
  label.style.cssText = 'font-size:11px;font-weight:600;opacity:.5;text-transform:uppercase;letter-spacing:.05em;'
  label.textContent = `Event ${index + 1}`
  header.appendChild(label)

  const btns = document.createElement('div')
  btns.style.cssText = 'display:flex;gap:4px;'

  if (index > 0) {
    const up = document.createElement('button')
    up.type = 'button'
    up.textContent = '↑'
    up.title = 'Move up'
    up.style.cssText = smallBtnCss
    up.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      onMoveUp()
    })
    btns.appendChild(up)
  }

  if (index < total - 1) {
    const down = document.createElement('button')
    down.type = 'button'
    down.textContent = '↓'
    down.title = 'Move down'
    down.style.cssText = smallBtnCss
    down.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      onMoveDown()
    })
    btns.appendChild(down)
  }

  if (total > 1) {
    const rm = document.createElement('button')
    rm.type = 'button'
    rm.textContent = '✕'
    rm.title = 'Remove event'
    rm.style.cssText = `${smallBtnCss}color:#ef4444;`
    rm.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      onRemove()
    })
    btns.appendChild(rm)
  }

  header.appendChild(btns)
  row.appendChild(header)

  const grid = document.createElement('div')
  grid.style.cssText = 'display:grid;grid-template-columns:140px 1fr;gap:8px;margin-bottom:8px;'
  const dateInput = makeInput(ev.date, 'Date (e.g. Jan 2024)')
  const titleInput = makeInput(ev.title, 'Event title')
  grid.appendChild(dateInput)
  grid.appendChild(titleInput)
  row.appendChild(grid)

  const descInput = makeTextarea(ev.description, 'Description (optional)')
  row.appendChild(descInput)

  const imageField = makeImageField('Image (optional)', ev.imageSrc ?? '')
  row.appendChild(imageField.wrap)

  return {
    el: row,
    getEvent: () => ({
      date: dateInput.value.trim(),
      title: titleInput.value.trim(),
      description: descInput.value.trim(),
      imageSrc: imageField.input.value.trim(),
    }),
  }
}

export function buildTimelineForm(options: {
  heading: string
  initialEvents: TimelineEvent[]
  showCancel: boolean
  onApply: (events: TimelineEvent[]) => void
  onCancel: () => void
}): HTMLElement {
  let eventRows: EventRow[] = []

  const form = document.createElement('div')
  form.className = 'not-prose'
  form.style.cssText = 'position:relative;z-index:10;padding:16px;border:2px dashed rgba(128,128,128,.4);border-radius:8px;background:var(--ui-bg,#fff);'
  stopEditorEventPropagation(form)

  const heading = document.createElement('div')
  heading.style.cssText = 'font-weight:600;margin-bottom:12px;font-size:14px;display:flex;align-items:center;gap:6px;'
  heading.textContent = options.heading
  form.appendChild(heading)

  const list = document.createElement('div')
  list.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin-bottom:12px;'

  function collectEvents(): TimelineEvent[] {
    return eventRows.map(r => r.getEvent())
  }

  function setEventsAndRebuild(evts: TimelineEvent[]) {
    eventRows = []
    list.innerHTML = ''
    evts.forEach((ev, i) => {
      const row = makeEventRow(
        ev, i, evts.length,
        () => {
          const updated = collectEvents()
          updated.splice(i, 1)
          setEventsAndRebuild(updated)
        },
        () => {
          const updated = collectEvents()
          if (i > 0) [updated[i - 1], updated[i]] = [updated[i], updated[i - 1]]
          setEventsAndRebuild(updated)
        },
        () => {
          const updated = collectEvents()
          if (i < updated.length - 1) [updated[i], updated[i + 1]] = [updated[i + 1], updated[i]]
          setEventsAndRebuild(updated)
        },
      )
      list.appendChild(row.el)
      eventRows.push(row)
    })
  }

  const seed = options.initialEvents.length
    ? options.initialEvents
    : [{ date: '', title: '', description: '', imageSrc: '' }]
  setEventsAndRebuild(seed)

  form.appendChild(list)

  const addBtn = document.createElement('button')
  addBtn.type = 'button'
  addBtn.textContent = '+ Add event'
  addBtn.style.cssText = 'padding:5px 14px;background:rgba(128,128,128,.12);color:inherit;border:1px dashed rgba(128,128,128,.4);border-radius:4px;cursor:pointer;font-size:13px;width:100%;margin-bottom:12px;'
  stopEditorEventPropagation(addBtn)
  addBtn.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    const current = collectEvents()
    current.push({ date: '', title: '', description: '', imageSrc: '' })
    setEventsAndRebuild(current)
  })
  form.appendChild(addBtn)

  const actions = document.createElement('div')
  actions.style.cssText = 'display:flex;gap:8px;'

  const apply = document.createElement('button')
  apply.type = 'button'
  apply.textContent = 'Apply'
  apply.style.cssText = 'padding:5px 14px;background:#333;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:13px;'
  stopEditorEventPropagation(apply)
  apply.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    const events = collectEvents().filter(ev => ev.title || ev.date || ev.imageSrc)
    options.onApply(events)
  })
  actions.appendChild(apply)

  if (options.showCancel) {
    const cancel = document.createElement('button')
    cancel.type = 'button'
    cancel.textContent = 'Cancel'
    cancel.style.cssText = 'padding:5px 14px;background:rgba(128,128,128,.15);color:inherit;border:none;border-radius:4px;cursor:pointer;font-size:13px;'
    stopEditorEventPropagation(cancel)
    cancel.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      options.onCancel()
    })
    actions.appendChild(cancel)
  }

  form.appendChild(actions)
  return form
}

export function filterTimelineEvents(events: TimelineEvent[]) {
  return events.filter(ev => ev.title || ev.date || ev.imageSrc)
}

export function emptyTimelineEvent(): TimelineEvent {
  return { date: '', title: '', description: '', imageSrc: '' }
}

export function createTimelineNodeView(options: {
  nodeTypeName: string
  dataType: string
  formHeading: string
  mountPreview: (events: TimelineEvent[], mount: HTMLElement) => (() => void) | void
}) {
  return ({ editor, node: initialNode, getPos }: {
    editor: import('@tiptap/core').Editor
    node: import('@tiptap/pm/model').Node
    getPos: (() => number) | boolean
  }) => {
    let node = initialNode
    const root = document.createElement('div')
    root.setAttribute('data-type', options.dataType)
    root.style.cssText = 'position:relative;margin:1rem 0;'

    let editing = false
    let editPos: number | null = null
    let destroyPreview: (() => void) | null = null

    function beginEditing() {
      editing = true
      editPos = safePos(getPos)
      root.setAttribute('contenteditable', 'false')
      if (editPos != null)
        editor.commands.setNodeSelection(editPos)
    }

    function endEditing() {
      editing = false
      editPos = null
      root.removeAttribute('contenteditable')
    }

    function clearPreview() {
      destroyPreview?.()
      destroyPreview = null
    }

    function applyEvents(events: TimelineEvent[]) {
      const pos = editPos ?? safePos(getPos)
      if (pos == null)
        return false

      const { view } = editor
      const nodeAtPos = view.state.doc.nodeAt(pos)
      if (!nodeAtPos)
        return false

      endEditing()
      const tr = view.state.tr.setNodeMarkup(pos, undefined, {
        ...nodeAtPos.attrs,
        events,
      })
      tr.setSelection(NodeSelection.create(tr.doc, pos))
      view.dispatch(tr)
      return true
    }

    function renderPreview() {
      clearPreview()
      root.innerHTML = ''
      const events: TimelineEvent[] = node.attrs.events ?? []
      if (events.length === 0) {
        renderForm()
        return
      }

      const mount = document.createElement('div')
      mount.style.pointerEvents = 'none'
      const cleanup = options.mountPreview(events, mount)
      if (typeof cleanup === 'function')
        destroyPreview = cleanup
      root.appendChild(mount)
    }

    function renderForm() {
      beginEditing()
      clearPreview()
      root.innerHTML = ''

      const events: TimelineEvent[] = node.attrs.events ?? []
      const initialEvents = events.length ? [...events] : [emptyTimelineEvent()]
      const form = buildTimelineForm({
        heading: options.formHeading,
        initialEvents,
        showCancel: events.length > 0,
        onApply: (nextEvents) => {
          applyEvents(filterTimelineEvents(nextEvents))
        },
        onCancel: () => {
          endEditing()
          render()
        },
      })
      root.appendChild(form)
    }

    function render() {
      const events: TimelineEvent[] = node.attrs.events ?? []
      if (events.length > 0 && !editing)
        renderPreview()
      else
        renderForm()
    }

    render()

    root.addEventListener('click', (e) => {
      if (editing) return
      const pos = safePos(getPos)
      if (pos !== null) {
        editor.commands.setNodeSelection(pos)
        e.preventDefault()
        e.stopPropagation()
      }
    })

    root.addEventListener('dblclick', (e) => {
      if (editing) return
      e.preventDefault()
      e.stopPropagation()
      renderForm()
    })

    return {
      dom: root,
      stopEvent() {
        return editing
      },
      ignoreMutation() {
        return true
      },
      update(updatedNode: import('@tiptap/pm/model').Node) {
        if (updatedNode.type.name !== options.nodeTypeName) return false
        node = updatedNode
        if (!editing) render()
        return true
      },
      selectNode() {
        root.style.outline = '2px solid var(--ui-primary, #3b82f6)'
      },
      deselectNode() {
        root.style.outline = ''
      },
      destroy() {
        clearPreview()
      },
    }
  }
}
