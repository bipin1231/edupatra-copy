import { Node } from '@tiptap/core'
import { uploadFile } from '#layers/autoadmin/components/editor/FileUpload'
import { buildJuxtaposeSlider } from '../../utils/juxtapose'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    juxtapose: {
      setJuxtapose: (attrs?: { beforeSrc?: string, afterSrc?: string, beforeLabel?: string, afterLabel?: string }) => ReturnType
    }
  }
}

const inputCss = 'width:100%;padding:6px 8px;border:1px solid #ddd;border-radius:4px;font-size:13px;box-sizing:border-box;background:transparent;color:inherit;'
const btnCss = 'padding:5px 10px;background:rgba(128,128,128,.15);color:inherit;border:none;border-radius:4px;cursor:pointer;font-size:12px;white-space:nowrap;'

function makeField(label: string, value: string, placeholder?: string) {
  const wrap = document.createElement('div')
  wrap.style.cssText = 'margin-bottom:8px;'
  const lbl = document.createElement('label')
  lbl.textContent = label
  lbl.style.cssText = 'display:block;font-size:11px;opacity:.6;margin-bottom:3px;'
  wrap.appendChild(lbl)
  const input = document.createElement('input')
  input.type = 'text'
  input.value = value
  input.placeholder = placeholder ?? label
  input.style.cssText = inputCss
  wrap.appendChild(input)
  return { wrap, input }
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
  row.appendChild(input)

  const fileInput = document.createElement('input')
  fileInput.type = 'file'
  fileInput.accept = 'image/*'
  fileInput.style.cssText = 'display:none;'

  const uploadBtn = document.createElement('button')
  uploadBtn.type = 'button'
  uploadBtn.textContent = 'Upload'
  uploadBtn.style.cssText = btnCss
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
      console.error('Juxtapose upload error:', err)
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

function safePos(getPos: (() => number) | boolean): number | null {
  if (typeof getPos !== 'function') return null
  const pos = getPos()
  return pos >= 0 ? pos : null
}

export const Juxtapose = Node.create({
  name: 'juxtapose',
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
      beforeSrc: { default: '' },
      afterSrc: { default: '' },
      beforeLabel: { default: '' },
      afterLabel: { default: '' },
    }
  },

  parseHTML() {
    return [{
      tag: 'div[data-type="juxtapose"]',
      getAttrs: (element) => {
        const el = element as HTMLElement
        const beforeImg = el.querySelector('img[data-slot="before"]')
        const afterImg = el.querySelector('img[data-slot="after"]')
        return {
          beforeSrc: beforeImg?.getAttribute('src') ?? '',
          afterSrc: afterImg?.getAttribute('src') ?? '',
          beforeLabel: beforeImg?.getAttribute('alt') ?? '',
          afterLabel: afterImg?.getAttribute('alt') ?? '',
        }
      },
    }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', {
      'data-type': 'juxtapose',
      'class': 'juxtapose-slider',
    },
    ['img', { 'data-slot': 'before', 'src': HTMLAttributes.beforeSrc, 'alt': HTMLAttributes.beforeLabel || '' }],
    ['img', { 'data-slot': 'after', 'src': HTMLAttributes.afterSrc, 'alt': HTMLAttributes.afterLabel || '' }],
    ]
  },

  addNodeView() {
    return ({ editor, node: initialNode, getPos }) => {
      let node = initialNode
      const root = document.createElement('div')
      root.setAttribute('data-type', 'juxtapose')
      root.style.cssText = 'position:relative;margin:1rem 0;border-radius:6px;'

      let sliderDestroy: (() => void) | null = null
      let editing = false

      function renderSlider() {
        root.innerHTML = ''
        sliderDestroy?.()
        sliderDestroy = null

        const { beforeSrc, afterSrc, beforeLabel, afterLabel } = node.attrs
        const { el, destroy } = buildJuxtaposeSlider(beforeSrc, afterSrc, beforeLabel, afterLabel)
        el.style.pointerEvents = 'none'
        el.style.borderRadius = '6px'
        sliderDestroy = destroy
        root.appendChild(el)
      }

      function renderForm() {
        editing = true
        root.innerHTML = ''
        sliderDestroy?.()
        sliderDestroy = null

        const form = document.createElement('div')
        form.style.cssText = 'padding:16px;border:2px dashed rgba(128,128,128,.4);border-radius:8px;'

        const heading = document.createElement('div')
        heading.style.cssText = 'font-weight:600;margin-bottom:12px;font-size:14px;display:flex;align-items:center;gap:6px;'
        heading.textContent = 'Juxtapose: Before / After Comparison'
        form.appendChild(heading)

        const bSrc = makeImageField('Before image', node.attrs.beforeSrc || '')
        form.appendChild(bSrc.wrap)
        const aSrc = makeImageField('After image', node.attrs.afterSrc || '')
        form.appendChild(aSrc.wrap)

        const labelsRow = document.createElement('div')
        labelsRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;'
        const bLbl = makeField('Before label (optional)', node.attrs.beforeLabel || '')
        const aLbl = makeField('After label (optional)', node.attrs.afterLabel || '')
        labelsRow.appendChild(bLbl.wrap)
        labelsRow.appendChild(aLbl.wrap)
        form.appendChild(labelsRow)

        const actions = document.createElement('div')
        actions.style.cssText = 'display:flex;gap:8px;margin-top:4px;'

        const apply = document.createElement('button')
        apply.textContent = 'Apply'
        apply.style.cssText = 'padding:5px 14px;background:#333;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:13px;'
        apply.addEventListener('click', (e) => {
          e.preventDefault()
          e.stopPropagation()
          const pos = safePos(getPos)
          if (pos === null) return
          editing = false
          editor.chain().focus().updateAttributes('juxtapose', {
            beforeSrc: bSrc.input.value.trim(),
            afterSrc: aSrc.input.value.trim(),
            beforeLabel: bLbl.input.value.trim(),
            afterLabel: aLbl.input.value.trim(),
          }).run()
        })
        actions.appendChild(apply)

        if (node.attrs.beforeSrc && node.attrs.afterSrc) {
          const cancel = document.createElement('button')
          cancel.textContent = 'Cancel'
          cancel.style.cssText = 'padding:5px 14px;background:rgba(128,128,128,.15);color:inherit;border:none;border-radius:4px;cursor:pointer;font-size:13px;'
          cancel.addEventListener('click', (e) => {
            e.preventDefault()
            e.stopPropagation()
            editing = false
            render()
          })
          actions.appendChild(cancel)
        }

        form.appendChild(actions)
        root.appendChild(form)
      }

      function render() {
        const { beforeSrc, afterSrc } = node.attrs
        if (beforeSrc && afterSrc && !editing) {
          renderSlider()
        }
        else {
          renderForm()
        }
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
        update(updatedNode) {
          if (updatedNode.type.name !== 'juxtapose') return false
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
          sliderDestroy?.()
        },
      }
    }
  },

  addCommands() {
    return {
      setJuxtapose:
        attrs =>
          ({ chain }) =>
            chain().insertContent({
              type: this.name,
              attrs: {
                beforeSrc: '',
                afterSrc: '',
                beforeLabel: '',
                afterLabel: '',
                ...attrs,
              },
            }).run(),
    }
  },

  onCreate() {
    const handler = () => {
      this.editor.commands.setJuxtapose()
    }
    this.storage.insertHandler = handler
    window.addEventListener('insert-juxtapose', handler)
  },

  onDestroy() {
    if (this.storage.insertHandler) {
      window.removeEventListener('insert-juxtapose', this.storage.insertHandler)
      this.storage.insertHandler = null
    }
  },
})
