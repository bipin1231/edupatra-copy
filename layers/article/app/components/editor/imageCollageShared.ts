import { uploadFile } from '#layers/autoadmin/components/editor/FileUpload'
import { NodeSelection } from '@tiptap/pm/state'

export interface CollageImage {
  src: string
  alt: string
}

export type CollageHeightMode = 'natural' | 'equal-crop' | 'equal-fit'

export function parseCollageHeightMode(el: HTMLElement): CollageHeightMode {
  const mode = el.getAttribute('data-height-mode')
  if (mode === 'equal-crop' || mode === 'equal-fit' || mode === 'natural')
    return mode
  return 'natural'
}

const inputCss = 'width:100%;padding:6px 8px;border:1px solid #ddd;border-radius:4px;font-size:13px;box-sizing:border-box;background:transparent;color:inherit;'
const btnCss = 'padding:5px 10px;background:rgba(128,128,128,.15);color:inherit;border:none;border-radius:4px;cursor:pointer;font-size:12px;white-space:nowrap;'
const smallBtnCss = 'padding:3px 8px;background:rgba(128,128,128,.15);color:inherit;border:none;border-radius:4px;cursor:pointer;font-size:11px;'

export function safePos(getPos: (() => number) | boolean): number | null {
  if (typeof getPos !== 'function')
    return null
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

export function emptyCollageImage(): CollageImage {
  return { src: '', alt: '' }
}

export function filterCollageImages(images: CollageImage[]) {
  return images.filter(img => img.src.trim())
}

export function renderImageCollage(images: CollageImage[], wrapMobile: boolean, heightMode: CollageHeightMode): HTMLElement {
  const filled = filterCollageImages(images)
  const el = document.createElement('div')
  el.setAttribute('data-type', 'image-collage')
  el.setAttribute('data-wrap-mobile', wrapMobile ? 'true' : 'false')
  el.setAttribute('data-height-mode', heightMode)
  el.className = 'image-collage not-prose'
  el.style.setProperty('--collage-cols', String(Math.max(filled.length, 2)))

  for (const img of filled) {
    const image = document.createElement('img')
    image.src = img.src
    image.alt = img.alt
    image.loading = 'lazy'
    el.appendChild(image)
  }

  return el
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

function makeImageField(label: string, value: string) {
  const wrap = document.createElement('div')
  wrap.style.cssText = 'margin-bottom:8px;'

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
    if (!file)
      return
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
      console.error('Image collage upload error:', err)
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

interface ImageRow {
  el: HTMLElement
  getImage: () => CollageImage
}

function makeImageRow(
  image: CollageImage,
  index: number,
  total: number,
  onRemove: () => void,
): ImageRow {
  const row = document.createElement('div')
  row.style.cssText = 'padding:10px 12px;border:1px solid var(--ui-border,#e5e7eb);border-radius:6px;background:var(--ui-bg-elevated,#f8f9fa);'

  const header = document.createElement('div')
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;'

  const label = document.createElement('span')
  label.style.cssText = 'font-size:11px;font-weight:600;opacity:.5;text-transform:uppercase;letter-spacing:.05em;'
  label.textContent = `Image ${index + 1}`
  header.appendChild(label)

  if (total > 2) {
    const rm = document.createElement('button')
    rm.type = 'button'
    rm.textContent = '✕'
    rm.title = 'Remove image'
    rm.style.cssText = `${smallBtnCss}color:#ef4444;`
    rm.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      onRemove()
    })
    header.appendChild(rm)
  }

  row.appendChild(header)

  const srcField = makeImageField('Image URL', image.src)
  row.appendChild(srcField.wrap)

  const altInput = makeInput(image.alt, 'Description (optional)')
  const altWrap = document.createElement('div')
  altWrap.style.marginTop = '8px'
  const altLbl = document.createElement('label')
  altLbl.textContent = 'Description (optional)'
  altLbl.style.cssText = 'display:block;font-size:11px;opacity:.6;margin-bottom:3px;'
  altWrap.appendChild(altLbl)
  altWrap.appendChild(altInput)
  row.appendChild(altWrap)

  return {
    el: row,
    getImage: () => ({
      src: srcField.input.value.trim(),
      alt: altInput.value.trim(),
    }),
  }
}

export function buildImageCollageForm(options: {
  initialImages: CollageImage[]
  wrapMobile: boolean
  heightMode: CollageHeightMode
  showCancel: boolean
  onApply: (images: CollageImage[], wrapMobile: boolean, heightMode: CollageHeightMode) => void
  onCancel: () => void
}): HTMLElement {
  let imageRows: ImageRow[] = []

  const form = document.createElement('div')
  form.className = 'not-prose'
  form.style.cssText = 'position:relative;z-index:10;padding:16px;border:2px dashed rgba(128,128,128,.4);border-radius:8px;background:var(--ui-bg,#fff);'
  stopEditorEventPropagation(form)

  const heading = document.createElement('div')
  heading.style.cssText = 'font-weight:600;margin-bottom:12px;font-size:14px;'
  heading.textContent = 'Image Collage'
  form.appendChild(heading)

  const list = document.createElement('div')
  list.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin-bottom:12px;'

  function collectImages(): CollageImage[] {
    return imageRows.map(r => r.getImage())
  }

  function setImagesAndRebuild(images: CollageImage[]) {
    imageRows = []
    list.innerHTML = ''
    images.forEach((img, i) => {
      const row = makeImageRow(
        img,
        i,
        images.length,
        () => {
          const updated = collectImages()
          updated.splice(i, 1)
          setImagesAndRebuild(updated)
        },
      )
      list.appendChild(row.el)
      imageRows.push(row)
    })
  }

  const seed = options.initialImages.length >= 2
    ? options.initialImages
    : [emptyCollageImage(), emptyCollageImage()]
  setImagesAndRebuild(seed)
  form.appendChild(list)

  const addBtn = document.createElement('button')
  addBtn.type = 'button'
  addBtn.textContent = '+ Add image'
  addBtn.style.cssText = 'padding:5px 14px;background:rgba(128,128,128,.12);color:inherit;border:1px dashed rgba(128,128,128,.4);border-radius:4px;cursor:pointer;font-size:13px;width:100%;margin-bottom:12px;'
  stopEditorEventPropagation(addBtn)
  addBtn.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    const current = collectImages()
    current.push(emptyCollageImage())
    setImagesAndRebuild(current)
  })
  form.appendChild(addBtn)

  const wrapLabel = document.createElement('label')
  wrapLabel.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:13px;cursor:pointer;'
  const wrapCheckbox = document.createElement('input')
  wrapCheckbox.type = 'checkbox'
  wrapCheckbox.checked = options.wrapMobile
  stopEditorEventPropagation(wrapCheckbox)
  wrapLabel.appendChild(wrapCheckbox)
  wrapLabel.appendChild(document.createTextNode('Wrap on mobile (stack vertically)'))
  form.appendChild(wrapLabel)

  const equalHeightLabel = document.createElement('label')
  equalHeightLabel.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;cursor:pointer;'
  const equalHeightCheckbox = document.createElement('input')
  equalHeightCheckbox.type = 'checkbox'
  equalHeightCheckbox.checked = options.heightMode !== 'natural'
  stopEditorEventPropagation(equalHeightCheckbox)
  equalHeightLabel.appendChild(equalHeightCheckbox)
  equalHeightLabel.appendChild(document.createTextNode('Equal height'))
  form.appendChild(equalHeightLabel)

  const fitLabel = document.createElement('label')
  fitLabel.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:12px;margin-left:1.25rem;font-size:13px;cursor:pointer;'
  const fitCheckbox = document.createElement('input')
  fitCheckbox.type = 'checkbox'
  fitCheckbox.checked = options.heightMode === 'equal-fit'
  fitCheckbox.disabled = options.heightMode === 'natural'
  stopEditorEventPropagation(fitCheckbox)
  fitLabel.appendChild(fitCheckbox)
  fitLabel.appendChild(document.createTextNode('Fit full image (scale up, no crop)'))
  form.appendChild(fitLabel)

  function syncFitCheckbox() {
    fitCheckbox.disabled = !equalHeightCheckbox.checked
    if (!equalHeightCheckbox.checked)
      fitCheckbox.checked = false
  }

  equalHeightCheckbox.addEventListener('change', syncFitCheckbox)
  syncFitCheckbox()

  function resolveHeightMode(): CollageHeightMode {
    if (!equalHeightCheckbox.checked)
      return 'natural'
    return fitCheckbox.checked ? 'equal-fit' : 'equal-crop'
  }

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
    const images = filterCollageImages(collectImages())
    if (images.length < 2)
      return
    options.onApply(images, wrapCheckbox.checked, resolveHeightMode())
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

export function createImageCollageNodeView() {
  return ({ editor, node: initialNode, getPos }: {
    editor: import('@tiptap/core').Editor
    node: import('@tiptap/pm/model').Node
    getPos: (() => number) | boolean
  }) => {
    let node = initialNode
    const root = document.createElement('div')
    root.setAttribute('data-type', 'image-collage')
    root.style.cssText = 'position:relative;margin:1rem 0;'

    let editing = false
    let editPos: number | null = null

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

    function applyCollage(images: CollageImage[], wrapMobile: boolean, heightMode: CollageHeightMode) {
      const pos = editPos ?? safePos(getPos)
      if (pos == null) {
        endEditing()
        render()
        return false
      }

      const { view } = editor
      const nodeAtPos = view.state.doc.nodeAt(pos)
      if (!nodeAtPos) {
        endEditing()
        render()
        return false
      }

      const nextAttrs = {
        ...nodeAtPos.attrs,
        images,
        wrapMobile,
        heightMode,
      }
      const attrsChanged = JSON.stringify(nextAttrs) !== JSON.stringify(nodeAtPos.attrs)

      endEditing()

      if (attrsChanged) {
        const tr = view.state.tr.setNodeMarkup(pos, undefined, nextAttrs)
        tr.setSelection(NodeSelection.create(tr.doc, pos))
        view.dispatch(tr)
      }

      // ProseMirror may skip `update()` when attrs are unchanged — still exit edit mode.
      render()
      return true
    }

    function renderPreview() {
      root.innerHTML = ''
      const images: CollageImage[] = node.attrs.images ?? []
      const wrapMobile: boolean = node.attrs.wrapMobile ?? false
      const heightMode: CollageHeightMode = node.attrs.heightMode ?? 'natural'
      if (filterCollageImages(images).length < 2) {
        renderForm()
        return
      }

      const mount = renderImageCollage(images, wrapMobile, heightMode)
      mount.style.pointerEvents = 'none'
      root.appendChild(mount)
    }

    function renderForm() {
      beginEditing()
      root.innerHTML = ''

      const images: CollageImage[] = node.attrs.images ?? []
      const wrapMobile: boolean = node.attrs.wrapMobile ?? false
      const heightMode: CollageHeightMode = node.attrs.heightMode ?? 'natural'
      const initialImages = images.length >= 2 ? [...images] : [emptyCollageImage(), emptyCollageImage()]
      const form = buildImageCollageForm({
        initialImages,
        wrapMobile,
        heightMode,
        showCancel: filterCollageImages(images).length >= 2,
        onApply: (nextImages, nextWrapMobile, nextHeightMode) => {
          applyCollage(nextImages, nextWrapMobile, nextHeightMode)
        },
        onCancel: () => {
          endEditing()
          render()
        },
      })
      root.appendChild(form)
    }

    function render() {
      const images: CollageImage[] = node.attrs.images ?? []
      if (filterCollageImages(images).length >= 2 && !editing)
        renderPreview()
      else
        renderForm()
    }

    render()

    root.addEventListener('click', (e) => {
      if (editing)
        return
      const pos = safePos(getPos)
      if (pos !== null) {
        editor.commands.setNodeSelection(pos)
        e.preventDefault()
        e.stopPropagation()
      }
    })

    root.addEventListener('dblclick', (e) => {
      if (editing)
        return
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
        if (updatedNode.type.name !== 'imageCollage')
          return false
        node = updatedNode
        if (!editing)
          render()
        return true
      },
      selectNode() {
        root.style.outline = '2px solid var(--ui-primary, #3b82f6)'
      },
      deselectNode() {
        root.style.outline = ''
      },
    }
  }
}
